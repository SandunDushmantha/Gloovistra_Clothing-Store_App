import Button from "@/components/Button";
import Field from "@/components/Field";
import { useAuthStore } from "@/store/authStore";
import { firstError, validateEmail, validateName, validatePassword, validatePhone } from "@/utils/validation";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function RegisterScreen() {
  const router = useRouter();
  const register = useAuthStore((state) => state.register);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister() {
    let confirmError = "";
    if (confirm === "") {
      confirmError = "Please confirm your password";
    } else if (confirm !== password) {
      confirmError = "Passwords do not match";
    }

    const error = firstError([
      validateName(name),
      validateEmail(email),
      validatePhone(phone),
      validatePassword(password),
      confirmError,
    ]);
    if (error !== "") {
      Alert.alert("Invalid details", error);
      return;
    }

    setLoading(true);
    const message = await register(name, email, phone.replace(/[\s-]/g, ""), password);
    setLoading(false);

    if (message !== "") {
      Alert.alert("Registration failed", message);
      return;
    }
    Alert.alert("Welcome to Gloovistra!", "Your account has been created successfully.");
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text className="text-4xl font-bold text-gray-900">Create account</Text>
          <Text className="mb-8 mt-2 text-base text-gray-500">Sign up to start shopping</Text>

          <Field label="Full name" placeholder="Your name" value={name} onChangeText={setName} />
          <Field
            label="Email"
            placeholder="your@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <Field
            label="Phone"
            placeholder="0771234567"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={12}
          />
          <Field
            label="Password"
            placeholder="At least 6 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={true}
            autoCapitalize="none"
          />
          <Field
            label="Confirm password"
            placeholder="Re-enter your password"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry={true}
            autoCapitalize="none"
          />

          <Button title="Register" onPress={handleRegister} loading={loading} />

          <View className="mt-6 flex-row justify-center">
            <Text className="text-gray-500">Already have an account? </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text className="font-semibold text-primary">Login</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
