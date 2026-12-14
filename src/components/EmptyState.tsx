import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
};

export default function EmptyState({ icon, title, message }: Props) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-16">
      <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-primary-light">
        <Ionicons name={icon} size={36} color="#BE123C" />
      </View>
      <Text className="text-lg font-semibold text-gray-900">{title}</Text>
      <Text className="mt-1 text-center text-gray-500">{message}</Text>
    </View>
  );
}
