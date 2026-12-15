"""저장소 추상화. Firestore/Storage 구현(FirebaseStore)과 로컬·테스트용 MemoryStore."""
import uuid
from datetime import datetime, timezone
from typing import Optional, Protocol


class Store(Protocol):
    photos_enabled: bool
    def upsert_user(self, uid: str, email: Optional[str], is_anonymous: bool) -> dict: ...
    def delete_user_doc(self, uid: str) -> None: ...
    def add_inspection(self, uid: str, data: dict, photo: Optional[bytes]) -> dict: ...
    def get_inspection(self, inspection_id: str) -> Optional[dict]: ...
    def list_inspections(self, uid: str, limit: int, cursor: Optional[str]) -> tuple[list[dict], Optional[str]]: ...
    def count_inspections(self, uid: str) -> int: ...
    def move_inspections(self, from_uid: str, to_uid: str) -> int: ...
    def photo_url(self, inspection: dict) -> Optional[str]: ...


class MemoryStore:
    photos_enabled = True

    def __init__(self):
        self.users: dict[str, dict] = {}
        self.inspections: dict[str, dict] = {}
        self.photos: dict[str, bytes] = {}

    def upsert_user(self, uid, email, is_anonymous):
        u = self.users.get(uid, {"uid": uid, "createdAt": datetime.now(timezone.utc)})
        u.update(email=email, isAnonymous=is_anonymous)
        self.users[uid] = u
        return u

    def delete_user_doc(self, uid):
        self.users.pop(uid, None)

    def add_inspection(self, uid, data, photo):
        iid = uuid.uuid4().hex
        doc = {**data, "id": iid, "uid": uid, "savedAt": datetime.now(timezone.utc)}
        if photo is not None:
            self.photos[iid] = photo
        self.inspections[iid] = doc
        return doc

    def get_inspection(self, inspection_id):
        return self.inspections.get(inspection_id)

    def list_inspections(self, uid, limit, cursor):
        items = sorted((d for d in self.inspections.values() if d["uid"] == uid),
                       key=lambda d: d["savedAt"], reverse=True)
        if cursor:
            idx = next((i for i, d in enumerate(items) if d["id"] == cursor), -1)
            items = items[idx + 1:]
        page = items[:limit]
        return page, (page[-1]["id"] if len(items) > limit else None)

    def count_inspections(self, uid):
        return sum(1 for d in self.inspections.values() if d["uid"] == uid)

    def move_inspections(self, from_uid, to_uid):
        n = 0
        for d in self.inspections.values():
            if d["uid"] == from_uid:
                d["uid"] = to_uid
                n += 1
        return n

    def photo_url(self, inspection):
        return f"memory://photos/{inspection['id']}.jpg" if inspection.get("photoSaved") else None
