// S01 촬영 가이드
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Button, Footer } from "../components/ui";
import { goRecords } from "../lib/nav";
import { resetSession } from "../lib/session";
import { colors } from "../lib/theme";

const TIPS = [
  { title: "화면을 꺼주세요", desc: "꺼진 검은 화면에서 스크래치와 깨짐이 잘 보여요." },
  { title: "반사광을 피해주세요", desc: "조명이 화면에 비치지 않게 각도를 조절하세요." },
  { title: "가이드 틀에 폰을 맞춰주세요", desc: "폰 전체가 틀 안에 꽉 차게 찍어주세요." },
];

export default function GuideScreen() {
  const { width: screenW } = useWindowDimensions();
  const illW = Math.max(360, Math.min(600, screenW - 40)); // 그림 가로(360~600, 서버 첫 렌더에서 폭이 0 이어도 안 사라지게), 세로는 원본 비율(525:258)
  const illH = Math.round((illW * 258) / 525);
  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable style={styles.recordBtn} onPress={() => goRecords()}>
              <Ionicons name="list" size={16} color={colors.primaryDark} />
              <Text style={styles.recordText}>기록 보기</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          source={require("../../assets/images/guide-illustration.png")}
          style={{ width: illW, height: illH, alignSelf: "center", marginBottom: 20, borderRadius: 14 }}
          resizeMode="contain"
          accessibilityLabel="촬영 가이드: 화면을 끄고, 반사광을 피하고, 가이드 틀에 폰을 맞춰요"
        />
        <Text style={styles.heading}>정확한 검수를 위해{"\n"}이렇게 찍어주세요</Text>
        {TIPS.map((tip, i) => (
          <View key={i} style={styles.tip}>
            <View style={styles.tipNumber}>
              <Text style={styles.tipNumberText}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipDesc}>{tip.desc}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <Footer>
        <Button
          title="촬영 시작"
          onPress={() => {
            resetSession();
            router.push("/camera");
          }}
        />
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20 },
  recordBtn: {
    flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: colors.border, borderRadius: 20,
  },
  recordText: { color: colors.primaryDark, fontSize: 14, fontWeight: "600" },
  heading: { fontSize: 22, fontWeight: "700", color: colors.primaryDark, marginBottom: 24, lineHeight: 31 },
  tip: { flexDirection: "row", marginBottom: 20 },
  tipNumber: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center", marginRight: 12,
  },
  tipNumberText: { color: colors.primaryDark, fontWeight: "700" },
  tipTitle: { fontSize: 16, fontWeight: "700", color: colors.primaryDark, marginBottom: 4 },
  tipDesc: { fontSize: 14, color: colors.sub, lineHeight: 20 },
});
