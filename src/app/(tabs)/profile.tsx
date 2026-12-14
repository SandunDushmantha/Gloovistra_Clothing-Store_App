import Button from "@/components/Button";
import Field from "@/components/Field";
import Screen from "@/components/Screen";
import { useAuthStore } from "@/store/authStore";
import {
  firstError,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  validateRequired,
} from "@/utils/validation";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const logout = useAuthStore((state) => state.logout);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [city, setCity] = useState(user?.city ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  if (user === null) {
    return null;
  }

  async function handleSave() {
    let passwordError = "";
    if (newPassword !== "" || confirm !== "") {
      passwordError = validatePassword(newPassword);
      if (passwordError === "" && newPassword !== confirm) {
        passwordError = "New password and confirmation do not match";
      }
    }

    const error = firstError([
      validateName(name),
      validateEmail(email),
      validatePhone(phone),
      address.trim() === "" ? "" : validateRequired(address, "your address"),
      city.trim() === "" ? "" : validateRequired(city, "your city"),
      passwordError,
    ]);
    if (error !== "") {
      Alert.alert("Invalid details", error);
      return;
    }

    setSaving(true);
    const message = await updateProfile({
      name: name,
      email: email,
      phone: phone.replace(/[\s-]/g, ""),
      address: address,
      city: city,
      newPassword: newPassword,
    });
    setSaving(false);

    if (message !== "") {
      Alert.alert("Update failed", message);
      return;
    }
    setNewPassword("");
    setConfirm("");
    Alert.alert("Profile updated", "Your details were saved successfully.");
  }

  function handleLogout() {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View className="mb-6 items-center">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-primary">
              <Text className="text-3xl font-bold text-white">{user.name.charAt(0).toUpperCase()}</Text>
            </View>
            <Text className="mt-3 text-xl font-bold text-gray-900">{user.name}</Text>
            <Text className="text-gray-500">{user.email}</Text>
          </View>

          <TouchableOpacity
            className="mb-6 flex-row items-center justify-between rounded-xl border border-gray-200 px-4 py-4"
            onPress={() => router.push("/orders")}
          >
            <View className="flex-row items-center">
              <Ionicons name="receipt-outline" size={20} color="#BE123C" />
              <Text className="ml-3 font-semibold text-gray-900">My orders</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
          </TouchableOpacity>

          <Text className="mb-3 text-lg font-bold text-gray-900">Personal details</Text>
          <Field label="Full name" value={name} onChangeText={setName} />
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={12} placeholder="0771234567" />
          <Field label="Address" value={address} onChangeText={setAddress} placeholder="No, street" />
          <Field label="City" value={city} onChangeText={setCity} placeholder="Colombo" />

          <Text className="mb-3 mt-2 text-lg font-bold text-gray-900">Change password</Text>
          <Field
            label="New password (optional)"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry={true}
            autoCapitalize="none"
            placeholder="Leave empty to keep current"
          />
          <Field
            label="Confirm new password"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry={true}
            autoCapitalize="none"
          />

          <Button title="Save changes" onPress={handleSave} loading={saving} />
          <View className="h-3" />
          <Button title="Logout" variant="danger" onPress={handleLogout} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
