from fastapi import Request

from .detector.base import Detector
from .errors import ApiError
from .store import Store


def get_store(request: Request) -> Store:
    return request.app.state.store


def get_detector(request: Request) -> Detector:
    d = request.app.state.detector
    if d is None:
        raise ApiError(503, "MODEL_UNAVAILABLE", "AI 모델이 아직 준비되지 않았어요. 잠시 후 다시 시도해주세요.")
    return d
