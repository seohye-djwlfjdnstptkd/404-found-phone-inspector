"""S03 사진 품질 검사: 밝기 · 선명도(흔들림) · 반사광. numpy/Pillow 만 사용."""
import numpy as np
from PIL import Image

from .config import Settings
from .schemas import QualityItem, QualityResponse


def check_quality(img: Image.Image, s: Settings) -> QualityResponse:
    g = img.copy()
    g.thumbnail((512, 512))
    gray = np.asarray(g.convert("L"), dtype=np.float32)

    brightness = float(gray.mean())
    lap = (-4 * gray[1:-1, 1:-1] + gray[:-2, 1:-1] + gray[2:, 1:-1] + gray[1:-1, :-2] + gray[1:-1, 2:])
    sharp = float(lap.var())
    glare = float((gray >= 250).mean())

    b_ok = s.min_brightness <= brightness <= s.max_brightness
    b_msg = "밝기가 적당해요" if b_ok else ("너무 어두워요" if brightness < s.min_brightness else "너무 밝아요")
    s_ok = sharp >= s.min_sharpness
    g_ok = glare <= s.max_glare_ratio
    return QualityResponse(
        passed=b_ok and s_ok and g_ok,
        brightness=QualityItem(ok=b_ok, value=round(brightness, 2), message=b_msg),
        sharpness=QualityItem(ok=s_ok, value=round(sharp, 2), message="선명해요" if s_ok else "흔들렸거나 초점이 안 맞아요"),
        glare=QualityItem(ok=g_ok, value=round(glare, 4), message="반사광이 없어요" if g_ok else "화면에 반사광이 있어요"),
    )
