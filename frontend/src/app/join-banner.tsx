// B01 가입 안내 배너 (비회원 첫 저장 시 1회)
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../components/ui";
import { colors } from "../lib/theme";

export default function JoinBanner() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.backdrop}>
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <Text style={styles.title}>기록을 다시 보려면{"\n"}회원가입이 필요해요</Text>
        <Text style={styles.sub}>가입하면 기록이 안전하게 보관돼요.</Text>
        <Button title="회원가입" onPress={() => router.replace({ pathname: "/signup", params: { from: "save" } })} />
        <Button title="나중에" variant="outline" onPress={() => router.replace("/saved")} />
        <Button
          title="이미 계정이 있어요"
          variant="ghost"
          onPress={() => router.replace({ pathname: "/login", params: { from: "save" } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, gap: 10,
  },
  title: { fontSize: 19, fontWeight: "700", color: colors.primaryDark },
  sub: { fontSize: 14, color: colors.sub, lineHeight: 21, marginBottom: 10 },
});
