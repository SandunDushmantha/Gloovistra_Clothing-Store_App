import { isSupabaseConfigured } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useProductStore } from "@/store/productStore";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import "../global.css";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [errorText, setErrorText] = useState("");
  const loadCatalog = useProductStore((state) => state.loadCatalog);
  const restoreSession = useAuthStore((state) => state.restoreSession);

  async function bootstrap() {
    setFailed(false);
    setReady(false);
    if (!isSupabaseConfigured) {
      setErrorText("Supabase is not configured. Open the .env file, add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY, then restart with: npx expo start -c");
      setFailed(true);
      return;
    }
    try {
      await loadCatalog(); // reads categories + products from Supabase
      await restoreSession();
      setReady(true);
    } catch (e) {
      setErrorText(
        (e instanceof Error ? e.message : "Unknown error") +
          "\n\nCheck your internet connection and that supabase/schema.sql was run in your Supabase project."
      );
      setFailed(true);
    }
  }

  useEffect(() => {
    bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) {
    return (
      <View className="flex-1 items-center justify-center bg-white px-8">
        <Text className="text-lg font-semibold text-gray-900">Could not start Gloovistra</Text>
        <Text className="mt-1 text-center text-gray-500">{errorText}</Text>
        <TouchableOpacity className="mt-6 rounded-xl bg-primary px-6 py-3" onPress={bootstrap}>
          <Text className="font-semibold text-white">Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!ready) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#BE123C" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#FFFFFF" } }} />
    </>
  );
}
