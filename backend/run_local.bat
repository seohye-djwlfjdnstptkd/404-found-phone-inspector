@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .venv (
  python -m venv .venv || (echo Python이 설치되어 있지 않아요. https://www.python.org 에서 설치하세요 & pause & exit /b 1)
)
call .venv\Scripts\activate
pip install -q fastapi "uvicorn[standard]" python-multipart pydantic-settings pillow numpy firebase-admin
set STORE=memory
set AUTH_MODE=dev
set DETECTOR=mock
echo.
echo 서버 시작: http://localhost:8000/docs  (로그인 토큰: dev:test1)
start "" http://localhost:8000/docs
uvicorn app.main:create_app --factory --reload
pause
