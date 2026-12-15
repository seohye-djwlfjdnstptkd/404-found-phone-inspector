#!/usr/bin/env bash
cd "$(dirname "$0")"
[ -d .venv ] || python3 -m venv .venv
source .venv/bin/activate
pip install -q fastapi "uvicorn[standard]" python-multipart pydantic-settings pillow numpy firebase-admin
export STORE=memory AUTH_MODE=dev DETECTOR=mock
echo "서버 시작: http://localhost:8000/docs  (로그인 토큰: dev:test1)"
uvicorn app.main:create_app --factory --reload
