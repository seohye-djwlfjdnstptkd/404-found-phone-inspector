from typing import Protocol

from PIL import Image


class Detector(Protocol):
    version: str

    def detect(self, image: Image.Image) -> list[dict]:
        """raw dict 리스트 반환: class_id(1~4), confidence, bbox(x,y,w,h 정규화), polygon, area_ratio"""
        ...
