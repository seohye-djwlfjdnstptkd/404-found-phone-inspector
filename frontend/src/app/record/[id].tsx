// S12 검수 기록 상세
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { ClassCountGrid, DamageList, DamagePhoto, formatDate, GradeBadge } from "../../components/result-parts";
import { getInspection } from "../../lib/api";
import { colors } from "../../lib/theme";
import type { Inspection } from "../../lib/types";

export default function RecordDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<Inspection | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getInspection(id)
      .then(setData)
      .catch((e) => setError(e?.message ?? "기록을 불러오지 못했어요."));
  }, [id]);

  if (error) return <Text style={styles.msg}>{error}</Text>;
  if (!data) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <GradeBadge grade={data.grade} reason={data.reason} />
      <Text style={styles.date}>저장 시각 {formatDate(data.savedAt)}</Text>
      {data.photoUrl ? (
        <DamagePhoto uri={data.photoUrl} damages={data.damages} />
      ) : (
        <View style={styles.noPhoto}>
          <Text style={styles.noPhotoText}>사진 없이 저장한 기록이에요.</Text>
        </View>
      )}
      <Text style={styles.section}>Class별 개수</Text>
      <ClassCountGrid counts={data.classCounts} />
      <Text style={styles.section}>손상 목록</Text>
      <DamageList damages={data.damages} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  date: { fontSize: 13, color: colors.sub },
  section: { fontSize: 15, fontWeight: "700", color: colors.primaryDark, marginTop: 6 },
  noPhoto: {
    height: 120, borderRadius: 12, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center",
  },
  noPhotoText: { color: colors.sub },
  msg: { color: colors.sub, textAlign: "center", marginTop: 40 },
});
