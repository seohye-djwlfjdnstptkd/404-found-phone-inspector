import json
from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    cors_origins: str = "*"
    max_upload_mb: int = 10

    detector: str = "yolo"
    model_path: str = "models/best.pt"
    model_conf: float = 0.15   # 0.25 → 0.15: 가는 스크래치는 점수가 낮게 나와 0.25 에서 버려짐
    model_tile: bool = True    # 전체 + 2x2 겹침 조각으로 추론해 합침 (가는 스크래치 탐지용, 추론 시간 약 5배)
    model_tile_frac: float = 0.6  # 조각 한 변 = 이미지 한 변의 60%
    model_imgsz: int = 1024    # 640 → 1024: 모델을 1024 로 학습했음 (640 이면 가는 스크래치가 뭉개짐)
    # 모델 클래스 index -> 앱 Class(1~4) 직접 지정, 또는 "scratch"/"crack" (서버가 크기를 재서 경미/심한 판정)
    class_id_map: dict[int, int | str] = {0: 1, 1: 2, 2: 3, 3: 4}

    # 경미/심한 기준 (팀 기준). 픽셀은 "긴 변이 measure_long_side 가 되도록 줄인 이미지" 기준 (0 이면 원본 픽셀)
    measure_long_side: int = 640
    scratch_severe_thickness_px: float = 7.0   # 두께 1~6px 경미 / 7px 이상 심함
    crack_severe_area_px: float = 300.0        # 면적 300px 이하 경미 / 초과 심함

    store: str = "firebase"
    auth_mode: str = "firebase"
    firebase_storage_bucket: str = ""
    google_application_credentials: str = ""   # 서비스 계정 키(json) 경로
    signed_url_ttl_minutes: int = 60

    # 사진 저장소: auto(Cloudinary 설정 있으면 cloudinary → 버킷 있으면 firebase → 없으면 사진 저장 안 함) | cloudinary | firebase | none
    photo_storage: str = "auto"
    cloudinary_cloud_name: str = ""
    cloudinary_api_key: str = ""
    cloudinary_api_secret: str = ""

    # 사진 품질 검사 기준 (S03)
    min_brightness: float = 25.0     # 꺼진 화면이라 어두운 게 정상 → 너무 낮은 값만 "어두움"으로 판단
    max_brightness: float = 200.0
    min_sharpness: float = 40.0      # Laplacian 분산
    max_glare_ratio: float = 0.02    # 거의 흰색(>=250) 픽셀 비율

    @field_validator("class_id_map", mode="before")
    @classmethod
    def _parse_map(cls, v):
        if isinstance(v, str):
            v = json.loads(v)
        return {int(k): (int(val) if str(val).isdigit() else str(val)) for k, val in v.items()}

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
