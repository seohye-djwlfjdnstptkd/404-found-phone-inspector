// S03 사진 품질 검사: 밝기 · 선명도 · 반사광
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { Button, Footer } from "../components/ui";
import { qualityCheck } from "../lib/api";
import { session } from "../lib/session";
import { colors } from "../lib/theme";
import type { QualityResult } from "../lib/types";

const ITEMS = [
  { key: "brightness", label: "밝기" },
  { key: "sharpness", label: "선명도 (흔들림)" },
  { key: "glare", label: "반사광" },
] as const;

export default function QualityScreen() {
  const uri = session.photoUri;
  const [result, setResult] = useState<QualityResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (!uri) return;
    setError(null);
    setResult(null);
    try {
      const r = await qualityCheck(uri);
      session.quality = r;
      setResult(r);
      if (r.passed) setTimeout(() => router.replace("/analyzing"), 700);
    } catch (e: any) {
      setError(e?.message ?? "사진 확인 중 문제가 생겼어요.");
    }
  };

  useEffect(() => {
    run();
  }, []);

  const retake = () => {
    const failed = result ? ITEMS.map((i) => result[i.key]).filter((x) => !x.ok).map((x) => x.message) : [];
    session.retryReason = failed.join(", ");
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {uri && <Image source={{ uri }} style={styles.thumb} resizeMode="cover" />}
        <Text style={styles.title}>
          {error ? "사진을 확인하지 못했어요" : !result ? "사진 품질을 확인하고 있어요" : result.passed ? "좋아요! 분석을 시작할게요" : "다시 찍어야 해요"}
        </Text>
        <View style={styles.box}>
          {ITEMS.map((it, idx) => {
            const item = result?.[it.key];
            return (
              <View key={it.key} style={[styles.row, idx < 2 && styles.rowBorder]}>
                <Text style={styles.label}>{it.label}</Text>
                {!item ? (
                  error ? (
                    <Text style={styles.wait}>-</Text>
                  ) : (
                    <View style={styles.status}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={styles.wait}>확인 중…</Text>
                    </View>
                  )
                ) : (
                  <View style={styles.status}>
                    <Ionicons
                      name={item.ok ? "checkmark-circle" : "close-circle"}
                      size={18}
                      color={item.ok ? colors.primary : colors.danger}
                    />
                    <Text style={[styles.msg, !item.ok && { color: colors.danger }]}>{item.message}</Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
      {(error || (result && !result.passed)) && (
        <Footer>
          {error && <Button title="다시 시도" onPress={run} />}
          <Button title="다시 찍기" variant={error ? "outline" : "primary"} onPress={retake} />
        </Footer>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, padding: 20, alignItems: "center" },
  thumb: { width: 140, height: 220, borderRadius: 14, backgroundColor: colors.surface, marginTop: 8 },
  title: { fontSize: 19, fontWeight: "700", color: colors.primaryDark, marginVertical: 20 },
  box: { width: "100%", borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  label: { fontSize: 15, color: colors.text, fontWeight: "600" },
  status: { flexDirection: "row", alignItems: "center", gap: 6 },
  wait: { color: colors.sub, fontSize: 14 },
  msg: { color: colors.text, fontSize: 14 },
  error: { color: colors.danger, marginTop: 16, textAlign: "center" },
});
