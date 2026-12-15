from ..config import Settings
from .base import Detector


def create_detector(s: Settings) -> Detector | None:
    """모델 로드 실패 시 None → /analyze 는 503(MODEL_UNAVAILABLE)."""
    if s.detector == "mock":
        from .mock import MockDetector
        return MockDetector()
    try:
        from .yolo import YoloDetector
        return YoloDetector(s)
    except Exception as e:  # noqa: BLE001
        print(f"[WARN] 모델을 불러오지 못했습니다: {e}")
        return None
