import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { syncUser } from "./api";
import { AuthState, ensureSignedIn, getAuth, onAuthChange } from "./auth";

const Ctx = createContext<{ user: AuthState | null; ready: boolean }>({ user: null, ready: false });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthState | null>(getAuth());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const off = onAuthChange(setUser);
    // 앱 첫 실행 시 임시 계정 자동 생성 → 서버에 사용자 등록
    ensureSignedIn()
      .then(() => syncUser().catch(() => {}))
      .catch(() => {})
      .finally(() => setReady(true));
    return off;
  }, []);

  return <Ctx.Provider value={{ user, ready }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
