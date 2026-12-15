from fastapi import HTTPException


class ApiError(HTTPException):
    """프론트가 code 로 분기할 수 있도록 {code, message, ...extra} 형태로 응답."""

    def __init__(self, status: int, code: str, message: str, **extra):
        super().__init__(status_code=status, detail={"code": code, "message": message, **extra})
