from fastapi import UploadFile

from ..config import Settings
from ..errors import ApiError
from ..grading import compute_grade
from ..schemas import ClassCounts, InspectionOut
from ..store import Store


async def read_upload(file: UploadFile, s: Settings) -> bytes:
    limit = s.max_upload_mb * 1024 * 1024
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise ApiError(413, "FILE_TOO_LARGE", f"사진은 {s.max_upload_mb}MB 이하만 올릴 수 있어요.")
    if not data:
        raise ApiError(400, "EMPTY_FILE", "빈 파일이에요.")
    return data


def to_inspection_out(doc: dict, store: Store) -> InspectionOut:
    counts = ClassCounts(**doc["classCounts"])
    return InspectionOut(
        id=doc["id"], grade=doc["grade"], reason=doc.get("reason") or compute_grade(counts)[1],
        classCounts=counts, damages=doc["damages"], damageCount=len(doc["damages"]),
        photoSaved=bool(doc.get("photoSaved")), photoUrl=store.photo_url(doc),
        savedAt=doc["savedAt"], modelVersion=doc.get("modelVersion", ""),
    )
