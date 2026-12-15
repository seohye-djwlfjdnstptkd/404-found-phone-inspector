// 회원가입(S08) / 로그인(S09) 공통 입력 폼
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../lib/theme";
import { Button } from "./ui";

type Props = {
  title: string;
  subtitle?: string;
  notice: string;
  submitLabel: string;
  passwordHint: string;
  onSubmit: (email: string, password: string) => Promise<void>;
  switchLabel: string;
  onSwitch: () => void;
  minPassword: number;
};

export function AuthForm(p: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("이메일 형식을 확인해 주세요.");
    if (password.length < p.minPassword) return setError(`비밀번호는 ${p.minPassword}자 이상이어야 해요.`);
    setLoading(true);
    try {
      await p.onSubmit(email.trim(), password);
    } catch (e: any) {
      setError(e?.message ?? "문제가 생겼어요. 다시 시도해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{p.title}</Text>
        {p.subtitle && <Text style={styles.sub}>{p.subtitle}</Text>}
        <View style={{ gap: 6, marginTop: 24 }}>
          <Text style={styles.label}>이메일</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="example@email.com"
            placeholderTextColor="#A0A8AE"
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
        </View>
        <View style={{ gap: 6, marginTop: 16 }}>
          <Text style={styles.label}>비밀번호</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder={p.passwordHint}
            placeholderTextColor="#A0A8AE"
            secureTextEntry
          />
        </View>
        <Text style={styles.notice}>{p.notice}</Text>
        {error && <Text style={styles.error}>{error}</Text>}
        <Button title={p.submitLabel} onPress={submit} loading={loading} style={{ marginTop: 20 }} />
        <Button title={p.switchLabel} variant="ghost" onPress={p.onSwitch} style={{ marginTop: 8 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 24 },
  title: { fontSize: 26, fontWeight: "700", color: colors.primaryDark },
  sub: { fontSize: 14, color: colors.sub, marginTop: 6 },
  label: { fontSize: 13, color: colors.sub, fontWeight: "600" },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13,
    fontSize: 15, color: colors.text,
  },
  notice: {
    marginTop: 16, padding: 12, borderRadius: 10, backgroundColor: colors.surface, color: colors.text, fontSize: 13,
  },
  error: { color: colors.danger, marginTop: 12 },
});
