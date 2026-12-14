import { getCategories, getProducts } from "@/lib/api";
import { Category, Product } from "@/types";
import { create } from "zustand";

type ProductState = {
  products: Product[];
  categories: Category[];
  loadCatalog: () => Promise<void>;
};

export const useProductStore = create<ProductState>((set) => ({
  products: [],
  categories: [],

  loadCatalog: async () => {
    const [categories, products] = await Promise.all([getCategories(), getProducts()]);
    set({ categories: categories, products: products });
  },
}));
