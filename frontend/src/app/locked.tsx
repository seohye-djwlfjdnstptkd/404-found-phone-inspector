// G01 기록 잠김 안내 (비회원이 기록 보기를 눌렀을 때)
import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button, Footer } from "../components/ui";
import { getMe } from "../lib/api";
import { getAuth } from "../lib/auth";
import { goHome } from "../lib/nav";
import { colors } from "../lib/theme";

export default function LockedScreen() {
  const [count, setCount] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      // 이미 회원이면 바로 기록 목록으로
      if (getAuth() && !getAuth()!.isAnonymous) {
        router.replace("/records");
        return;
      }
      getMe()
        .then((u) => setCount(u.inspectionCount))
        .catch(() => setCount(null));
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
      <View style={styles.center}>
        <View style={styles.iconBox}>
          <Ionicons name="lock-closed" size={36} color={colors.primaryDark} />
        </View>
        <Text style={styles.title}>회원가입 후 기록을 볼 수 있어요</Text>
        <Text style={styles.sub}>가입하면 검수 기록을 안전하게 보관하고{"\n"}다시 볼 수 있어요.</Text>
        {count !== null && count > 0 && (
          <Text style={styles.count}>이 기기에 임시 저장된 기록 {count}건</Text>
        )}
      </View>
      <Footer>
        <Button title="회원가입" onPress={() => router.push({ pathname: "/signup", params: { from: "locked" } })} />
        <Button
          title="이미 계정이 있어요 · 로그인"
          variant="ghost"
          onPress={() => router.push({ pathname: "/login", params: { from: "locked" } })}
        />
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  iconBox: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primarySoft,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 19, fontWeight: "700", color: colors.primaryDark, marginTop: 20, textAlign: "center" },
  sub: { fontSize: 14, color: colors.sub, marginTop: 10, textAlign: "center", lineHeight: 21 },
  count: {
    marginTop: 20, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16,
    backgroundColor: colors.surface, color: colors.primaryDark, fontWeight: "600", overflow: "hidden",
  },
});
