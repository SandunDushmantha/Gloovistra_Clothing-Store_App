import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import SafeImage from "@/components/SafeImage";
import Screen from "@/components/Screen";
import { useCartStore } from "@/store/cartStore";
import { FREE_DELIVERY_OVER, formatPrice, getDeliveryFee, getSubTotal } from "@/utils/format";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Alert, FlatList, Text, TouchableOpacity, View } from "react-native";

export default function CartScreen() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const remove = useCartStore((state) => state.remove);

  const subtotal = getSubTotal(items);
  const delivery = getDeliveryFee(subtotal);
  const total = subtotal + delivery;

  function confirmRemove(productId: number, size: string, name: string) {
    Alert.alert("Remove item", "Remove " + name + " from your cart?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => remove(productId, size) },
    ]);
  }

  function handleCheckout() {
    if (items.length === 0) {
      Alert.alert("Cart is empty", "Add some items before checking out.");
      return;
    }
    router.push("/checkout");
  }

  return (
    <Screen>
      <View className="px-4 pb-2 pt-4">
        <Text className="text-2xl font-bold text-gray-900">My cart</Text>
      </View>

      {items.length === 0 ? (
        <EmptyState icon="cart-outline" title="Your cart is empty" message="Browse products and add something you like." />
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(item) => item.product.id + "-" + item.size}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
            renderItem={({ item }) => (
              <View className="mb-3 flex-row rounded-2xl border border-gray-100 bg-white p-3">
                <SafeImage uri={item.product.imageUrl} color={item.product.color} width={84} height={96} radius={12} />

                <View className="ml-3 flex-1 justify-between">
                  <View>
                    <View className="flex-row items-start justify-between">
                      <Text className="flex-1 pr-2 font-semibold text-gray-900" numberOfLines={2}>
                        {item.product.name}
                      </Text>
                      <TouchableOpacity onPress={() => confirmRemove(item.product.id, item.size, item.product.name)}>
                        <Ionicons name="trash-outline" size={20} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                    <Text className="mt-0.5 text-xs text-gray-500">Size: {item.size}</Text>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text className="font-bold text-gray-900">{formatPrice(item.product.price * item.quantity)}</Text>
                    <View className="flex-row items-center">
                      <TouchableOpacity
                        className="h-8 w-8 items-center justify-center rounded-full bg-gray-100"
                        onPress={() => {
                          if (item.quantity <= 1) {
                            confirmRemove(item.product.id, item.size, item.product.name);
                          } else {
                            setQuantity(item.product.id, item.size, item.quantity - 1);
                          }
                        }}
                      >
                        <Ionicons name="remove" size={16} color="#111827" />
                      </TouchableOpacity>
                      <Text className="mx-3 font-semibold text-gray-900">{item.quantity}</Text>
                      <TouchableOpacity
                        className="h-8 w-8 items-center justify-center rounded-full bg-primary"
                        onPress={() => {
                          if (item.quantity >= 10) {
                            Alert.alert("Limit reached", "You can order at most 10 of the same item.");
                            return;
                          }
                          setQuantity(item.product.id, item.size, item.quantity + 1);
                        }}
                      >
                        <Ionicons name="add" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            )}
          />

          <View className="border-t border-gray-100 bg-white px-4 pb-4 pt-3">
            <Row label="Subtotal" value={formatPrice(subtotal)} />
            <Row label="Delivery" value={delivery === 0 ? "Free" : formatPrice(delivery)} />
            {delivery > 0 && (
              <Text className="mb-1 text-xs text-gray-400">Free delivery over {formatPrice(FREE_DELIVERY_OVER)}</Text>
            )}
            <View className="mb-3 mt-1 flex-row justify-between">
              <Text className="text-lg font-bold text-gray-900">Total</Text>
              <Text className="text-lg font-bold text-primary">{formatPrice(total)}</Text>
            </View>
            <Button title="Proceed to checkout" onPress={handleCheckout} />
          </View>
        </>
      )}
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="mb-1 flex-row justify-between">
      <Text className="text-gray-500">{label}</Text>
      <Text className="font-medium text-gray-900">{value}</Text>
    </View>
  );
}
