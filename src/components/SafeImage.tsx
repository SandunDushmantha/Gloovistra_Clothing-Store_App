import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { DimensionValue, Image, View } from "react-native";

type Props = {
  uri: string;
  color: string;
  width: DimensionValue;
  height: number;
  radius?: number;
};

export default function SafeImage({ uri, color, width, height, radius = 16 }: Props) {
  const [failed, setFailed] = useState(false);

  return (
    <View style={{ width: width, height: height, backgroundColor: color, borderRadius: radius, overflow: "hidden" }}>
      {!failed && uri !== "" && (
        <Image
          source={{ uri: uri }}
          style={{ width: "100%", height: "100%" }}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      )}
      {(failed || uri === "") && (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name="shirt-outline" size={Math.min(40, height / 2)} color="#9CA3AF" />
        </View>
      )}
    </View>
  );
}
