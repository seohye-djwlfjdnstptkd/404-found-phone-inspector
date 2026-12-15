import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../lib/auth-context";
import { colors } from "../lib/theme";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.primaryDark,
          headerTitleStyle: { fontWeight: "700", color: colors.primaryDark },
          headerShadowVisible: true,
          contentStyle: { backgroundColor: colors.bg },
          headerBackButtonDisplayMode: "minimal",
        }}
      >
        <Stack.Screen name="index" options={{ title: "촬영 가이드" }} />
        <Stack.Screen name="camera" options={{ headerShown: false }} />
        <Stack.Screen name="help" options={{ presentation: "transparentModal", headerShown: false, animation: "fade" }} />
        <Stack.Screen name="quality" options={{ title: "사진 확인" }} />
        <Stack.Screen name="analyzing" options={{ title: "", headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="result" options={{ title: "검수 결과", headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="save-confirm" options={{ presentation: "transparentModal", headerShown: false, animation: "fade" }} />
        <Stack.Screen name="save-options" options={{ title: "저장하기" }} />
        <Stack.Screen name="join-banner" options={{ presentation: "transparentModal", headerShown: false, animation: "fade" }} />
        <Stack.Screen name="signup" options={{ title: "" }} />
        <Stack.Screen name="login" options={{ title: "" }} />
        <Stack.Screen name="saved" options={{ title: "저장 완료", headerBackVisible: false, gestureEnabled: false }} />
        <Stack.Screen name="records" options={{ title: "검수 기록" }} />
        <Stack.Screen name="record/[id]" options={{ title: "기록 상세" }} />
        <Stack.Screen name="locked" options={{ title: "검수 기록" }} />
      </Stack>
    </AuthProvider>
  );
}
