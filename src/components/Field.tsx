import { Text, TextInput, TextInputProps, View } from "react-native";

type Props = TextInputProps & {
  label: string;
};

export default function Field({ label, ...inputProps }: Props) {
  return (
    <View className="mb-4">
      <Text className="mb-2 font-medium text-gray-800">{label}</Text>
      <TextInput
        className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-gray-900"
        placeholderTextColor="#9CA3AF"
        autoCorrect={false}
        {...inputProps}
      />
    </View>
  );
}
