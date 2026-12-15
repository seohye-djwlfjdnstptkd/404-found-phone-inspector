// S09 로그인
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { AuthForm } from "../components/auth-form";
import { mergeAnonymous, syncUser } from "../lib/api";
import { signInWithEmail } from "../lib/auth";
import { session } from "../lib/session";
import { colors } from "../lib/theme";

export default function LoginScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AuthForm
        title="로그인"
        notice="이 기기에서 임시 저장한 기록도 계정에 연결돼요."
        submitLabel="로그인"
        passwordHint="비밀번호"
        minPassword={6}
        switchLabel="계정이 없어요 · 회원가입"
        onSwitch={() => router.replace({ pathname: "/signup", params: { from: from ?? "" } })}
        onSubmit={async (email, password) => {
          const { anonymousToken } = await signInWithEmail(email, password);
          await syncUser().catch(() => {});
          // 임시 계정의 기록을 로그인한 계정으로 옮기기
          if (anonymousToken) await mergeAnonymous(anonymousToken).catch(() => {});
          if (from === "save") {
            session.savedStatus = "linked";
            router.replace("/saved");
          } else {
            router.replace("/records");
          }
        }}
      />
    </View>
  );
}
