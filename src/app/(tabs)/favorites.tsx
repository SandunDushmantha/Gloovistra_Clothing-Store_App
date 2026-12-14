import EmptyState from "@/components/EmptyState";
import ProductCard from "@/components/ProductCard";
import Screen from "@/components/Screen";
import { useProductStore } from "@/store/productStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { useMemo } from "react";
import { FlatList, Text, View } from "react-native";

export default function WishlistScreen() {
  const products = useProductStore((state) => state.products);
  const ids = useWishlistStore((state) => state.ids);

  const favorites = useMemo(() => products.filter((p) => ids.includes(p.id)), [products, ids]);

  return (
    <Screen>
      <FlatList
        data={favorites}
        keyExtractor={(item) => String(item.id)}
        numColumns={2}
        renderItem={({ item }) => <ProductCard product={item} />}
        ListHeaderComponent={
          <View className="px-4 pb-2 pt-4">
            <Text className="text-2xl font-bold text-gray-900">My wishlist</Text>
            <Text className="text-gray-500">{favorites.length} item(s) saved</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState icon="heart-outline" title="Your wishlist is empty" message="Tap the heart on any product to save it here." />
        }
        contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 24 }}
      />
    </Screen>
  );
}
