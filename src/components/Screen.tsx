import { ReactNode } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

type Props = {
  children: ReactNode;
  bottom?: boolean;
};

export default function Screen({ children, bottom }: Props) {
  const edges: ("top" | "bottom")[] = bottom === true ? ["top", "bottom"] : ["top"];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={edges}>
      {children}
    </SafeAreaView>
  );
}
