// S11 검수 기록 목록 (회원 전용)
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { countsSummary, formatDate } from "../components/result-parts";
import { Button } from "../components/ui";
import { listInspections } from "../lib/api";
import { goHome } from "../lib/nav";
import { colors, gradeColors } from "../lib/theme";
import type { Inspection } from "../lib/types";

export default function RecordsScreen() {
  const [items, setItems] = useState<Inspection[]>([]);
  const [total, setTotal] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await listInspections();
      setItems(r.items);
      setTotal(r.total);
      setCursor(r.nextCursor ?? null);
    } catch (e: any) {
      if (e?.code === "ANONYMOUS_LOCKED") router.replace("/locked");
      else setError(e?.message ?? "기록을 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (!cursor) return;
    try {
      const r = await listInspections(cursor);
      setItems((prev) => [...prev, ...r.items]);
      setCursor(r.nextCursor ?? null);
    } catch {}
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerLeft: () => (
            <Pressable onPress={goHome} hitSlop={12}>
              <Ionicons name="chevron-back" size={26} color={colors.primaryDark} />
            </Pressable>
          ),
        }}
      />
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.sub}>{error}</Text>
          <Button title="다시 시도" onPress={load} style={{ marginTop: 16, alignSelf: "stretch" }} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ padding: 20, gap: 12 }}
          onEndReached={loadMore}
          ListHeaderComponent={<Text style={styles.total}>총 {total}건</Text>}
          ListEmptyComponent={<Text style={styles.sub}>아직 저장한 기록이 없어요.</Text>}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => router.push(`/record/${item.id}`)}>
              {item.photoUrl ? (
                <Image source={{ uri: item.photoUrl }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.noPhoto]}>
                  <Text style={styles.noPhotoText}>사진{"\n"}없음</Text>
                </View>
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.rowTop}>
                  <Text style={[styles.grade, { color: gradeColors[item.grade] }]}>{item.grade}등급</Text>
                  <Text style={styles.date}>{formatDate(item.savedAt)}</Text>
                </View>
                <Text style={styles.summary}>{countsSummary(item.classCounts)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.sub} />
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  total: { fontSize: 14, color: colors.sub, fontWeight: "600" },
  sub: { color: colors.sub, textAlign: "center", marginTop: 20 },
  card: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 12,
    borderWidth: 1, borderColor: colors.border, borderRadius: 12,
  },
  thumb: { width: 52, height: 68, borderRadius: 8, backgroundColor: colors.surface },
  noPhoto: { alignItems: "center", justifyContent: "center" },
  noPhotoText: { fontSize: 11, color: colors.sub, textAlign: "center" },
  rowTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  grade: { fontSize: 16, fontWeight: "800" },
  date: { fontSize: 12, color: colors.sub },
  summary: { fontSize: 13, color: colors.text },
});
