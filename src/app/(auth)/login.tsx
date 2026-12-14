import Button from "@/components/Button";
import Field from "@/components/Field";
import { useAuthStore } from "@/store/authStore";
import { firstError, validateEmail, validatePassword } from "@/utils/validation";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LoginScreen() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    const error = firstError([validateEmail(email), validatePassword(password)]);
    if (error !== "") {
      Alert.alert("Invalid details", error);
      return;
    }

    setLoading(true);
    const message = await login(email, password);
    setLoading(false);

    if (message !== "") {
      Alert.alert("Login failed", message);
    }
    // On success the auth layout redirects to the home tabs automatically.
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-6 h-16 w-16 items-center justify-center rounded-2xl bg-primary">
            <Ionicons name="shirt" size={32} color="#FFFFFF" />
          </View>
          <Text className="text-4xl font-bold text-gray-900">Gloovistra</Text>
          <Text className="mb-8 mt-2 text-base text-gray-500">Login to continue shopping</Text>

          <Field
            label="Email"
            placeholder="your@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Field
            label="Password"
            placeholder="Your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={true}
            autoCapitalize="none"
          />

          <Button title="Login" onPress={handleLogin} loading={loading} />

          <View className="mt-6 flex-row justify-center">
            <Text className="text-gray-500">Do not have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/register")}>
              <Text className="font-semibold text-primary">Register</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
