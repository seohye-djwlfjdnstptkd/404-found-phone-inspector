import os

from PIL import Image

from ..config import Settings
from .measure import make_raw

MAX_POLY_POINTS = 48


def _simplify(pts: list, n: int = MAX_POLY_POINTS) -> list:
    if len(pts) <= n:
        return pts
    step = len(pts) / n
    return [pts[int(k * step)] for k in range(n)]  # Firestore 문서 크기 절약 (측정은 간소화 전 폴리곤으로 이미 끝남)


class YoloDetector:
    def __init__(self, s: Settings):
        from ultralytics import YOLO  # 무거우므로 지연 import

        if not os.path.exists(s.model_path):
            raise FileNotFoundError(f"모델 가중치를 찾을 수 없습니다: {s.model_path}")
        self.model = YOLO(s.model_path)
        self.s = s
        self.conf, self.imgsz, self.map = s.model_conf, s.model_imgsz, s.class_id_map
        self.version = os.path.basename(s.model_path)

    def _predict(self, crop: Image.Image, ox: int, oy: int, W: int, H: int):
        """crop 하나를 추론해, 결과를 '전체 이미지 기준 0~1 좌표'로 바꿔 돌려준다."""
        res = self.model.predict(crop, conf=self.conf, imgsz=self.imgsz, verbose=False)[0]
        if res.boxes is None or len(res.boxes) == 0:
            return [], []
        cw, ch = crop.size
        polys = res.masks.xyn if res.masks is not None else [None] * len(res.boxes)
        dmg, phones = [], []
        for i, box in enumerate(res.boxes):
            x1, y1, x2, y2 = box.xyxyn[0].tolist()
            bb = ((ox + x1 * cw) / W, (oy + y1 * ch) / H, (x2 - x1) * cw / W, (y2 - y1) * ch / H)
            target = self.map.get(int(box.cls[0]))
            if target is None:  # phone 등 손상이 아닌 클래스: 손상 위치 필터용으로만 사용
                phones.append((bb, float(box.conf[0])))
                continue
            full = [] if polys[i] is None else [((ox + px * cw) / W, (oy + py * ch) / H) for px, py in polys[i]]
            dmg.append({"target": target, "cls": int(box.cls[0]), "conf": float(box.conf[0]), "bbox": bb, "poly": full})
        return dmg, phones

    @staticmethod
    def _iou(a, b) -> float:
        ax, ay, aw, ah = a
        bx, by, bw, bh = b
        iw = max(0.0, min(ax + aw, bx + bw) - max(ax, bx))
        ih = max(0.0, min(ay + ah, by + bh) - max(ay, by))
        inter = iw * ih
        union = aw * ah + bw * bh - inter
        return inter / union if union > 0 else 0.0

    def detect(self, image: Image.Image) -> list[dict]:
        W, H = image.size
        # 1) 전체 이미지 + (옵션) 2x2 겹침 조각. 가는 스크래치는 전체를 줄여서 보면 안 보여서 조각으로도 본다.
        crops = [(image, 0, 0)]
        if self.s.model_tile:
            tw, th = int(W * self.s.model_tile_frac), int(H * self.s.model_tile_frac)
            for ox in sorted({0, W - tw}):
                for oy in sorted({0, H - th}):
                    crops.append((image.crop((ox, oy, ox + tw, oy + th)), ox, oy))
        dmg, phones = [], []
        for crop, ox, oy in crops:
            d, p = self._predict(crop, ox, oy, W, H)
            dmg += d
            phones += p
        # 2) 중복 제거: 같은 종류끼리 겹침(IoU 0.3 이상)이면 점수 높은 것만
        dmg.sort(key=lambda d: -d["conf"])
        kept = []
        for d in dmg:
            if all(k["cls"] != d["cls"] or self._iou(k["bbox"], d["bbox"]) < 0.3 for k in kept):
                kept.append(d)
        # 3) 폰이 탐지됐으면, 폰 영역(5% 여유) 밖의 탐지는 배경 오탐으로 보고 버린다
        if phones:
            px, py, pw, ph = max(phones, key=lambda t: t[1])[0]
            m = 0.05
            kept = [d for d in kept
                    if px - m * pw <= d["bbox"][0] + d["bbox"][2] / 2 <= px + pw * (1 + m)
                    and py - m * ph <= d["bbox"][1] + d["bbox"][3] / 2 <= py + ph * (1 + m)]
        out = []
        for d in kept:
            raw = make_raw(d["target"], d["conf"], d["bbox"], d["poly"], W, H, self.s)
            raw["polygon"] = _simplify(d["poly"])
            out.append(raw)
        return out
