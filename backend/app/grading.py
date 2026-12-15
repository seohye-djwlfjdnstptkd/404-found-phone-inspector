"""등급 기준 (화면설계서 S06).

D : 심한 깨짐(Class4) 또는 심한 스크래치(Class2)가 있음
C : 경미 깨짐(Class3)이 1개뿐
B : 깨짐 없음, 경미 스크래치(Class1) 4개 이상
A : 위에 해당하지 않음 (깨짐 없음, 경미 스크래치 3개 이하)

설계서에 없는 경우(가정): 경미 깨짐 2개 이상 → D.
"""
from .schemas import ClassCounts, Damage

CLASS_INFO = {
    1: ("경미 스크래치", "scratch", "minor"),
    2: ("심한 스크래치", "scratch", "severe"),
    3: ("경미 깨짐", "crack", "minor"),
    4: ("심한 깨짐", "crack", "severe"),
}
MINOR_SCRATCH_B_THRESHOLD = 4


def count_classes(damages: list[Damage]) -> ClassCounts:
    c = ClassCounts()
    for d in damages:
        setattr(c, f"class{d.classId}", getattr(c, f"class{d.classId}") + 1)
    return c


def compute_grade(c: ClassCounts) -> tuple[str, str]:
    if c.class4:
        return "D", "심한 깨짐이 발견됐어요"
    if c.class2:
        return "D", "심한 스크래치가 발견됐어요"
    if c.class3 >= 2:
        return "D", f"경미한 깨짐이 {c.class3}곳 발견됐어요"
    if c.class3 == 1:
        return "C", "경미한 깨짐이 1곳 발견됐어요"
    if c.class1 >= MINOR_SCRATCH_B_THRESHOLD:
        return "B", f"경미한 스크래치가 {c.class1}개 발견됐어요"
    if c.class1:
        return "A", f"경미한 스크래치가 {c.class1}개뿐이에요"
    return "A", "눈에 띄는 손상이 없어요"
