// 백엔드 app/grading.py 와 같은 기준 (목업 모드에서 사용)
import type { ClassCounts, Damage, Grade } from "./types";

export function countClasses(damages: Damage[]): ClassCounts {
  const c: ClassCounts = { class1: 0, class2: 0, class3: 0, class4: 0 };
  damages.forEach((d) => {
    const k = `class${d.classId}` as keyof ClassCounts;
    c[k] += 1;
  });
  return c;
}

export function computeGrade(c: ClassCounts): { grade: Grade; reason: string } {
  if (c.class4) return { grade: "D", reason: "심한 깨짐이 발견됐어요" };
  if (c.class2) return { grade: "D", reason: "심한 스크래치가 발견됐어요" };
  if (c.class3 >= 2) return { grade: "D", reason: `경미한 깨짐이 ${c.class3}곳 발견됐어요` };
  if (c.class3 === 1) return { grade: "C", reason: "경미한 깨짐이 1곳 발견됐어요" };
  if (c.class1 >= 4) return { grade: "B", reason: `경미한 스크래치가 ${c.class1}개 발견됐어요` };
  if (c.class1) return { grade: "A", reason: `경미한 스크래치가 ${c.class1}개뿐이에요` };
  return { grade: "A", reason: "눈에 띄는 손상이 없어요" };
}
