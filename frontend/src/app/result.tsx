// S06 검수 결과
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ClassCountGrid, DamageList, DamagePhoto, GradeBadge } from "../components/result-parts";
import { Button, Footer } from "../components/ui";
import { session } from "../lib/session";
import { colors } from "../lib/theme";

export default function ResultScreen() {
  const r = session.result;
  const uri = session.photoUri;
  if (!r || !uri) {
    return (
      <View style={styles.empty}>
        <Text style={{ color: colors.sub }}>결과가 없어요. 다시 촬영해 주세요.</Text>
        <Button title="처음으로" onPress={() => router.dismissTo("/")} style={{ marginTop: 16 }} />
      </View>
    );
  }
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <GradeBadge grade={r.grade} reason={r.reason} />
        <DamagePhoto uri={uri} damages={r.damages} width={r.imageWidth} height={r.imageHeight} />
        <Text style={styles.section}>Class별 개수</Text>
        <ClassCountGrid counts={r.classCounts} />
        <Text style={styles.section}>손상 목록</Text>
        <DamageList damages={r.damages} />
      </ScrollView>
      <Footer>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button title="다시 촬영" variant="outline" style={{ flex: 1 }} onPress={() => router.back()} />
          <Button title="완료" style={{ flex: 1 }} onPress={() => router.push("/save-confirm")} />
        </View>
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 14 },
  section: { fontSize: 15, fontWeight: "700", color: colors.primaryDark, marginTop: 6 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
});
