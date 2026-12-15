// 목업 모드: 서버 없이 앱 흐름을 확인하기 위한 가짜 응답 (백엔드 DETECTOR=mock 과 비슷한 결과)
import { Image } from "react-native";
import type { AuthState } from "./auth";
import { computeGrade, countClasses } from "./grading";
import { CLASS_LABELS } from "./theme";
import {
  AnalyzeResult,
  ApiError,
  Damage,
  Inspection,
  InspectionList,
  QualityResult,
  UserInfo,
} from "./types";

type Doc = Inspection & { uid: string; localPhoto: string | null };
const docs: Doc[] = [];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function getSize(uri: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) =>
    Image.getSize(uri, (w, h) => resolve({ w, h }), () => resolve({ w: 1000, h: 2000 }))
  );
}

const V = ["상단", "중앙", "하단"];
const H = ["좌측", "중앙", "우측"];
function location(cx: number, cy: number) {
  const v = V[Math.min(Math.floor(cy * 3), 2)];
  const h = H[Math.min(Math.floor(cx * 3), 2)];
  return v === "중앙" && h === "중앙" ? "중앙" : `${v} ${h}`;
}

export async function quality(): Promise<QualityResult> {
  await wait(1200);
  return {
    passed: true,
    brightness: { ok: true, value: 60, message: "밝기가 적당해요" },
    sharpness: { ok: true, value: 120, message: "선명해요" },
    glare: { ok: true, value: 0, message: "반사광이 없어요" },
  };
}

export async function analyze(uri: string): Promise<AnalyzeResult> {
  await wait(2500);
  const { w, h } = await getSize(uri);
  let seed = hash(uri);
  const rnd = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return (seed % 10000) / 10000;
  };
  const n = Math.floor(rnd() * 5); // 0~4개
  const raw = Array.from({ length: n }, () => {
    const classId = ([1, 1, 1, 2, 3, 4] as const)[Math.floor(rnd() * 6)];
    const x = 0.15 + rnd() * 0.6;
    const y = 0.15 + rnd() * 0.65;
    const bw = 0.05 + rnd() * 0.12;
    const bh = 0.03 + rnd() * 0.08;
    return { classId, x, y, bw, bh, conf: 0.5 + rnd() * 0.45 };
  });
  raw.sort((a, b) => {
    const sa = a.classId === 2 || a.classId === 4 ? -a.classId : 0;
    const sb = b.classId === 2 || b.classId === 4 ? -b.classId : 0;
    return sa - sb || b.bw * b.bh - a.bw * a.bh;
  });
  const damages: Damage[] = raw.map((r, i) => {
    const area = r.bw * r.bh;
    return {
      id: i + 1,
      classId: r.classId,
      label: CLASS_LABELS[r.classId],
      kind: r.classId <= 2 ? "scratch" : "crack",
      severity: r.classId === 2 || r.classId === 4 ? "severe" : "minor",
      confidence: Number(r.conf.toFixed(2)),
      bbox: { x: r.x, y: r.y, w: r.bw, h: r.bh },
      polygon: [
        { x: r.x, y: r.y },
        { x: r.x + r.bw, y: r.y },
        { x: r.x + r.bw, y: r.y + r.bh },
        { x: r.x, y: r.y + r.bh },
      ],
      areaRatio: area,
      location: location(r.x + r.bw / 2, r.y + r.bh / 2),
      sizeLabel: `약 ${(area * 100).toFixed(1)}%`,
    };
  });
  const classCounts = countClasses(damages);
  const { grade, reason } = computeGrade(classCounts);
  return { grade, reason, classCounts, damages, imageWidth: w, imageHeight: h, modelVersion: "mock-0" };
}

export async function save(
  user: AuthState,
  damages: Damage[],
  savePhoto: boolean,
  modelVersion: string,
  photoUri: string | null
): Promise<Inspection> {
  await wait(800);
  const classCounts = countClasses(damages);
  const { grade, reason } = computeGrade(classCounts);
  const doc: Doc = {
    id: "insp_" + Date.now().toString(36),
    uid: user.uid,
    grade,
    reason,
    classCounts,
    damages,
    damageCount: damages.length,
    photoSaved: savePhoto,
    photoUrl: savePhoto ? photoUri : null,
    localPhoto: savePhoto ? photoUri : null,
    savedAt: new Date().toISOString(),
    modelVersion,
  };
  docs.unshift(doc);
  return doc;
}

function lockedError(user: AuthState) {
  return new ApiError(403, "ANONYMOUS_LOCKED", "기록 보기는 회원가입 후 이용할 수 있어요.", {
    pendingCount: docs.filter((d) => d.uid === user.uid).length,
  });
}

export async function list(user: AuthState): Promise<InspectionList> {
  await wait(400);
  if (user.isAnonymous) throw lockedError(user);
  const items = docs.filter((d) => d.uid === user.uid);
  return { items, nextCursor: null, total: items.length };
}

export async function get(user: AuthState, id: string): Promise<Inspection> {
  await wait(300);
  if (user.isAnonymous) throw lockedError(user);
  const d = docs.find((x) => x.id === id && x.uid === user.uid);
  if (!d) throw new ApiError(404, "NOT_FOUND", "기록을 찾을 수 없어요.");
  return d;
}

export async function me(user: AuthState): Promise<UserInfo> {
  return {
    uid: user.uid,
    email: user.email,
    isAnonymous: user.isAnonymous,
    inspectionCount: docs.filter((d) => d.uid === user.uid).length,
  };
}

export async function merge(anonymousToken: string, user: AuthState) {
  // 개발 토큰 "dev:<uid>:anon" 또는 Firebase 토큰(JWT)에서 uid 꺼내기
  let anonUid = "";
  if (anonymousToken.startsWith("dev:")) {
    anonUid = anonymousToken.split(":")[1];
  } else {
    try {
      const part = anonymousToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      anonUid = JSON.parse(atob(part.padEnd(Math.ceil(part.length / 4) * 4, "="))).user_id ?? "";
    } catch {}
  }
  let moved = 0;
  docs.forEach((d) => {
    if (d.uid === anonUid) {
      d.uid = user.uid;
      moved++;
    }
  });
  return { movedCount: moved, user: await me(user) };
}
