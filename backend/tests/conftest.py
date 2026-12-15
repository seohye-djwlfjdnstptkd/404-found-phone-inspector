import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app.config import Settings
from app.main import create_app
from app.store import MemoryStore


class FakeDetector:
    version = "fake-1"

    def __init__(self):
        self.raw = []

    def detect(self, image):
        return self.raw


def raw(cid, area=0.01, x=0.1, y=0.1):
    return {"class_id": cid, "confidence": 0.9, "bbox": (x, y, 0.1, 0.1),
            "polygon": [(x, y), (x + 0.1, y), (x + 0.1, y + 0.1)], "area_ratio": area}


@pytest.fixture
def det():
    return FakeDetector()


@pytest.fixture
def store():
    return MemoryStore()


@pytest.fixture
def client(det, store):
    s = Settings(auth_mode="dev", store="memory", detector="mock")
    with TestClient(create_app(s, store=store, detector=det)) as c:
        yield c


def hdr(uid="u1", anon=False):
    return {"Authorization": f"Bearer dev:{uid}" + (":anon" if anon else "")}


def make_jpeg(size=(400, 300), noisy=True):
    import random
    img = Image.new("RGB", size, (10, 10, 10))
    d = ImageDraw.Draw(img)
    if noisy:
        random.seed(1)
        for _ in range(400):
            x, y = random.randrange(size[0]), random.randrange(size[1])
            d.rectangle([x, y, x + 3, y + 3], fill=(random.randrange(256),) * 3)
    buf = io.BytesIO()
    img.save(buf, "JPEG")
    return buf.getvalue()
