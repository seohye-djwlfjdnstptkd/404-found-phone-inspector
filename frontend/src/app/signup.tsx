// S08 회원가입
import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { AuthForm } from "../components/auth-form";
import { syncUser } from "../lib/api";
import { signUpWithEmail } from "../lib/auth";
import { session } from "../lib/session";
import { colors } from "../lib/theme";

export default function SignupScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AuthForm
        title="회원가입"
        subtitle="이메일과 비밀번호만 있으면 돼요."
        notice="가입 전에 저장한 기록도 이 계정에 함께 연결돼요."
        submitLabel="가입하기"
        passwordHint="8자 이상"
        minPassword={8}
        switchLabel="이미 계정이 있어요"
        onSwitch={() => router.replace({ pathname: "/login", params: { from: from ?? "" } })}
        onSubmit={async (email, password) => {
          await signUpWithEmail(email, password);
          await syncUser().catch(() => {});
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
