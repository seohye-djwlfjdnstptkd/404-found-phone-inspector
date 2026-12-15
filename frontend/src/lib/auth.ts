// 로그인 처리
// - Firebase 키가 있으면 Firebase Auth REST API 사용 (익명 로그인, 이메일 가입/로그인)
// - 없으면 백엔드 개발 모드 토큰("dev:<uid>" / "dev:<uid>:anon") 사용
import { FIREBASE_API_KEY, USE_FIREBASE } from "./config";
import { getItem, removeItem, setItem } from "./storage";
import { ApiError } from "./types";

export type AuthState = {
  uid: string;
  email: string | null;
  isAnonymous: boolean;
  idToken: string;
  refreshToken: string;
  expiresAt: number; // ms
};

const KEY = "auth_state";
let current: AuthState | null = null;
const listeners = new Set<(s: AuthState | null) => void>();

function emit() {
  listeners.forEach((l) => l(current));
}

export function onAuthChange(fn: (s: AuthState | null) => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function getAuth() {
  return current;
}

async function save(s: AuthState | null) {
  current = s;
  if (s) await setItem(KEY, s);
  else await removeItem(KEY);
  emit();
}

const FB = "https://identitytoolkit.googleapis.com/v1";

const FB_ERRORS: Record<string, string> = {
  EMAIL_EXISTS: "이미 가입된 이메일이에요.",
  INVALID_EMAIL: "이메일 형식이 올바르지 않아요.",
  WEAK_PASSWORD: "비밀번호는 6자 이상이어야 해요.",
  EMAIL_NOT_FOUND: "가입되지 않은 이메일이에요.",
  INVALID_PASSWORD: "비밀번호가 맞지 않아요.",
  INVALID_LOGIN_CREDENTIALS: "이메일 또는 비밀번호가 맞지 않아요.",
  USER_DISABLED: "사용할 수 없는 계정이에요.",
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN: "다시 로그인해 주세요.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "잠시 후 다시 시도해 주세요.",
  OPERATION_NOT_ALLOWED: "이 방법으로는 가입할 수 없어요. 관리자에게 문의해 주세요.",
  TOKEN_EXPIRED: "로그인 정보가 만료됐어요. 앱을 다시 열어 주세요.",
  INVALID_ID_TOKEN: "로그인 정보가 올바르지 않아요. 앱을 다시 열어 주세요.",
  USER_NOT_FOUND: "계정 정보를 찾을 수 없어요. 앱을 다시 열어 주세요.",
};

async function fbPost(url: string, body: object) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const raw: string = data?.error?.message ?? "AUTH_ERROR";
    const code = raw.split(" ")[0].split(":")[0];
    throw new ApiError(res.status, code, FB_ERRORS[code] ?? "로그인 중 문제가 생겼어요.");
  }
  return data;
}

function fromFirebase(d: any, isAnonymous: boolean, email: string | null): AuthState {
  return {
    uid: d.localId ?? d.user_id,
    email,
    isAnonymous,
    idToken: d.idToken ?? d.id_token,
    refreshToken: d.refreshToken ?? d.refresh_token,
    expiresAt: Date.now() + (Number(d.expiresIn ?? d.expires_in ?? 3600) - 60) * 1000,
  };
}

function randomId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function devState(uid: string, email: string | null, isAnonymous: boolean): AuthState {
  return {
    uid,
    email,
    isAnonymous,
    idToken: isAnonymous ? `dev:${uid}:anon` : `dev:${uid}`,
    refreshToken: "",
    expiresAt: Number.MAX_SAFE_INTEGER,
  };
}

function emailToUid(email: string) {
  // 개발 모드: 같은 이메일이면 같은 계정이 되도록
  return "u_" + email.toLowerCase().replace(/[^a-z0-9]/g, "_");
}

// 앱 시작 시: 저장된 로그인 정보 불러오기, 없으면 익명(임시) 계정 생성
export async function ensureSignedIn(): Promise<AuthState> {
  if (current) return current;
  const saved = await getItem<AuthState>(KEY);
  // 개발 토큰 ↔ Firebase 모드가 바뀌었으면 예전 로그인 정보는 버리고 새로 시작
  const savedIsDev = saved?.idToken.startsWith("dev:") ?? false;
  if (saved && savedIsDev === !USE_FIREBASE) {
    current = saved;
    emit();
    return saved;
  }
  return signInAnonymously();
}

export async function signInAnonymously(): Promise<AuthState> {
  if (!USE_FIREBASE) {
    const s = devState("anon_" + randomId(), null, true);
    await save(s);
    return s;
  }
  const d = await fbPost(`${FB}/accounts:signUp?key=${FIREBASE_API_KEY}`, { returnSecureToken: true });
  const s = fromFirebase(d, true, null);
  await save(s);
  return s;
}

// 요청 보낼 때 쓸 토큰 (만료됐으면 새로 받기)
export async function getIdToken(): Promise<string> {
  const s = current ?? (await ensureSignedIn());
  if (!USE_FIREBASE || Date.now() < s.expiresAt) return s.idToken;
  const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE_API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refreshToken)}`,
  });
  const d = await res.json();
  if (!res.ok) {
    // 갱신 실패 → 새 임시 계정
    const n = await signInAnonymously();
    return n.idToken;
  }
  const next = { ...s, ...fromFirebase(d, s.isAnonymous, s.email) };
  await save(next);
  return next.idToken;
}

// 회원가입: 지금 임시 계정에 이메일/비밀번호를 연결 → 임시 기록이 그대로 이어짐
export async function signUpWithEmail(email: string, password: string): Promise<AuthState> {
  const s = current ?? (await ensureSignedIn());
  if (!USE_FIREBASE) {
    const n = devState(s.uid, email, false);
    await save(n);
    return n;
  }
  const token = await getIdToken();
  // 익명 계정에 이메일/비밀번호 연결. Firebase SDK 의 linkWithCredential 과 같은 요청(accounts:signUp + idToken).
  // accounts:update 로 이메일을 바꾸면 "Please verify the new email before changing email" 로 거부된다.
  const d = await fbPost(`${FB}/accounts:signUp?key=${FIREBASE_API_KEY}`, {
    idToken: token,
    email,
    password,
    returnSecureToken: true,
  });
  const n = fromFirebase({ ...d, localId: d.localId ?? s.uid }, false, email);
  await save(n);
  return n;
}

// 로그인(기존 계정): 로그인 전 임시 계정 토큰을 돌려줌 → 기록 이전(merge)에 사용
export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ state: AuthState; anonymousToken: string | null }> {
  const before = current;
  const anonymousToken = before?.isAnonymous ? await getIdToken() : null;
  if (!USE_FIREBASE) {
    if (password.length < 6) throw new ApiError(400, "INVALID_PASSWORD", "비밀번호가 맞지 않아요.");
    const n = devState(emailToUid(email), email, false);
    await save(n);
    return { state: n, anonymousToken };
  }
  const d = await fbPost(`${FB}/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`, {
    email,
    password,
    returnSecureToken: true,
  });
  const n = fromFirebase(d, false, email);
  await save(n);
  return { state: n, anonymousToken };
}

export async function signOut() {
  await save(null);
  await signInAnonymously();
}
