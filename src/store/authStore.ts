import { getProfile, updateProfile as updateProfileRow } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { AppUser } from "@/types";
import { create } from "zustand";
import { useCartStore } from "./cartStore";
import { useWishlistStore } from "./wishlistStore";

// Login/sign up use Supabase Auth. The session is stored in AsyncStorage (see src/lib/supabase.ts).

function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Incorrect email or password";
  if (m.includes("already registered") || m.includes("already been registered")) {
    return "An account with this email already exists";
  }
  if (m.includes("email not confirmed")) return "Please confirm your email first (check your inbox)";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a moment and try again";
  if (m.includes("network") || m.includes("fetch")) return "Network error. Please check your internet connection";
  if (m.includes("same password")) return "New password must be different from the old one";
  return message;
}

async function startSession(user: AppUser | null) {
  await useCartStore.getState().load(user === null ? null : user.id);
  await useWishlistStore.getState().load(user === null ? null : user.id);
}

export type ProfileInput = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  newPassword: string; // empty = keep the old password
};

type AuthState = {
  user: AppUser | null;
  restoreSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<string>;
  register: (name: string, email: string, phone: string, password: string) => Promise<string>;
  updateProfile: (input: ProfileInput) => Promise<string>;
  logout: () => Promise<void>;
};

// Every action returns "" on success or an error message.
export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,

  restoreSession: async () => {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session === null) {
        return;
      }
      const user = await getProfile(data.session.user.id);
      if (user === null) {
        await supabase.auth.signOut();
        return;
      }
      await startSession(user);
      set({ user: user });
    } catch {
      set({ user: null });
    }
  },

  login: async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password: password,
      });
      if (error !== null) {
        return friendly(error.message);
      }
      const user = await getProfile(data.user.id);
      if (user === null) {
        return "Could not load your profile. Please try again";
      }
      await startSession(user);
      set({ user: user });
      return "";
    } catch (e) {
      return friendly(e instanceof Error ? e.message : "Something went wrong. Please try again");
    }
  },

  register: async (name, email, phone, password) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: password,
        options: { data: { name: name.trim(), phone: phone.trim() } },
      });
      if (error !== null) {
        return friendly(error.message);
      }
      if (data.session === null || data.user === null) {
        // Happens when "Confirm email" is ON in Supabase (Authentication > Providers > Email)
        return "Account created. Please confirm your email from your inbox, then login.";
      }
      const user = await getProfile(data.user.id);
      if (user === null) {
        return "Account created but the profile could not be loaded. Please login.";
      }
      await startSession(user);
      set({ user: user });
      return "";
    } catch (e) {
      return friendly(e instanceof Error ? e.message : "Something went wrong. Please try again");
    }
  },

  updateProfile: async (input) => {
    const current = get().user;
    if (current === null) {
      return "You are not logged in";
    }
    if (input.email.trim().toLowerCase() !== current.email.toLowerCase()) {
      return "Email cannot be changed after registration";
    }
    try {
      await updateProfileRow(current.id, {
        name: input.name,
        phone: input.phone,
        address: input.address,
        city: input.city,
      });

      if (input.newPassword !== "") {
        const { error } = await supabase.auth.updateUser({ password: input.newPassword });
        if (error !== null) {
          return friendly(error.message);
        }
      }

      const user = await getProfile(current.id);
      if (user !== null) {
        set({ user: user });
      }
      return "";
    } catch (e) {
      return friendly(e instanceof Error ? e.message : "Could not update your profile. Please try again");
    }
  },

  logout: async () => {
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore: the local session is cleared below anyway
    }
    await startSession(null);
    set({ user: null });
  },
}));
