// S05 AI 분석 중
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Button, Footer } from "../components/ui";
import { analyze } from "../lib/api";
import { session } from "../lib/session";
import { colors } from "../lib/theme";

type StepState = "대기" | "진행 중" | "완료";

export default function AnalyzingScreen() {
  const [steps, setSteps] = useState<StepState[]>(["진행 중", "대기", "대기"]);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    if (!session.photoUri) return;
    setError(null);
    setSteps(["진행 중", "대기", "대기"]);
    const t1 = setTimeout(() => setSteps(["완료", "진행 중", "대기"]), 700);
    try {
      const r = await analyze(session.photoUri);
      clearTimeout(t1);
      setSteps(["완료", "완료", "진행 중"]);
      session.result = r;
      setTimeout(() => {
        setSteps(["완료", "완료", "완료"]);
        router.replace("/result");
      }, 500);
    } catch (e: any) {
      clearTimeout(t1);
      setError(e?.message ?? "분석 중 문제가 생겼어요.");
    }
  };

  useEffect(() => {
    run();
  }, []);

  const labels = ["사진 업로드", "손상 탐지", "등급 계산"];
  return (
    <View style={styles.container}>
      <View style={styles.center}>
        {error ? (
          <Ionicons name="alert-circle-outline" size={64} color={colors.danger} />
        ) : (
          <ActivityIndicator size="large" color={colors.primary} style={{ transform: [{ scale: 1.6 }] }} />
        )}
        <Text style={styles.title}>{error ? "분석하지 못했어요" : "AI가 손상 부위를 찾고 있어요"}</Text>
        <Text style={styles.sub}>{error ?? "잠시만 기다려주세요"}</Text>
        {!error && (
          <View style={styles.steps}>
            {labels.map((l, i) => (
              <View key={l} style={styles.step}>
                <Text style={styles.stepLabel}>{l}</Text>
                <Text style={[styles.stepState, steps[i] === "완료" && { color: colors.primaryDark, fontWeight: "700" }]}>
                  {steps[i]}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
      {error && (
        <Footer>
          <Button title="다시 시도" onPress={run} />
          <Button title="다시 촬영" variant="outline" onPress={() => router.back()} />
        </Footer>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { fontSize: 19, fontWeight: "700", color: colors.primaryDark, marginTop: 32 },
  sub: { fontSize: 14, color: colors.sub, marginTop: 8, textAlign: "center" },
  steps: { width: 220, marginTop: 28, gap: 12 },
  step: { flexDirection: "row", justifyContent: "space-between" },
  stepLabel: { color: colors.text, fontSize: 14 },
  stepState: { color: colors.sub, fontSize: 14 },
});
