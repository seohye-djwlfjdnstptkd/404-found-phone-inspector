import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../lib/theme";

type BtnProps = {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "outline" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

export function Button({ title, onPress, variant = "primary", disabled, loading, style }: BtnProps) {
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [
        styles.btn,
        variant === "primary" && styles.primary,
        variant === "outline" && styles.outline,
        variant === "ghost" && styles.ghost,
        pressed && { opacity: 0.8 },
        off && { opacity: 0.5 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primaryDark} />
      ) : (
        <Text style={[styles.btnText, variant === "ghost" && styles.ghostText]}>{title}</Text>
      )}
    </Pressable>
  );
}

// 화면 아래 고정 버튼 영역 (폰 하단 바에 가리지 않게)
export function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={[styles.footer, { paddingBottom: 16 + insets.bottom }]}>{children}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  btn: { minHeight: 52, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  primary: { backgroundColor: colors.primary },
  outline: { backgroundColor: colors.bg, borderWidth: 1.5, borderColor: colors.primary },
  ghost: { backgroundColor: "transparent", minHeight: 40 },
  btnText: { color: colors.primaryDark, fontSize: 16, fontWeight: "700" },
  ghostText: { color: colors.sub, fontSize: 14, fontWeight: "500", textDecorationLine: "underline" },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: 10, backgroundColor: colors.bg },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, backgroundColor: colors.bg },
});
