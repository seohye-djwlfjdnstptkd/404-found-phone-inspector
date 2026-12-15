import hashlib

from PIL import Image


class MockDetector:
    """모델 없이 프론트 연동을 확인하기 위한 가짜 탐지기. 이미지 내용에 따라 결정적인 결과를 낸다."""
    version = "mock-0"

    def detect(self, image: Image.Image) -> list[dict]:
        h = hashlib.md5(image.tobytes()[:4096]).digest()
        n = h[0] % 6
        out = []
        for i in range(n):
            cid = [1, 1, 1, 2, 3, 4][h[i + 1] % 6]
            x, y = 0.1 + (h[i + 7] % 70) / 100, 0.1 + (h[i + 13] % 70) / 100
            w, hh = 0.05 + (h[i + 3] % 10) / 100, 0.04 + (h[i + 5] % 10) / 100
            out.append({
                "class_id": cid, "confidence": 0.5 + (h[i + 9] % 50) / 100,
                "bbox": (x, y, w, hh),
                "polygon": [(x, y), (x + w, y), (x + w, y + hh), (x, y + hh)],
                "area_ratio": w * hh,
            })
        return out
