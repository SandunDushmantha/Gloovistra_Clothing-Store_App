import { CartItem, Product } from "@/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

const MAX_QTY = 10;

type CartState = {
  userId: string | null;
  items: CartItem[];
  load: (userId: string | null) => Promise<void>;
  addToCart: (product: Product, size: string, quantity: number) => void;
  setQuantity: (productId: number, size: string, quantity: number) => void;
  remove: (productId: number, size: string) => void;
  clear: () => void;
};

function keyFor(userId: string): string {
  return "gloovistra_cart_" + userId;
}

function save(userId: string | null, items: CartItem[]) {
  if (userId === null) return;
  AsyncStorage.setItem(keyFor(userId), JSON.stringify(items)).catch(() => {});
}

export const useCartStore = create<CartState>((set, get) => ({
  userId: null,
  items: [],

  load: async (userId) => {
    if (userId === null) {
      set({ userId: null, items: [] });
      return;
    }
    let items: CartItem[] = [];
    try {
      const raw = await AsyncStorage.getItem(keyFor(userId));
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          items = parsed as CartItem[];
        }
      }
    } catch {
      items = [];
    }
    set({ userId: userId, items: items });
  },

  addToCart: (product, size, quantity) => {
    const items = get().items.slice();
    const index = items.findIndex((i) => i.product.id === product.id && i.size === size);

    if (index >= 0) {
      const newQty = Math.min(MAX_QTY, items[index].quantity + quantity);
      items[index] = { product: product, size: size, quantity: newQty };
    } else {
      items.push({ product: product, size: size, quantity: Math.min(MAX_QTY, quantity) });
    }

    set({ items: items });
    save(get().userId, items);
  },

  setQuantity: (productId, size, quantity) => {
    if (quantity < 1) return;
    const items = get().items.map((i) => {
      if (i.product.id === productId && i.size === size) {
        return { product: i.product, size: i.size, quantity: Math.min(MAX_QTY, quantity) };
      }
      return i;
    });
    set({ items: items });
    save(get().userId, items);
  },

  remove: (productId, size) => {
    const items = get().items.filter((i) => !(i.product.id === productId && i.size === size));
    set({ items: items });
    save(get().userId, items);
  },

  clear: () => {
    set({ items: [] });
    save(get().userId, []);
  },
}));
