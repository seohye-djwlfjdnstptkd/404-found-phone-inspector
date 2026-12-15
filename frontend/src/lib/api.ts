// 백엔드 API 호출. API_BASE_URL이 비어 있으면 목업(임시 데이터)으로 동작.
import { Platform } from "react-native";
import { getAuth, getIdToken } from "./auth";
import { API_BASE_URL, USE_MOCK } from "./config";
import * as mock from "./mock";
import { getItem, setItem } from "./storage";
import {
  AnalyzeResult,
  ApiError,
  Damage,
  Inspection,
  InspectionList,
  QualityResult,
  UserInfo,
} from "./types";

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const t = token ?? (await getIdToken());
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { ...(init.headers as any), Authorization: `Bearer ${t}` },
    });
  } catch (e: any) {
    // [진단] 실패한 요청과 원인을 같이 보여준다 (원인 파악 후 제거 가능)
    throw new ApiError(
      0,
      "NETWORK",
      `서버에 연결할 수 없어요. 인터넷 연결을 확인해 주세요. [${API_BASE_URL}${path} / ${String(e?.message ?? e).slice(0, 120)}]`
    );
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = data?.error ?? {};
    throw new ApiError(res.status, e.code ?? "HTTP_ERROR", e.message ?? "요청 중 문제가 생겼어요.", e);
  }
  return data as T;
}

// 사진을 multipart로 붙이기 (웹은 Blob, 앱은 {uri,name,type})
async function appendImage(form: FormData, field: string, uri: string) {
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append(field, blob, "photo.jpg");
  } else {
    // Expo 의 fetch 는 React Native 방식 { uri, name, type } 첨부를 지원하지 않는다
    // ("Unsupported FormDataPart implementation"). 파일을 읽어서 bytes() 를 가진 값으로 첨부한다.
    const { File } = await import("expo-file-system");
    const file = new File(uri);
    form.append(field, {
      name: "photo.jpg",
      type: "image/jpeg",
      bytes: async () => new Uint8Array(await file.arrayBuffer()),
    } as any);
  }
}

export async function syncUser(): Promise<UserInfo> {
  if (USE_MOCK) return mock.me(getAuth()!);
  return request<UserInfo>("/v1/users/sync", { method: "POST" });
}

export async function getMe(): Promise<UserInfo> {
  if (USE_MOCK) return mock.me(getAuth()!);
  return request<UserInfo>("/v1/users/me");
}

export async function mergeAnonymous(anonymousIdToken: string) {
  if (USE_MOCK) return mock.merge(anonymousIdToken, getAuth()!);
  return request<{ movedCount: number; user: UserInfo }>("/v1/users/merge", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ anonymousIdToken }),
  });
}

export async function qualityCheck(photoUri: string): Promise<QualityResult> {
  if (USE_MOCK) return mock.quality();
  const form = new FormData();
  await appendImage(form, "image", photoUri);
  return request<QualityResult>("/v1/quality-check", { method: "POST", body: form });
}

export async function analyze(photoUri: string): Promise<AnalyzeResult> {
  if (USE_MOCK) return mock.analyze(photoUri);
  const form = new FormData();
  await appendImage(form, "image", photoUri);
  return request<AnalyzeResult>("/v1/analyze", { method: "POST", body: form });
}

export async function saveInspection(
  damages: Damage[],
  savePhoto: boolean,
  modelVersion: string,
  photoUri: string | null
): Promise<Inspection> {
  if (USE_MOCK) return mock.save(getAuth()!, damages, savePhoto, modelVersion, photoUri);
  const form = new FormData();
  form.append("payload", JSON.stringify({ damages, savePhoto, modelVersion }));
  if (savePhoto && photoUri) await appendImage(form, "photo", photoUri);
  const saved = await request<Inspection>("/v1/inspections", { method: "POST", body: form });
  await rememberSavedId(saved.id);
  return saved;
}

// 이 기기에서 저장한 기록 id 를 기억해 둔다.
// 서버의 목록 조회(GET /v1/inspections)가 오류일 때, 기록 하나씩 조회(GET /v1/inspections/{id})로 목록을 대신 만든다.
const SAVED_IDS_KEY = "saved_inspection_ids";

async function rememberSavedId(id: string) {
  const ids = (await getItem<string[]>(SAVED_IDS_KEY)) ?? [];
  if (!ids.includes(id)) await setItem(SAVED_IDS_KEY, [id, ...ids].slice(0, 200));
}

// 서버 목록 조회가 안 될 때(서버 오류·연결 불가) 이 기기에서 저장한 기록으로 목록을 만든다.
async function listFromSavedIds(): Promise<InspectionList> {
  const ids = (await getItem<string[]>(SAVED_IDS_KEY)) ?? [];
  const results = await Promise.allSettled(ids.map((id) => getInspection(id)));
  const items = results
    .filter((r): r is PromiseFulfilledResult<Inspection> => r.status === "fulfilled")
    .map((r) => r.value)
    .sort((a, b) => (a.savedAt < b.savedAt ? 1 : -1));
  return { items, total: items.length, nextCursor: null };
}

export async function listInspections(cursor?: string | null): Promise<InspectionList> {
  if (USE_MOCK) return mock.list(getAuth()!);
  const q = cursor ? `?limit=20&cursor=${encodeURIComponent(cursor)}` : "?limit=20";
  try {
    return await request<InspectionList>(`/v1/inspections${q}`);
  } catch (e) {
    // 회원 전용 잠금(403) 등 의미 있는 오류는 그대로 전달, 서버 오류(5xx)·연결 불가만 대체 목록을 사용
    const retryable = e instanceof ApiError && (e.status === 0 || e.status >= 500);
    if (!retryable || cursor) throw e;
    const fallback = await listFromSavedIds();
    if (fallback.items.length === 0) throw e;
    return fallback;
  }
}

export async function getInspection(id: string): Promise<Inspection> {
  if (USE_MOCK) return mock.get(getAuth()!, id);
  return request<Inspection>(`/v1/inspections/${encodeURIComponent(id)}`);
}
