import { router } from "expo-router";
import { getAuth } from "./auth";

// [기록 보기]: 회원 → 기록 목록(S11), 비회원 → 기록 잠김 안내(G01)
export function goRecords(replace = false) {
  const member = getAuth() && !getAuth()!.isAnonymous;
  const path = member ? "/records" : "/locked";
  if (replace) router.replace(path);
  else router.push(path);
}

// 처음 화면(S01)으로 돌아가기
export function goHome() {
  router.dismissTo("/");
}
