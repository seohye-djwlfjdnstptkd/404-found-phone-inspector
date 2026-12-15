from .grading import CLASS_INFO
from .schemas import BBox, Damage, Point

_V = ["상단", "중앙", "하단"]
_H = ["좌측", "중앙", "우측"]


def describe_location(cx: float, cy: float) -> str:
    v = _V[min(int(cy * 3), 2)]
    h = _H[min(int(cx * 3), 2)]
    return "중앙" if (v, h) == ("중앙", "중앙") else f"{v} {h}"


def size_label(area_ratio: float) -> str:
    return f"약 {area_ratio * 100:.1f}%"


def size_label_for(kind: str, area_ratio: float, thickness_px, area_px) -> str:
    if kind == "scratch" and thickness_px is not None:
        return f"두께 약 {thickness_px:.0f}px"
    if kind == "crack" and area_px is not None:
        return f"면적 약 {area_px:.0f}px²"
    return size_label(area_ratio)


def build_damages(raw: list[dict]) -> list[Damage]:
    """raw: {class_id, confidence, bbox:(x,y,w,h), polygon:[(x,y)], area_ratio}.
    심한 손상 → 면적 큰 순으로 정렬해 번호(1..n)를 매긴다."""
    raw = sorted(raw, key=lambda r: (-r["class_id"] if r["class_id"] in (2, 4) else 0, -r["area_ratio"]))
    out = []
    for i, r in enumerate(raw, 1):
        label, kind, sev = CLASS_INFO[r["class_id"]]
        x, y, w, h = [min(max(v, 0.0), 1.0) for v in r["bbox"]]
        out.append(Damage(
            id=i, classId=r["class_id"], label=label, kind=kind, severity=sev,
            confidence=round(float(r["confidence"]), 4),
            bbox=BBox(x=x, y=y, w=w, h=h),
            polygon=[Point(x=min(max(px, 0.0), 1.0), y=min(max(py, 0.0), 1.0)) for px, py in r["polygon"]],
            areaRatio=round(min(max(r["area_ratio"], 0.0), 1.0), 5),
            location=describe_location(x + w / 2, y + h / 2),
            sizeLabel=size_label_for(kind, r["area_ratio"], r.get("thickness_px"), r.get("area_px")),
            thicknessPx=None if r.get("thickness_px") is None else round(r["thickness_px"], 1),
            areaPx=None if r.get("area_px") is None else round(r["area_px"], 1),
        ))
    return out
