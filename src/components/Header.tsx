import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";

type Props = {
  title: string;
};

export default function Header({ title }: Props) {
  const router = useRouter();

  function goBack() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  return (
    <View className="flex-row items-center px-4 py-3">
      <TouchableOpacity
        className="h-10 w-10 items-center justify-center rounded-full bg-gray-100"
        onPress={goBack}
      >
        <Ionicons name="chevron-back" size={22} color="#111827" />
      </TouchableOpacity>
      <Text className="ml-3 text-xl font-bold text-gray-900">{title}</Text>
    </View>
  );
}
