import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

type WishlistState = {
  userId: string | null;
  ids: number[];
  load: (userId: string | null) => Promise<void>;
  toggle: (productId: number) => boolean; // returns true when the product is now in the wishlist
};

function keyFor(userId: string): string {
  return "gloovistra_wishlist_" + userId;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  userId: null,
  ids: [],

  load: async (userId) => {
    if (userId === null) {
      set({ userId: null, ids: [] });
      return;
    }
    let ids: number[] = [];
    try {
      const raw = await AsyncStorage.getItem(keyFor(userId));
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          ids = parsed as number[];
        }
      }
    } catch {
      ids = [];
    }
    set({ userId: userId, ids: ids });
  },

  toggle: (productId) => {
    const current = get().ids;
    const exists = current.includes(productId);
    const ids = exists ? current.filter((id) => id !== productId) : [...current, productId];
    set({ ids: ids });

    const userId = get().userId;
    if (userId !== null) {
      AsyncStorage.setItem(keyFor(userId), JSON.stringify(ids)).catch(() => {});
    }
    return !exists;
  },
}));
