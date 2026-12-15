from dataclasses import dataclass
from typing import Optional

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import Settings, get_settings
from .errors import ApiError


@dataclass
class AuthUser:
    uid: str
    email: Optional[str]
    is_anonymous: bool


def verify_token(token: str, s: Settings) -> AuthUser:
    if s.auth_mode == "dev":
        # 로컬 전용: "dev:<uid>" (회원) / "dev:<uid>:anon" (임시 계정)
        parts = token.split(":")
        if parts[0] != "dev" or len(parts) < 2:
            raise ApiError(401, "INVALID_TOKEN", "유효하지 않은 토큰이에요.")
        anon = len(parts) > 2 and parts[2] == "anon"
        return AuthUser(parts[1], None if anon else f"{parts[1]}@dev.local", anon)
    from . import firebase
    try:
        c = firebase.verify_id_token(token)
    except Exception:  # noqa: BLE001  (만료/위조/형식 오류 모두 401)
        raise ApiError(401, "INVALID_TOKEN", "로그인 정보가 만료됐거나 올바르지 않아요.")
    anon = c.get("firebase", {}).get("sign_in_provider") == "anonymous"
    return AuthUser(c["uid"], c.get("email"), anon)


bearer = HTTPBearer(auto_error=False, description="Firebase ID 토큰 (로컬 테스트: dev:test1)")


def current_user(cred: HTTPAuthorizationCredentials | None = Depends(bearer),
                 s: Settings = Depends(get_settings)) -> AuthUser:
    if cred is None or not cred.credentials:
        raise ApiError(401, "UNAUTHENTICATED", "Authorization: Bearer <Firebase ID 토큰> 헤더가 필요해요.")
    return verify_token(cred.credentials, s)
