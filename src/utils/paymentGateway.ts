// Simulated payment gateway (sandbox).
// - Any valid card number is approved.
// - 4000 0000 0000 0002 is always declined (to test the failure alert).
// Swap the body of processPayment() for a real gateway (PayHere, Stripe...) later.

export type PaymentResult = {
  success: boolean;
  reference: string;
  message: string;
};

export const TEST_CARD_OK = "4242 4242 4242 4242";
export const TEST_CARD_DECLINED = "4000 0000 0000 0002";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function processPayment(cardNumber: string, amount: number): Promise<PaymentResult> {
  await sleep(2000);

  const digits = cardNumber.replace(/\s/g, "");
  if (amount <= 0) {
    return { success: false, reference: "", message: "Invalid payment amount" };
  }
  if (digits === "4000000000000002") {
    return { success: false, reference: "", message: "Your card was declined (insufficient funds)." };
  }

  const reference = "GLV-" + Date.now().toString(36).toUpperCase();
  return { success: true, reference: reference, message: "Payment approved" };
}
