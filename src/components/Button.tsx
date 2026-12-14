import { ActivityIndicator, Text, TouchableOpacity } from "react-native";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "danger";
  loading?: boolean;
};

export default function Button({ title, onPress, variant = "primary", loading = false }: Props) {
  let boxClass = "items-center rounded-xl bg-primary py-4";
  let textClass = "text-base font-semibold text-white";
  let spinnerColor = "#FFFFFF";

  if (variant === "outline") {
    boxClass = "items-center rounded-xl border border-gray-200 bg-white py-4";
    textClass = "text-base font-semibold text-gray-900";
    spinnerColor = "#111827";
  }
  if (variant === "danger") {
    boxClass = "items-center rounded-xl border border-red-200 bg-red-50 py-4";
    textClass = "text-base font-semibold text-red-600";
    spinnerColor = "#DC2626";
  }
  if (loading) {
    boxClass = boxClass + " opacity-70";
  }

  return (
    <TouchableOpacity className={boxClass} onPress={onPress} disabled={loading} activeOpacity={0.8}>
      {loading ? <ActivityIndicator color={spinnerColor} /> : <Text className={textClass}>{title}</Text>}
    </TouchableOpacity>
  );
}
