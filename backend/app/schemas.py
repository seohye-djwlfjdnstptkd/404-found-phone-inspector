from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field

Grade = Literal["A", "B", "C", "D"]
ClassId = Literal[1, 2, 3, 4]


class Point(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)


class BBox(BaseModel):
    x: float = Field(ge=0, le=1)
    y: float = Field(ge=0, le=1)
    w: float = Field(ge=0, le=1)
    h: float = Field(ge=0, le=1)


class Damage(BaseModel):
    """좌표는 모두 이미지 너비/높이 기준 0~1 정규화 값 (화면 크기가 달라도 오버레이 가능)."""
    id: int = Field(ge=1, description="사진 위에 표시할 번호")
    classId: ClassId
    label: str = Field(description="예: 경미 스크래치")
    kind: Literal["scratch", "crack"]
    severity: Literal["minor", "severe"]
    confidence: float = Field(ge=0, le=1)
    bbox: BBox
    polygon: list[Point] = Field(default_factory=list)
    areaRatio: float = Field(ge=0, le=1, description="손상 면적 / 전체 이미지 면적")
    location: str = Field(description="예: 상단 좌측")
    sizeLabel: str = Field(description="예: 두께 약 5px / 면적 약 420px²")
    thicknessPx: Optional[float] = Field(default=None, description="스크래치 두께(px, 기준 해상도)")
    areaPx: Optional[float] = Field(default=None, description="손상 면적(px², 기준 해상도)")


class ClassCounts(BaseModel):
    class1: int = 0
    class2: int = 0
    class3: int = 0
    class4: int = 0


class AnalyzeResponse(BaseModel):
    grade: Grade
    reason: str
    classCounts: ClassCounts
    damages: list[Damage]
    imageWidth: int
    imageHeight: int
    modelVersion: str


class QualityItem(BaseModel):
    ok: bool
    value: float
    message: str


class QualityResponse(BaseModel):
    passed: bool
    brightness: QualityItem
    sharpness: QualityItem
    glare: QualityItem


class SavePayload(BaseModel):
    """analyze 응답의 damages 를 그대로 보냄. grade/classCounts 는 서버가 다시 계산."""
    damages: list[Damage]
    savePhoto: bool = False
    modelVersion: str = ""


class InspectionOut(BaseModel):
    id: str
    grade: Grade
    reason: str
    classCounts: ClassCounts
    damages: list[Damage]
    damageCount: int
    photoSaved: bool
    photoUrl: Optional[str] = None
    savedAt: datetime
    modelVersion: str = ""


class InspectionListOut(BaseModel):
    items: list[InspectionOut]
    nextCursor: Optional[str] = None
    total: int


class UserOut(BaseModel):
    uid: str
    email: Optional[str] = None
    isAnonymous: bool
    inspectionCount: int


class MergeRequest(BaseModel):
    anonymousIdToken: str


class MergeResponse(BaseModel):
    movedCount: int
    user: UserOut
