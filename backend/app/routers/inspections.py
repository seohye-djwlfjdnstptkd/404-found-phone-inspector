from typing import Optional

from fastapi.concurrency import run_in_threadpool
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile
from pydantic import ValidationError

from ..auth import AuthUser, current_user
from ..config import Settings, get_settings
from ..deps import get_store
from ..errors import ApiError
from ..grading import compute_grade, count_classes
from ..imaging import load_image, to_jpeg
from ..schemas import InspectionListOut, InspectionOut, SavePayload
from ..store import Store
from .common import read_upload, to_inspection_out

router = APIRouter(prefix="/v1/inspections", tags=["inspections"])


def _require_member(user: AuthUser, store: Store):
    """S11/S12는 회원 전용. 비회원은 G01(기록 잠김 안내)에 쓸 임시 저장 건수를 함께 돌려준다."""
    if user.is_anonymous:
        raise ApiError(403, "ANONYMOUS_LOCKED", "기록 보기는 회원가입 후 이용할 수 있어요.",
                       pendingCount=store.count_inspections(user.uid))


@router.post("", response_model=InspectionOut, status_code=201,
             summary="P01/S07 검수 결과 저장 (임시 계정도 가능, 사진은 savePhoto=true 일 때만 업로드)")
async def save_inspection(payload: str = Form(..., description="SavePayload JSON 문자열"),
                          photo: Optional[UploadFile] = File(None),
                          user: AuthUser = Depends(current_user), store: Store = Depends(get_store),
                          s: Settings = Depends(get_settings)):
    try:
        body = SavePayload.model_validate_json(payload)
    except ValidationError as e:
        raise ApiError(422, "INVALID_PAYLOAD", "저장 데이터 형식이 올바르지 않아요.", errors=e.errors(include_url=False, include_context=False, include_input=False))

    # Storage 미설정이면 사진 없이 기록만 저장 (photoSaved=false 로 응답)
    save_photo = body.savePhoto and store.photos_enabled
    photo_bytes = None
    if save_photo:
        if photo is None:
            raise ApiError(422, "PHOTO_REQUIRED", "사진 저장을 켰다면 photo 파일이 필요해요.")
        photo_bytes = to_jpeg(load_image(await read_upload(photo, s)))

    # 등급/개수는 클라이언트 값을 믿지 않고 damages 로 다시 계산
    counts = count_classes(body.damages)
    grade, reason = compute_grade(counts)
    await run_in_threadpool(store.upsert_user, user.uid, user.email, user.is_anonymous)
    doc = await run_in_threadpool(store.add_inspection, user.uid, {
        "grade": grade, "reason": reason, "classCounts": counts.model_dump(),
        "damages": [d.model_dump() for d in body.damages], "photoSaved": save_photo,
        "modelVersion": body.modelVersion,
    }, photo_bytes)
    return await run_in_threadpool(to_inspection_out, doc, store)


@router.get("", response_model=InspectionListOut, summary="S11 검수 기록 목록 (최신순, 회원 전용)")
def list_inspections(limit: int = Query(20, ge=1, le=50), cursor: Optional[str] = None,
                     user: AuthUser = Depends(current_user), store: Store = Depends(get_store)):
    _require_member(user, store)
    items, nxt = store.list_inspections(user.uid, limit, cursor)
    return InspectionListOut(items=[to_inspection_out(d, store) for d in items], nextCursor=nxt,
                             total=store.count_inspections(user.uid))


@router.get("/{inspection_id}", response_model=InspectionOut, summary="S12 검수 기록 상세 (회원 전용)")
def get_inspection(inspection_id: str, user: AuthUser = Depends(current_user), store: Store = Depends(get_store)):
    _require_member(user, store)
    doc = store.get_inspection(inspection_id)
    if doc is None or doc["uid"] != user.uid:  # 남의 기록은 존재 여부도 숨김
        raise ApiError(404, "NOT_FOUND", "기록을 찾을 수 없어요.")
    return to_inspection_out(doc, store)
