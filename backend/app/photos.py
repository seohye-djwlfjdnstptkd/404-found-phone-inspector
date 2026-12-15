"""사진 저장소 (교체 가능): Cloudinary(무료, 카드 불필요) 또는 Firebase Storage(Blaze 필요).
경로 규칙: photos/{uid}/{inspectionId}
"""
from datetime import timedelta
from typing import Optional, Protocol

from .config import Settings


class PhotoStore(Protocol):
    def put(self, uid: str, inspection_id: str, data: bytes) -> None: ...
    def url(self, uid: str, inspection_id: str) -> Optional[str]: ...
    def move(self, from_uid: str, to_uid: str, inspection_id: str) -> None: ...


def _pid(uid: str, iid: str) -> str:
    return f"photos/{uid}/{iid}"


class CloudinaryPhotos:
    """type=authenticated 로 올려 서명된 URL로만 볼 수 있음 (공개 링크 아님)."""

    def __init__(self, s: Settings):
        import cloudinary
        cloudinary.config(cloud_name=s.cloudinary_cloud_name, api_key=s.cloudinary_api_key,
                          api_secret=s.cloudinary_api_secret, secure=True)

    def put(self, uid, iid, data):
        import cloudinary.uploader
        cloudinary.uploader.upload(data, public_id=_pid(uid, iid), type="authenticated",
                                   resource_type="image", overwrite=True)

    def url(self, uid, iid):
        import cloudinary.utils
        url, _ = cloudinary.utils.cloudinary_url(_pid(uid, iid), type="authenticated", sign_url=True,
                                                 secure=True, format="jpg")
        return url

    def move(self, from_uid, to_uid, iid):
        import cloudinary.uploader
        try:
            cloudinary.uploader.rename(_pid(from_uid, iid), _pid(to_uid, iid), type="authenticated", overwrite=True)
        except Exception as e:  # noqa: BLE001  (사진이 이미 없는 경우 등 → 기록 이전은 계속)
            print(f"[WARN] 사진 이동 실패 {iid}: {e}")


class FirebasePhotos:
    def __init__(self, s: Settings):
        from firebase_admin import storage
        self.bucket = storage.bucket()
        self.ttl = timedelta(minutes=s.signed_url_ttl_minutes)

    def put(self, uid, iid, data):
        self.bucket.blob(_pid(uid, iid) + ".jpg").upload_from_string(data, content_type="image/jpeg")

    def url(self, uid, iid):
        return self.bucket.blob(_pid(uid, iid) + ".jpg").generate_signed_url(version="v4", expiration=self.ttl, method="GET")

    def move(self, from_uid, to_uid, iid):
        src = self.bucket.blob(_pid(from_uid, iid) + ".jpg")
        if src.exists():
            self.bucket.copy_blob(src, self.bucket, _pid(to_uid, iid) + ".jpg")
            src.delete()


def create_photo_store(s: Settings) -> Optional[PhotoStore]:
    mode = s.photo_storage
    if mode == "auto":
        mode = "cloudinary" if s.cloudinary_cloud_name else ("firebase" if s.firebase_storage_bucket else "none")
    if mode == "cloudinary":
        return CloudinaryPhotos(s)
    if mode == "firebase":
        return FirebasePhotos(s)
    return None
