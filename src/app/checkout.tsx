import Button from "@/components/Button";
import EmptyState from "@/components/EmptyState";
import Field from "@/components/Field";
import Header from "@/components/Header";
import Screen from "@/components/Screen";
import { placeOrder } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { formatPrice, getDeliveryFee, getSubTotal } from "@/utils/format";
import { TEST_CARD_DECLINED, TEST_CARD_OK, processPayment } from "@/utils/paymentGateway";
import {
  firstError,
  validateCardNumber,
  validateCvv,
  validateExpiry,
  validateName,
  validatePhone,
  validateRequired,
} from "@/utils/validation";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

function formatCardNumber(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return digits.slice(0, 2) + "/" + digits.slice(2);
}

export default function CheckoutScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);

  const [phone, setPhone] = useState(user?.phone ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [city, setCity] = useState(user?.city ?? "");

  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");

  const [processing, setProcessing] = useState(false);

  const subtotal = getSubTotal(items);
  const delivery = getDeliveryFee(subtotal);
  const total = subtotal + delivery;

  if (user === null) {
    return null;
  }

  if (items.length === 0 && !processing) {
    return (
      <Screen>
        <Header title="Checkout" />
        <EmptyState icon="cart-outline" title="Your cart is empty" message="Add items to your cart to check out." />
      </Screen>
    );
  }

  async function handlePay() {
    if (user === null || processing) return;

    const error = firstError([
      validatePhone(phone),
      validateRequired(address, "your delivery address"),
      validateRequired(city, "your city"),
      validateCardNumber(cardNumber),
      validateName(cardHolder) === "" ? "" : "Please enter the card holder name",
      validateExpiry(expiry),
      validateCvv(cvv),
    ]);
    if (error !== "") {
      Alert.alert("Invalid details", error);
      return;
    }

    let paymentRef = "";
    setProcessing(true);
    try {
      // 1) Payment gateway (simulated)
      const result = await processPayment(cardNumber, total);

      if (!result.success) {
        setProcessing(false);
        Alert.alert("Payment failed", result.message);
        return;
      }

      paymentRef = result.reference;

      // 2) Save the order + order details in the Supabase database
      const saved = await placeOrder({
        items: items,
        address: address.trim(),
        city: city.trim(),
        phone: phone.replace(/[\s-]/g, ""),
        paymentMethod: "Card **** " + cardNumber.replace(/\s/g, "").slice(-4),
        paymentRef: result.reference,
      });

      // 3) Clear the cart and show the success alert
      clearCart();
      setProcessing(false);
      Alert.alert(
        "Payment successful 🎉",
        "Order #" + saved.orderId + " has been placed.\nPaid: " + formatPrice(saved.total) + "\nRef: " + result.reference,
        [{ text: "View my orders", onPress: () => router.replace("/orders") }],
        { cancelable: false }
      );
    } catch {
      setProcessing(false);
      if (paymentRef !== "") {
        Alert.alert(
          "Order could not be saved",
          "Your payment was approved (Ref: " + paymentRef + ") but the order could not be saved. Please check your connection and contact support with this reference."
        );
      } else {
        Alert.alert("Something went wrong", "We could not complete your payment. Please try again.");
      }
    }
  }

  return (
    <Screen bottom>
      <Header title="Checkout" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
          <Text className="mb-3 text-lg font-bold text-gray-900">Order summary</Text>
          <View className="mb-5 rounded-2xl border border-gray-100 bg-gray-50 p-4">
            {items.map((item) => (
              <View key={item.product.id + "-" + item.size} className="mb-2 flex-row justify-between">
                <Text className="flex-1 pr-2 text-gray-700" numberOfLines={1}>
                  {item.quantity} x {item.product.name} ({item.size})
                </Text>
                <Text className="font-medium text-gray-900">{formatPrice(item.product.price * item.quantity)}</Text>
              </View>
            ))}
            <View className="my-2 h-px bg-gray-200" />
            <View className="mb-1 flex-row justify-between">
              <Text className="text-gray-500">Subtotal</Text>
              <Text className="text-gray-900">{formatPrice(subtotal)}</Text>
            </View>
            <View className="mb-1 flex-row justify-between">
              <Text className="text-gray-500">Delivery</Text>
              <Text className="text-gray-900">{delivery === 0 ? "Free" : formatPrice(delivery)}</Text>
            </View>
            <View className="mt-1 flex-row justify-between">
              <Text className="text-base font-bold text-gray-900">Total</Text>
              <Text className="text-base font-bold text-primary">{formatPrice(total)}</Text>
            </View>
          </View>

          <Text className="mb-3 text-lg font-bold text-gray-900">Delivery details</Text>
          <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={12} placeholder="0771234567" />
          <Field label="Address" value={address} onChangeText={setAddress} placeholder="No, street" />
          <Field label="City" value={city} onChangeText={setCity} placeholder="Colombo" />

          <Text className="mb-1 mt-2 text-lg font-bold text-gray-900">Payment</Text>
          <Text className="mb-3 text-xs text-gray-500">Sandbox gateway. No real money is charged.</Text>
          <Field
            label="Card number"
            value={cardNumber}
            onChangeText={(t) => setCardNumber(formatCardNumber(t))}
            keyboardType="number-pad"
            placeholder="4242 4242 4242 4242"
            maxLength={19}
          />
          <Field label="Card holder name" value={cardHolder} onChangeText={setCardHolder} autoCapitalize="characters" placeholder="NAME ON CARD" />
          <View className="flex-row">
            <View className="mr-3 flex-1">
              <Field
                label="Expiry"
                value={expiry}
                onChangeText={(t) => setExpiry(formatExpiry(t))}
                keyboardType="number-pad"
                placeholder="MM/YY"
                maxLength={5}
              />
            </View>
            <View className="flex-1">
              <Field
                label="CVV"
                value={cvv}
                onChangeText={(t) => setCvv(t.replace(/\D/g, "").slice(0, 3))}
                keyboardType="number-pad"
                placeholder="123"
                secureTextEntry={true}
                maxLength={3}
              />
            </View>
          </View>

          <TouchableOpacity
            className="mb-4 items-center py-1"
            onPress={() => {
              setCardNumber(TEST_CARD_OK);
              setCardHolder(user.name.toUpperCase());
              setExpiry("12/30");
              setCvv("123");
            }}
          >
            <Text className="font-medium text-primary">Fill test card</Text>
          </TouchableOpacity>
          <Text className="mb-4 text-center text-xs text-gray-400">
            Test card {TEST_CARD_OK} is approved. {TEST_CARD_DECLINED} is declined.
          </Text>

          <Button title={"Pay " + formatPrice(total)} onPress={handlePay} loading={processing} />
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={processing} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" }}>
          <View className="items-center rounded-2xl bg-white px-8 py-6">
            <ActivityIndicator size="large" color="#BE123C" />
            <Text className="mt-4 font-semibold text-gray-900">Processing payment...</Text>
            <Text className="mt-1 text-xs text-gray-500">Please do not close the app</Text>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
