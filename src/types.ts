export type AppUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
};

export type Category = {
  id: number;
  name: string;
};

export type Product = {
  id: number;
  categoryId: number;
  category: string;
  name: string;
  description: string;
  price: number;
  oldPrice: number;
  rating: number;
  imageUrl: string;
  color: string;
  sizes: string[];
};

export type CartItem = {
  product: Product;
  size: string;
  quantity: number;
};

export type OrderLine = {
  id: number;
  productId: number;
  productName: string;
  size: string;
  quantity: number;
  unitPrice: number;
};

export type Order = {
  id: number;
  status: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  address: string;
  city: string;
  phone: string;
  paymentMethod: string;
  paymentRef: string;
  createdAt: string;
  lines: OrderLine[];
};
