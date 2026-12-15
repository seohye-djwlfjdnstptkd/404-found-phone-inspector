from fastapi import APIRouter, Depends

from ..auth import AuthUser, current_user, verify_token
from ..config import Settings, get_settings
from ..deps import get_store
from ..errors import ApiError
from ..schemas import MergeRequest, MergeResponse, UserOut
from ..store import Store

router = APIRouter(prefix="/v1/users", tags=["users"])


def _user_out(user: AuthUser, store: Store) -> UserOut:
    return UserOut(uid=user.uid, email=user.email, isAnonymous=user.is_anonymous,
                   inspectionCount=store.count_inspections(user.uid))


@router.post("/sync", response_model=UserOut,
             summary="users/{uid} 생성·갱신 (앱 실행 시 익명 로그인 직후 / 회원가입 후 토큰 갱신 뒤 호출, 여러 번 호출해도 안전)")
def sync_user(user: AuthUser = Depends(current_user), store: Store = Depends(get_store)):
    store.upsert_user(user.uid, user.email, user.is_anonymous)
    return _user_out(user, store)


@router.get("/me", response_model=UserOut, summary="내 정보 + 저장 건수 (G01 임시 저장 건수 표시 등)")
def me(user: AuthUser = Depends(current_user), store: Store = Depends(get_store)):
    return _user_out(user, store)


@router.post("/merge", response_model=MergeResponse,
             summary="로그인(기존 계정) 시 임시 계정의 기록을 기존 계정으로 이전. Authorization = 기존 계정 토큰")
def merge(body: MergeRequest, user: AuthUser = Depends(current_user), store: Store = Depends(get_store),
          s: Settings = Depends(get_settings)):
    if user.is_anonymous:
        raise ApiError(400, "TARGET_IS_ANONYMOUS", "기록을 받을 계정은 회원 계정이어야 해요.")
    anon = verify_token(body.anonymousIdToken, s)
    if not anon.is_anonymous:
        raise ApiError(400, "SOURCE_NOT_ANONYMOUS", "이전할 계정이 임시 계정이 아니에요.")
    if anon.uid == user.uid:
        raise ApiError(400, "SAME_ACCOUNT", "같은 계정끼리는 이전할 수 없어요.")

    store.upsert_user(user.uid, user.email, False)
    moved = store.move_inspections(anon.uid, user.uid)
    store.delete_user_doc(anon.uid)  # 이 기기의 임시 users 문서 정리
    if s.auth_mode == "firebase":
        from .. import firebase
        firebase.delete_auth_user(anon.uid)
    return MergeResponse(movedCount=moved, user=_user_out(user, store))
