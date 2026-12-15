// 검수 결과 화면(S06)과 기록 상세(S12)에서 같이 쓰는 부분
import { useEffect, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import Svg, { Polygon, Rect } from "react-native-svg";
import { CLASS_LABELS, colors, gradeColors } from "../lib/theme";
import type { ClassCounts, Damage, Grade } from "../lib/types";

export function GradeBadge({ grade, reason }: { grade: Grade; reason: string }) {
  return (
    <View style={styles.gradeCard}>
      <View style={[styles.gradeBox, { backgroundColor: gradeColors[grade] }]}>
        <Text style={styles.gradeLetter}>{grade}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.gradeTitle}>{grade}등급</Text>
        <Text style={styles.gradeReason}>{reason}</Text>
      </View>
    </View>
  );
}

// 사진 위에 손상 영역(실선=스크래치, 점선=깨짐)과 번호 표시
export function DamagePhoto({
  uri,
  damages,
  width,
  height,
}: {
  uri: string;
  damages: Damage[];
  width?: number;
  height?: number;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(
    width && height ? { w: width, h: height } : null
  );
  useEffect(() => {
    if (size) return;
    Image.getSize(uri, (w, h) => setSize({ w, h }), () => setSize({ w: 3, h: 4 }));
  }, [uri]);

  if (!size) return <View style={[styles.photoBox, { aspectRatio: 3 / 4 }]} />;
  const W = 1000;
  const H = (1000 * size.h) / size.w;
  const ratio = size.w / size.h;
  // 폭을 재지 않고 비율(aspectRatio)로 크기를 잡는다. 가로로 꽉 차되 높이는 최대 460 까지만.
  return (
    <View style={styles.photoWrap}>
      <View style={{ width: "100%", maxWidth: 460 * ratio, aspectRatio: ratio, alignSelf: "center" }}>
        <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="stretch" />
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          {damages.map((d) => {
            const dash = d.kind === "crack" ? "14,10" : undefined;
            const color = d.severity === "severe" ? colors.danger : colors.primary;
            return d.polygon.length >= 3 ? (
              <Polygon
                key={d.id}
                points={d.polygon.map((p) => `${p.x * W},${p.y * H}`).join(" ")}
                fill="none"
                stroke={color}
                strokeWidth={5}
                strokeDasharray={dash}
              />
            ) : (
              <Rect
                key={d.id}
                x={d.bbox.x * W}
                y={d.bbox.y * H}
                width={d.bbox.w * W}
                height={d.bbox.h * H}
                fill="none"
                stroke={color}
                strokeWidth={5}
                strokeDasharray={dash}
              />
            );
          })}
        </Svg>
        {damages.map((d) => (
          <View
            key={`n${d.id}`}
            style={[styles.num, { left: `${d.bbox.x * 100}%`, top: `${d.bbox.y * 100}%` }]}
          >
            <Text style={styles.numText}>{d.id}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.legend}>실선 = 스크래치 · 점선 = 깨짐 (AI 분할 영역 표시)</Text>
    </View>
  );
}

export function ClassCountGrid({ counts }: { counts: ClassCounts }) {
  const items = [1, 2, 3, 4].map((id) => ({
    id,
    label: CLASS_LABELS[id],
    n: counts[`class${id}` as keyof ClassCounts],
  }));
  return (
    <View style={styles.grid}>
      {items.map((it) => (
        <View key={it.id} style={styles.gridCell}>
          <Text style={[styles.gridNum, it.n > 0 && it.id % 2 === 0 && { color: colors.danger }]}>{it.n}</Text>
          <Text style={styles.gridLabel}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function DamageList({ damages }: { damages: Damage[] }) {
  if (damages.length === 0) {
    return <Text style={styles.empty}>발견된 손상이 없어요.</Text>;
  }
  return (
    <View style={styles.list}>
      {damages.map((d) => (
        <View key={d.id} style={styles.row}>
          <View style={styles.rowNum}>
            <Text style={styles.numText}>{d.id}</Text>
          </View>
          <Text style={[styles.rowLabel, d.severity === "severe" && { color: colors.danger }]}>{d.label}</Text>
          <Text style={styles.rowMeta}>
            {d.location} · {d.sizeLabel}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function countsSummary(c: ClassCounts) {
  const parts = [1, 2, 3, 4]
    .map((id) => ({ label: CLASS_LABELS[id], n: c[`class${id}` as keyof ClassCounts] }))
    .filter((x) => x.n > 0)
    .map((x) => `${x.label} ${x.n}`);
  return parts.length ? parts.join(" · ") : "손상 없음";
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

const styles = StyleSheet.create({
  gradeCard: {
    flexDirection: "row", alignItems: "center", gap: 14, padding: 14,
    borderWidth: 1, borderColor: colors.border, borderRadius: 12,
  },
  gradeBox: { width: 52, height: 52, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  gradeLetter: { color: "#fff", fontSize: 26, fontWeight: "800" },
  gradeTitle: { fontSize: 18, fontWeight: "700", color: colors.primaryDark },
  gradeReason: { fontSize: 14, color: colors.sub, marginTop: 2 },
  photoWrap: { backgroundColor: colors.surface, borderRadius: 12, padding: 12, gap: 8 },
  photoBox: { width: "100%", backgroundColor: colors.surface, borderRadius: 12 },
  num: {
    position: "absolute", width: 22, height: 22, borderRadius: 11, marginLeft: -11, marginTop: -11,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, borderColor: "#fff",
  },
  numText: { fontSize: 12, fontWeight: "700", color: colors.primaryDark },
  legend: { fontSize: 12, color: colors.sub, textAlign: "center" },
  grid: { flexDirection: "row", borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  gridCell: { flex: 1, alignItems: "center", paddingVertical: 12, gap: 4 },
  gridNum: { fontSize: 20, fontWeight: "800", color: colors.primaryDark },
  gridLabel: { fontSize: 11, color: colors.sub, textAlign: "center" },
  list: { borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  row: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  rowNum: {
    width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  rowLabel: { fontSize: 15, fontWeight: "600", color: colors.text },
  rowMeta: { marginLeft: "auto", fontSize: 13, color: colors.sub },
  empty: { color: colors.sub, textAlign: "center", paddingVertical: 16 },
});
