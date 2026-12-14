import EmptyState from "@/components/EmptyState";
import ProductCard from "@/components/ProductCard";
import Screen from "@/components/Screen";
import { useAuthStore } from "@/store/authStore";
import { useProductStore } from "@/store/productStore";
import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const products = useProductStore((state) => state.products);
  const categories = useProductStore((state) => state.categories);

  const [selected, setSelected] = useState<number | null>(null); // null = all categories
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (selected !== null && p.categoryId !== selected) return false;
      if (q !== "" && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, selected, query]);

  const firstName = user !== null ? user.name.split(" ")[0] : "";

  const header = (
    <View>
      <View className="px-4 pb-2 pt-4">
        <Text className="text-sm text-gray-500">Hello, {firstName} 👋</Text>
        <Text className="text-2xl font-bold text-gray-900">Find your style</Text>
      </View>

      <View className="mx-4 mb-3 mt-2 flex-row items-center rounded-xl border border-gray-200 bg-gray-50 px-3">
        <Ionicons name="search" size={18} color="#9CA3AF" />
        <TextInput
          className="ml-2 flex-1 py-3 text-base text-gray-900"
          placeholder="Search clothes, shoes, bags..."
          placeholderTextColor="#9CA3AF"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
        />
        {query !== "" && (
          <TouchableOpacity onPress={() => setQuery("")}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <Chip label="All" active={selected === null} onPress={() => setSelected(null)} />
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} active={selected === c.id} onPress={() => setSelected(c.id)} />
        ))}
      </ScrollView>
    </View>
  );

  return (
    <Screen>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        renderItem={({ item }) => <ProductCard product={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState icon="search-outline" title="No products found" message="Try a different search or category." />
        }
        contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      className={active ? "mr-2 rounded-full bg-primary px-4 py-2" : "mr-2 rounded-full border border-gray-200 bg-white px-4 py-2"}
      onPress={onPress}
    >
      <Text className={active ? "font-semibold text-white" : "font-medium text-gray-700"}>{label}</Text>
    </TouchableOpacity>
  );
}
