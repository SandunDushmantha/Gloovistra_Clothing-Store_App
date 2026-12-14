import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

// Put these two values in the .env file (see .env.example and README.md)
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "";

export const isSupabaseConfigured =
  url.startsWith("https://") && !url.includes("YOUR-PROJECT") && key.length > 20 && !key.startsWith("YOUR");

// A placeholder is used when .env is not filled in, so the app can show a friendly message instead of crashing.
export const supabase = createClient(
  isSupabaseConfigured ? url : "https://placeholder.supabase.co",
  isSupabaseConfigured ? key : "placeholder-key",
  {
    auth: {
      storage: AsyncStorage, // login session is kept in AsyncStorage
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
