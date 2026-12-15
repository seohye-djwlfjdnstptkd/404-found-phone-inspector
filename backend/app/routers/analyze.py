from fastapi.concurrency import run_in_threadpool
from fastapi import APIRouter, Depends, File, UploadFile

from ..auth import AuthUser, current_user
from ..config import Settings, get_settings
from ..damage_utils import build_damages
from ..deps import get_detector
from ..grading import compute_grade, count_classes
from ..imaging import load_image
from ..quality import check_quality
from ..schemas import AnalyzeResponse, QualityResponse
from .common import read_upload

router = APIRouter(prefix="/v1", tags=["analyze"])


@router.post("/quality-check", response_model=QualityResponse, summary="S03 사진 품질 검사 (밝기·선명도·반사광)")
async def quality_check(image: UploadFile = File(...), _: AuthUser = Depends(current_user),
                        s: Settings = Depends(get_settings)):
    return check_quality(load_image(await read_upload(image, s)), s)


@router.post("/analyze", response_model=AnalyzeResponse, summary="S05 AI 분석: 손상 탐지 + 등급 (DB에 저장하지 않음)")
async def analyze(image: UploadFile = File(...), _: AuthUser = Depends(current_user),
                  s: Settings = Depends(get_settings), detector=Depends(get_detector)):
    img = load_image(await read_upload(image, s))
    raw = await run_in_threadpool(detector.detect, img)  # 추론은 CPU 작업 → 이벤트 루프 차단 방지
    damages = build_damages(raw)
    counts = count_classes(damages)
    grade, reason = compute_grade(counts)
    return AnalyzeResponse(grade=grade, reason=reason, classCounts=counts, damages=damages,
                           imageWidth=img.width, imageHeight=img.height, modelVersion=detector.version)
