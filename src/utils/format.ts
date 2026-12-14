import { CartItem } from "@/types";

export const FREE_DELIVERY_OVER = 15000;
export const DELIVERY_FEE = 450;

export function formatPrice(value: number): string {
  return "LKR " + value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function getItemCount(items: CartItem[]): number {
  let count = 0;
  for (const item of items) {
    count += item.quantity;
  }
  return count;
}

export function getSubTotal(items: CartItem[]): number {
  let total = 0;
  for (const item of items) {
    total += item.product.price * item.quantity;
  }
  return total;
}

export function getDeliveryFee(subtotal: number): number {
  if (subtotal === 0 || subtotal >= FREE_DELIVERY_OVER) {
    return 0;
  }
  return DELIVERY_FEE;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) {
    return iso;
  }
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}
