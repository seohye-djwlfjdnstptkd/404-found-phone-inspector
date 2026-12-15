// 촬영 → 품질 검사 → 분석 → 결과 → 저장 흐름에서 화면끼리 주고받는 데이터
import type { AnalyzeResult, Inspection, QualityResult } from "./types";

type Session = {
  photoUri: string | null;
  quality: QualityResult | null;
  result: AnalyzeResult | null;
  saved: Inspection | null;
  savedStatus: "member" | "linked" | "temp" | null;
  retryReason: string | null; // 품질 미달로 촬영 화면에 돌아갈 때 안내 문구
};

export const session: Session = {
  photoUri: null,
  quality: null,
  result: null,
  saved: null,
  savedStatus: null,
  retryReason: null,
};

export function resetSession() {
  session.photoUri = null;
  session.quality = null;
  session.result = null;
  session.saved = null;
  session.savedStatus = null;
  session.retryReason = null;
}
