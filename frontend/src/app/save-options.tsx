// S07 저장 옵션
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { Button, Card, Footer } from "../components/ui";
import { saveInspection } from "../lib/api";
import { getAuth } from "../lib/auth";
import { session } from "../lib/session";
import { colors } from "../lib/theme";

export default function SaveOptions() {
  const [savePhoto, setSavePhoto] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const r = session.result;
  const uri = session.photoUri;

  const save = async () => {
    // 이미 저장한 뒤 뒤로 돌아온 경우 → 중복 저장하지 않고 완료 화면으로
    if (session.saved) {
      router.replace("/saved");
      return;
    }
    if (!r) return;
    setSaving(true);
    setError(null);
    try {
      session.saved = await saveInspection(r.damages, savePhoto, r.modelVersion, uri);
      const anon = getAuth()?.isAnonymous ?? true;
      if (!anon) {
        session.savedStatus = "member";
        router.replace("/saved");
        return;
      }
      session.savedStatus = "temp";
      // 비회원이 저장할 때마다 가입 안내(B01)를 보여준다
      router.push("/join-banner");
    } catch (e: any) {
      setError(e?.message ?? "저장 중 문제가 생겼어요.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>검수 기록</Text>
        <Card>
          <View style={styles.rowTitle}>
            <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
            <Text style={styles.cardTitle}>항상 저장돼요</Text>
          </View>
          <Text style={styles.cardDesc}>등급 · 손상 목록(종류·위치·크기) · Class별 개수 · 저장 시각</Text>
        </Card>
        <Text style={styles.section}>사진</Text>
        <Card style={styles.photoCard}>
          {uri ? <Image source={{ uri }} style={styles.thumb} /> : <View style={styles.thumb} />}
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>사진도 함께 저장</Text>
            <Text style={styles.cardDesc}>끄면 사진 없이 결과 기록만 남아요.</Text>
          </View>
          <Switch
            value={savePhoto}
            onValueChange={setSavePhoto}
            trackColor={{ true: colors.primary, false: colors.border }}
            thumbColor="#fff"
          />
        </Card>
        {error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>
      <Footer>
        <Button title="저장하기" onPress={save} loading={saving} />
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, gap: 10 },
  section: { fontSize: 14, fontWeight: "700", color: colors.sub, marginTop: 8 },
  rowTitle: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.primaryDark },
  cardDesc: { fontSize: 13, color: colors.sub, marginTop: 6, lineHeight: 19 },
  photoCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  thumb: { width: 48, height: 64, borderRadius: 8, backgroundColor: colors.surface },
  error: { color: colors.danger, marginTop: 8 },
});
