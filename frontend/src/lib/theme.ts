// 화면설계서 기준 색상 (포인트 색: 민트)
export const colors = {
  primary: "#8BCCD2", // 포인트 색 (버튼, 번호 배지)
  primaryDark: "#0E3E45", // 제목, 버튼 글자
  primarySoft: "#E8F5F6",
  text: "#1F2A2E",
  sub: "#6B7780",
  border: "#E3E7EA",
  surface: "#F4F6F7",
  bg: "#FFFFFF",
  danger: "#E5342E",
  dangerSoft: "#FDECEC",
  dark: "#111111",
};

// 등급 색: A 금색, B 은색, C 동색, D 회색
export const gradeColors: Record<string, string> = {
  A: "#D4A72C",
  B: "#A7B0B8",
  C: "#CC8B55",
  D: "#7A7F85",
};

export const CLASS_LABELS: Record<number, string> = {
  1: "경미 스크래치",
  2: "심한 스크래치",
  3: "경미 깨짐",
  4: "심한 깨짐",
};
