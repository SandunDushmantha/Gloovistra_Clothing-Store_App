import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { Product } from "@/types";
import { formatPrice } from "@/utils/format";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import SafeImage from "./SafeImage";

type Props = {
  product: Product;
};

export default function ProductCard({ product }: Props) {
  const router = useRouter();
  const addToCart = useCartStore((state) => state.addToCart);
  const wishlistIds = useWishlistStore((state) => state.ids);
  const toggleWishlist = useWishlistStore((state) => state.toggle);

  const isFavorite = wishlistIds.includes(product.id);

  function openDetails() {
    router.push("/product/" + product.id);
  }

  function handleWishlist() {
    const added = toggleWishlist(product.id);
    Alert.alert(added ? "Added to wishlist" : "Removed from wishlist", product.name);
  }

  function handleAdd() {
    // Items with several sizes need a size choice, so open the details page.
    if (product.sizes.length > 1) {
      Alert.alert("Select a size", "Please choose a size for " + product.name + " first.", [
        { text: "Cancel", style: "cancel" },
        { text: "Choose size", onPress: openDetails },
      ]);
      return;
    }
    addToCart(product, product.sizes[0], 1);
    Alert.alert("Added to cart", product.name + " was added to your cart.");
  }

  return (
    <View className="w-1/2 p-2">
      <TouchableOpacity
        className="rounded-2xl border border-gray-100 bg-white p-2"
        style={{
          shadowColor: "#000",
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        }}
        activeOpacity={0.9}
        onPress={openDetails}
      >
        <View>
          <SafeImage uri={product.imageUrl} color={product.color} width="100%" height={150} />
          <TouchableOpacity
            className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-white"
            onPress={handleWishlist}
          >
            <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={18} color={isFavorite ? "#BE123C" : "#9CA3AF"} />
          </TouchableOpacity>

          {product.oldPrice > 0 && (
            <View className="absolute left-2 top-2 rounded-full bg-red-500 px-2 py-0.5">
              <Text className="text-xs font-bold text-white">SALE</Text>
            </View>
          )}
        </View>

        <View className="px-1 pb-1 pt-3">
          <Text className="text-xs text-gray-500">{product.category}</Text>
          <Text className="mt-0.5 text-sm font-semibold text-gray-900" numberOfLines={2}>
            {product.name}
          </Text>

          <View className="mt-1 flex-row items-center">
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text className="ml-1 text-xs text-gray-500">{product.rating.toFixed(1)}</Text>
          </View>

          <View className="mt-2 flex-row items-center justify-between">
            <View style={{ flexShrink: 1 }}>
              <Text className="text-sm font-bold text-gray-900">{formatPrice(product.price)}</Text>
              {product.oldPrice > 0 && (
                <Text className="text-xs text-gray-400 line-through">{formatPrice(product.oldPrice)}</Text>
              )}
            </View>

            <TouchableOpacity
              className="ml-2 h-9 w-9 items-center justify-center rounded-full bg-primary"
              onPress={handleAdd}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
}
