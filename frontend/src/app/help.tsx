// H01 촬영 도움말 팝업 (아래에서 올라오는 바텀시트)
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../lib/theme";

const QA = [
  {
    q: "왜 다시 찍으라고 하나요?",
    a: "사진이 어둡거나, 흐리거나, 반사광이 있으면 AI가 손상을 정확히 찾기 어려워요. 정확한 등급을 위해 다시 찍어주세요.",
  },
  {
    q: "화면은 왜 꺼야 하나요?",
    a: "켜진 화면의 밝은 색이나 아이콘이 스크래치처럼 보일 수 있어요. 꺼진 검은 화면에서 손상이 가장 잘 보여요.",
  },
  {
    q: "반사광은 어떻게 피하나요?",
    a: "조명 바로 아래를 피하고, 폰을 살짝 기울여 화면에 불빛이 비치지 않게 해주세요.",
  },
  {
    q: "사진이 자꾸 흐리게 나와요.",
    a: "폰을 바닥에 두고 찍거나, 화면을 눌러 초점을 맞춘 뒤 찍어주세요.",
  },
  {
    q: "가이드 틀에 꼭 맞춰야 하나요?",
    a: "폰이 너무 작거나 잘리면 손상 위치를 정확히 표시하기 어려워요. 틀에 꽉 차게 맞춰주세요.",
  },
  {
    q: "케이스나 보호필름은요?",
    a: "케이스는 빼고 찍어주세요. 보호필름의 흠집도 손상으로 잡힐 수 있어요.",
  },
];

export default function HelpSheet() {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => router.back()} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={24} color={colors.primaryDark} />
          </Pressable>
          <Text style={styles.title}>사진 인식이 잘 안 될 때</Text>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }}>
          {QA.map((item) => (
            <View key={item.q} style={styles.qa}>
              <Text style={styles.q}>Q {item.q}</Text>
              <Text style={styles.a}>A {item.a}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" },
  sheet: { height: "67%", backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  title: { fontSize: 17, fontWeight: "700", color: colors.primaryDark },
  qa: { gap: 6, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  q: { fontSize: 15, fontWeight: "700", color: colors.primaryDark },
  a: { fontSize: 14, color: colors.sub, lineHeight: 21 },
});
