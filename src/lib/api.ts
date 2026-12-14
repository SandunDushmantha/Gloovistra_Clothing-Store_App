// All backend (Supabase) CRUD calls live in this file.
//   Create : placeOrder()            -> orders + order_details   (and sign up in authStore -> users)
//   Read   : getCategories(), getProducts(), getMyOrders(), getProfile()
//   Update : updateProfile()         -> users
//   Delete : cancelOrder()           -> orders (+ order_details by cascade)
import { AppUser, CartItem, Category, Order, Product } from "@/types";
import { supabase } from "./supabase";

function check(error: { message: string } | null) {
  if (error !== null) {
    throw new Error(error.message);
  }
}

// ----------------------------------------------------------------- READ

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from("categories").select("id, name").order("id");
  check(error);
  return (data ?? []).map((c) => ({ id: Number(c.id), name: String(c.name) }));
}

type ProductRow = {
  id: number;
  category_id: number;
  name: string;
  description: string;
  price: number | string;
  old_price: number | string;
  rating: number | string;
  image_url: string;
  color: string;
  sizes: string;
  categories: { name: string } | { name: string }[] | null;
};

export async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("id, category_id, name, description, price, old_price, rating, image_url, color, sizes, categories(name)")
    .order("id");
  check(error);

  const rows = (data ?? []) as unknown as ProductRow[];
  return rows.map((r) => {
    const cat = Array.isArray(r.categories) ? r.categories[0] : r.categories;
    return {
      id: Number(r.id),
      categoryId: Number(r.category_id),
      category: cat ? cat.name : "",
      name: r.name,
      description: r.description,
      price: Number(r.price),
      oldPrice: Number(r.old_price),
      rating: Number(r.rating),
      imageUrl: r.image_url,
      color: r.color,
      sizes: r.sizes.split(","),
    };
  });
}

export async function getProfile(userId: string): Promise<AppUser | null> {
  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, phone, address, city")
    .eq("id", userId)
    .maybeSingle();
  check(error);
  if (data === null) {
    return null;
  }
  return {
    id: String(data.id),
    name: data.name,
    email: data.email,
    phone: data.phone,
    address: data.address,
    city: data.city,
  };
}

type OrderLineRow = {
  id: number;
  product_id: number | null;
  product_name: string;
  size: string;
  quantity: number;
  unit_price: number | string;
};

type OrderRow = {
  id: number;
  status: string;
  subtotal: number | string;
  delivery_fee: number | string;
  total: number | string;
  address: string;
  city: string;
  phone: string;
  payment_method: string;
  payment_ref: string;
  created_at: string;
  order_details: OrderLineRow[] | null;
};

export async function getMyOrders(): Promise<Order[]> {
  // Row Level Security makes sure only the logged-in user's orders are returned.
  const { data, error } = await supabase
    .from("orders")
    .select("*, order_details(*)")
    .order("id", { ascending: false })
    .order("id", { referencedTable: "order_details", ascending: true });
  check(error);

  const rows = (data ?? []) as unknown as OrderRow[];
  return rows.map((o) => ({
    id: Number(o.id),
    status: o.status,
    subtotal: Number(o.subtotal),
    deliveryFee: Number(o.delivery_fee),
    total: Number(o.total),
    address: o.address,
    city: o.city,
    phone: o.phone,
    paymentMethod: o.payment_method,
    paymentRef: o.payment_ref,
    createdAt: o.created_at,
    lines: (o.order_details ?? []).map((l) => ({
      id: Number(l.id),
      productId: Number(l.product_id ?? 0),
      productName: l.product_name,
      size: l.size,
      quantity: Number(l.quantity),
      unitPrice: Number(l.unit_price),
    })),
  }));
}

// --------------------------------------------------------------- CREATE

export type NewOrder = {
  items: CartItem[];
  address: string;
  city: string;
  phone: string;
  paymentMethod: string;
  paymentRef: string;
};

export async function placeOrder(order: NewOrder): Promise<{ orderId: number; total: number }> {
  const { data, error } = await supabase.rpc("place_order", {
    p_address: order.address,
    p_city: order.city,
    p_phone: order.phone,
    p_payment_method: order.paymentMethod,
    p_payment_ref: order.paymentRef,
    p_items: order.items.map((i) => ({
      product_id: i.product.id,
      size: i.size,
      quantity: i.quantity,
    })),
  });
  check(error);

  const result = data as { order_id: number; total: number | string } | null;
  if (result === null) {
    throw new Error("The server did not return an order");
  }
  return { orderId: Number(result.order_id), total: Number(result.total) };
}

// --------------------------------------------------------------- UPDATE

export async function updateProfile(
  userId: string,
  fields: { name: string; phone: string; address: string; city: string }
): Promise<void> {
  const { data, error } = await supabase
    .from("users")
    .update({
      name: fields.name.trim(),
      phone: fields.phone.trim(),
      address: fields.address.trim(),
      city: fields.city.trim(),
    })
    .eq("id", userId)
    .select("id");
  check(error);
  if (data === null || data.length === 0) {
    throw new Error("Profile was not updated");
  }
}

// --------------------------------------------------------------- DELETE

// Cancelling = deleting the order. Only orders that are still "Processing" can be deleted (enforced by RLS).
export async function cancelOrder(orderId: number): Promise<void> {
  const { data, error } = await supabase.from("orders").delete().eq("id", orderId).select("id");
  check(error);
  if (data === null || data.length === 0) {
    throw new Error("This order can no longer be cancelled");
  }
}
