"""Firebase Admin 연동: ID 토큰 검증 + Firestore + Storage.

Firestore  users/{uid}            : uid, email, isAnonymous, createdAt, updatedAt
           inspections/{id}       : uid, grade, reason, damages[], classCounts, photoSaved, savedAt, modelVersion
사진은 app/photos.py (Cloudinary 또는 Firebase Storage) 에 photos/{uid}/{inspectionId} 로 저장
"""
from datetime import datetime, timedelta, timezone
from typing import Optional

import firebase_admin
from firebase_admin import auth, credentials, firestore

from .config import Settings
from .photos import create_photo_store

_app = None


def init_firebase(s: Settings):
    global _app
    if _app is None:
        opts = {"storageBucket": s.firebase_storage_bucket} if s.firebase_storage_bucket else {}
        cred = (credentials.Certificate(s.google_application_credentials)
                if s.google_application_credentials else credentials.ApplicationDefault())
        _app = firebase_admin.initialize_app(cred, opts)
    return _app


def verify_id_token(token: str) -> dict:
    return auth.verify_id_token(token)


def delete_auth_user(uid: str) -> None:
    try:
        auth.delete_user(uid)
    except auth.UserNotFoundError:
        pass


class FirebaseStore:
    def __init__(self, s: Settings):
        init_firebase(s)
        self.db = firestore.client()
        self.photos = create_photo_store(s)  # None 이면 사진 저장 비활성, 나머지 기능은 정상

    @property
    def photos_enabled(self) -> bool:
        return self.photos is not None

    def upsert_user(self, uid, email, is_anonymous):
        ref = self.db.collection("users").document(uid)
        now = datetime.now(timezone.utc)
        data = {"uid": uid, "email": email, "isAnonymous": is_anonymous, "updatedAt": now}
        if not ref.get().exists:
            data["createdAt"] = now
        ref.set(data, merge=True)
        return data

    def delete_user_doc(self, uid):
        self.db.collection("users").document(uid).delete()

    def add_inspection(self, uid, data, photo):
        ref = self.db.collection("inspections").document()
        if photo is not None:
            self.photos.put(uid, ref.id, photo)
        doc = {**data, "uid": uid, "savedAt": firestore.SERVER_TIMESTAMP}
        ref.set(doc)
        saved = ref.get().to_dict()
        return {**saved, "id": ref.id}

    def get_inspection(self, inspection_id):
        snap = self.db.collection("inspections").document(inspection_id).get()
        return {**snap.to_dict(), "id": snap.id} if snap.exists else None

    def list_inspections(self, uid, limit, cursor):
        # 복합 인덱스 필요: inspections (uid ASC, savedAt DESC) → firestore.indexes.json
        q = (self.db.collection("inspections").where("uid", "==", uid)
             .order_by("savedAt", direction=firestore.Query.DESCENDING))
        if cursor:
            last = self.db.collection("inspections").document(cursor).get()
            if last.exists:
                q = q.start_after(last)
        snaps = list(q.limit(limit + 1).stream())
        page = snaps[:limit]
        return [{**s.to_dict(), "id": s.id} for s in page], (page[-1].id if len(snaps) > limit else None)

    def count_inspections(self, uid):
        agg = self.db.collection("inspections").where("uid", "==", uid).count().get()
        return int(agg[0][0].value)

    def move_inspections(self, from_uid, to_uid):
        snaps = list(self.db.collection("inspections").where("uid", "==", from_uid).stream())
        for i in range(0, len(snaps), 400):  # batch 한도 500
            batch = self.db.batch()
            for sn in snaps[i:i + 400]:
                d = sn.to_dict()
                if d.get("photoSaved") and self.photos is not None:
                    self.photos.move(from_uid, to_uid, sn.id)
                batch.update(sn.reference, {"uid": to_uid})
            batch.commit()
        return len(snaps)

    def photo_url(self, inspection):
        if not inspection.get("photoSaved") or self.photos is None:
            return None
        return self.photos.url(inspection["uid"], inspection["id"])
