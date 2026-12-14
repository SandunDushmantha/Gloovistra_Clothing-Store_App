import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Header from "@/components/Header";
import SafeImage from "@/components/SafeImage";
import Screen from "@/components/Screen";
import { useCartStore } from "@/store/cartStore";
import { useProductStore } from "@/store/productStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { formatPrice } from "@/utils/format";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function ProductDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const products = useProductStore((state) => state.products);
  const addToCart = useCartStore((state) => state.addToCart);
  const wishlistIds = useWishlistStore((state) => state.ids);
  const toggleWishlist = useWishlistStore((state) => state.toggle);

  const [size, setSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  const product = products.find((p) => p.id === parseInt(String(id), 10));

  if (product === undefined) {
    return (
      <Screen>
        <Header title="Product" />
        <EmptyState icon="alert-circle-outline" title="Product not found" message="This product is no longer available." />
      </Screen>
    );
  }

  const isFavorite = wishlistIds.includes(product.id);
  const singleSize = product.sizes.length === 1;
  const selectedSize = singleSize ? product.sizes[0] : size;

  function handleAdd() {
    if (product === undefined) return;
    if (selectedSize === null) {
      Alert.alert("Select a size", "Please choose a size before adding to cart.");
      return;
    }
    addToCart(product, selectedSize, quantity);
    Alert.alert("Added to cart", quantity + " x " + product.name + " (" + selectedSize + ")", [
      { text: "Keep shopping", style: "cancel" },
      { text: "View cart", onPress: () => router.push("/cart") },
    ]);
  }

  function handleWishlist() {
    if (product === undefined) return;
    const added = toggleWishlist(product.id);
    Alert.alert(added ? "Added to wishlist" : "Removed from wishlist", product.name);
  }

  return (
    <Screen bottom>
      <Header title="Details" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }}>
        <SafeImage uri={product.imageUrl} color={product.color} width="100%" height={320} radius={20} />

        <View className="mt-4 flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-sm text-gray-500">{product.category}</Text>
            <Text className="text-2xl font-bold text-gray-900">{product.name}</Text>
          </View>
          <TouchableOpacity
            className="h-11 w-11 items-center justify-center rounded-full bg-gray-100"
            onPress={handleWishlist}
          >
            <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={22} color={isFavorite ? "#BE123C" : "#6B7280"} />
          </TouchableOpacity>
        </View>

        <View className="mt-2 flex-row items-center">
          <Ionicons name="star" size={16} color="#F59E0B" />
          <Text className="ml-1 text-gray-600">{product.rating.toFixed(1)}</Text>
        </View>

        <View className="mt-3 flex-row items-end">
          <Text className="text-2xl font-bold text-primary">{formatPrice(product.price)}</Text>
          {product.oldPrice > 0 && (
            <Text className="mb-0.5 ml-3 text-base text-gray-400 line-through">{formatPrice(product.oldPrice)}</Text>
          )}
        </View>

        <Text className="mt-4 leading-6 text-gray-600">{product.description}</Text>

        {!singleSize && (
          <View className="mt-5">
            <Text className="mb-2 font-semibold text-gray-900">Size</Text>
            <View className="flex-row flex-wrap">
              {product.sizes.map((s) => (
                <TouchableOpacity
                  key={s}
                  className={
                    size === s
                      ? "mb-2 mr-2 rounded-xl border border-primary bg-primary px-5 py-2.5"
                      : "mb-2 mr-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5"
                  }
                  onPress={() => setSize(s)}
                >
                  <Text className={size === s ? "font-semibold text-white" : "font-medium text-gray-700"}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View className="mt-4 flex-row items-center">
          <Text className="mr-4 font-semibold text-gray-900">Quantity</Text>
          <TouchableOpacity
            className="h-9 w-9 items-center justify-center rounded-full bg-gray-100"
            onPress={() => setQuantity(Math.max(1, quantity - 1))}
          >
            <Ionicons name="remove" size={18} color="#111827" />
          </TouchableOpacity>
          <Text className="mx-4 text-base font-semibold text-gray-900">{quantity}</Text>
          <TouchableOpacity
            className="h-9 w-9 items-center justify-center rounded-full bg-primary"
            onPress={() => {
              if (quantity >= 10) {
                Alert.alert("Limit reached", "You can order at most 10 of the same item.");
                return;
              }
              setQuantity(quantity + 1);
            }}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View className="mt-6">
          <Button title="Add to cart" onPress={handleAdd} />
        </View>
      </ScrollView>
    </Screen>
  );
}
