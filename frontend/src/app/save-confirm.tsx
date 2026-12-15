// P01 저장 확인 팝업
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "../components/ui";
import { colors } from "../lib/theme";

export default function SaveConfirm() {
  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => router.back()} />
      <View style={styles.box}>
        <Text style={styles.title}>이 결과를 저장할까요?</Text>
        <Text style={styles.sub}>저장 안 하면 같은 폰을 다시 촬영해요.</Text>
        <View style={styles.row}>
          <Button
            title="저장 안 함"
            variant="outline"
            style={{ flex: 1 }}
            onPress={() => router.dismissTo("/camera")}
          />
          <Button title="저장" style={{ flex: 1 }} onPress={() => router.replace("/save-options")} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", padding: 28 },
  box: { width: "100%", maxWidth: 360, backgroundColor: colors.bg, borderRadius: 16, padding: 22 },
  title: { fontSize: 18, fontWeight: "700", color: colors.primaryDark, textAlign: "center" },
  sub: { fontSize: 14, color: colors.sub, textAlign: "center", marginTop: 8 },
  row: { flexDirection: "row", gap: 10, marginTop: 20 },
});
