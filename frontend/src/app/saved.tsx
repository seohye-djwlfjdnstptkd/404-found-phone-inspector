// S10 저장 완료
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { countsSummary, formatDate } from "../components/result-parts";
import { Button, Card, Footer } from "../components/ui";
import { goHome, goRecords } from "../lib/nav";
import { resetSession, session } from "../lib/session";
import { colors, gradeColors } from "../lib/theme";

const MESSAGES = {
  member: "검수 기록이 계정에 저장됐어요.",
  linked: "가입 전에 저장한 기록까지 계정에 연결됐어요.",
  temp: "이 기기에 임시 저장됐어요.\n회원가입하면 기록을 다시 볼 수 있어요.",
};

export default function SavedScreen() {
  const s = session.saved;
  const status = session.savedStatus ?? "member";
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Ionicons name="checkmark-circle" size={72} color={colors.primary} />
        <Text style={styles.title}>저장했어요</Text>
        <Text style={styles.sub}>{MESSAGES[status]}</Text>
        {s && (
          <Card style={styles.card}>
            <View style={[styles.grade, { backgroundColor: gradeColors[s.grade] }]}>
              <Text style={styles.gradeText}>{s.grade}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{countsSummary(s.classCounts)}</Text>
              <Text style={styles.cardMeta}>
                {s.photoSaved ? "사진 함께 저장" : "사진 없이 저장"} · {formatDate(s.savedAt)}
              </Text>
            </View>
          </Card>
        )}
      </ScrollView>
      <Footer>
        <Button title="기록 보기" variant="outline" onPress={() => goRecords(true)} />
        <Button
          title="새 폰 검수"
          onPress={() => {
            resetSession();
            goHome();
          }}
        />
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 24, alignItems: "center", paddingTop: 60 },
  title: { fontSize: 22, fontWeight: "700", color: colors.primaryDark, marginTop: 16 },
  sub: { fontSize: 14, color: colors.sub, marginTop: 8, textAlign: "center", lineHeight: 21 },
  card: { width: "100%", flexDirection: "row", alignItems: "center", gap: 12, marginTop: 32 },
  grade: { width: 40, height: 40, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  gradeText: { color: "#fff", fontWeight: "800", fontSize: 18 },
  cardTitle: { fontSize: 14, fontWeight: "600", color: colors.text },
  cardMeta: { fontSize: 12, color: colors.sub, marginTop: 4 },
});
