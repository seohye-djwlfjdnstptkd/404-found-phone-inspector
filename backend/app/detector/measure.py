"""손상 크기 측정 + 경미/심한 판정 (팀 기준).

스크래치 : 두께 1~6px 경미(Class1) / 7px 이상 심함(Class2)
깨짐     : 면적 300px 이하 경미(Class3) / 초과 심함(Class4)

픽셀 값은 이미지를 '긴 변 = measure_long_side' 로 맞춘 기준 해상도에서 잰다
(사진 해상도가 달라도 같은 기준으로 판정하기 위함).
"""
import numpy as np

from ..config import Settings


def polygon_area(pts: np.ndarray) -> float:
    x, y = pts[:, 0], pts[:, 1]
    return float(abs(np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))) / 2)


def polygon_thickness(pts: np.ndarray, area: float) -> float:
    """두께 ≈ 면적 / 길이. 길이 = 주축(PCA) 방향으로의 폭이라 대각선 스크래치도 정확."""
    c = pts - pts.mean(axis=0)
    _, vecs = np.linalg.eigh(np.cov(c.T))
    proj = c @ vecs[:, -1]
    length = float(proj.max() - proj.min())
    return area / length if length > 0 else 0.0


def reference_scale(img_w: int, img_h: int, long_side: int) -> float:
    return long_side / max(img_w, img_h) if long_side > 0 else 1.0


def classify(kind: str, thickness_px: float, area_px: float, s: Settings) -> int:
    if kind == "scratch":
        return 2 if thickness_px >= s.scratch_severe_thickness_px else 1
    return 4 if area_px > s.crack_severe_area_px else 3


def make_raw(target, conf: float, bbox: tuple, poly_norm: list, img_w: int, img_h: int, s: Settings) -> dict:
    """target: 앱 Class(int, 직접 지정) 또는 'scratch'/'crack'(측정해서 판정).
    poly_norm: 0~1 정규화된 전체 폴리곤(간소화 전). 측정은 반드시 간소화 전 폴리곤으로."""
    sc = reference_scale(img_w, img_h, s.measure_long_side)
    W, H = img_w * sc, img_h * sc
    pts = np.array(poly_norm, dtype=float).reshape(-1, 2) if poly_norm else np.zeros((0, 2))
    if len(pts) >= 3:
        area_ratio = polygon_area(pts)
        px = pts * [W, H]
        area_px = polygon_area(px)
        thickness = polygon_thickness(px, area_px)
    else:  # 세그멘테이션 마스크가 없으면 bbox 로 대체 (정확도 낮음)
        x, y, w, h = bbox
        area_ratio = w * h
        area_px = w * W * h * H
        thickness = min(w * W, h * H)

    raw = {"confidence": conf, "bbox": bbox, "area_ratio": area_ratio,
           "thickness_px": thickness, "area_px": area_px}
    if isinstance(target, int):
        raw["class_id"] = target
    else:
        raw["class_id"] = classify(target, thickness, area_px, s)
    return raw
