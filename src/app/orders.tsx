import EmptyState from "@/components/EmptyState";
import Header from "@/components/Header";
import Screen from "@/components/Screen";
import { cancelOrder, getMyOrders } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { Order } from "@/types";
import { formatDate, formatPrice } from "@/utils/format";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, Text, View } from "react-native";

export default function OrdersScreen() {
  const user = useAuthStore((state) => state.user);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (user === null) return;
      try {
        const result = await getMyOrders();
        if (!cancelled) setOrders(result);
      } catch {
        if (!cancelled) setOrders([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Long-press an order card to cancel (delete) it. Only "Processing" orders can be cancelled.
  function confirmCancel(order: Order) {
    if (order.status !== "Processing") {
      Alert.alert("Cannot cancel", "Order #" + order.id + " is already " + order.status + " and cannot be cancelled.");
      return;
    }
    Alert.alert("Cancel order", "Do you want to cancel order #" + order.id + "?", [
      { text: "No", style: "cancel" },
      {
        text: "Yes, cancel",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelOrder(order.id);
            setOrders((current) => current.filter((o) => o.id !== order.id));
            Alert.alert("Order cancelled", "Order #" + order.id + " was cancelled.");
          } catch (e) {
            Alert.alert("Could not cancel", e instanceof Error ? e.message : "Please try again.");
          }
        },
      },
    ]);
  }

  return (
    <Screen bottom>
      <Header title="My orders" />
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#BE123C" />
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(o) => String(o.id)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, flexGrow: 1 }}
          ListEmptyComponent={
            <EmptyState icon="receipt-outline" title="No orders yet" message="Your completed orders will appear here." />
          }
          renderItem={({ item }) => (
            <Pressable onLongPress={() => confirmCancel(item)} delayLongPress={500}>
            <View className="mb-3 rounded-2xl border border-gray-100 bg-white p-4">
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold text-gray-900">Order #{item.id}</Text>
                <View className="rounded-full bg-primary-light px-3 py-1">
                  <Text className="text-xs font-semibold text-primary">{item.status}</Text>
                </View>
              </View>
              <Text className="mt-0.5 text-xs text-gray-500">{formatDate(item.createdAt)}</Text>

              <View className="my-3 h-px bg-gray-100" />

              {item.lines.map((line) => (
                <View key={line.id} className="mb-1 flex-row justify-between">
                  <Text className="flex-1 pr-2 text-gray-700" numberOfLines={1}>
                    {line.quantity} x {line.productName} ({line.size})
                  </Text>
                  <Text className="text-gray-900">{formatPrice(line.unitPrice * line.quantity)}</Text>
                </View>
              ))}

              <View className="my-3 h-px bg-gray-100" />

              <View className="flex-row justify-between">
                <Text className="font-bold text-gray-900">Total</Text>
                <Text className="font-bold text-primary">{formatPrice(item.total)}</Text>
              </View>
              <Text className="mt-2 text-xs text-gray-500">
                {item.paymentMethod} · Ref {item.paymentRef}
              </Text>
              <Text className="text-xs text-gray-500">
                Deliver to: {item.address}, {item.city}
              </Text>
            </View>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}
