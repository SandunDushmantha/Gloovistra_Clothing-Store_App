import { useAuthStore } from "@/store/authStore";
import { Redirect } from "expo-router";

// Entry point: send the user to the right place depending on login state.
export default function Index() {
  const user = useAuthStore((state) => state.user);
  if (user === null) {
    return <Redirect href="/login" />;
  }
  return <Redirect href="/home" />;
}
