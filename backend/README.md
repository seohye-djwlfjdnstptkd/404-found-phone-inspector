# 404 Found 백엔드 (FastAPI + Firebase + YOLOv8-seg)

스마트폰 외관 검수 앱의 백엔드. 프론트(React Native/Expo)와는 **REST + Firebase ID 토큰**으로만 연결됩니다.

## 실행
```bash
pip install -r requirements-dev.txt
cp .env.example .env

# A) 모델/Firebase 없이 바로 확인 (프론트 연동 리허설용)
STORE=memory AUTH_MODE=dev DETECTOR=mock uvicorn app.main:create_app --factory --reload
#   토큰: "Bearer dev:<uid>" (회원) / "Bearer dev:<uid>:anon" (임시 계정)

# B) 실서비스: models/best.pt 배치 + serviceAccountKey.json + .env 의 FIREBASE_STORAGE_BUCKET 설정
uvicorn app.main:create_app --factory --host 0.0.0.0 --port 8000

pytest            # 테스트
```
Swagger: `/docs`

## 인증
모든 `/v1/*` 는 `Authorization: Bearer <Firebase ID 토큰>` 필요 (익명 로그인 토큰 포함).
로그인/회원가입/익명 로그인 자체는 **프론트의 Firebase SDK**가 수행하고, 백엔드는 토큰 검증과 DB 처리를 담당합니다.

## API (화면 ID는 화면설계서 기준)
| 메서드 | 경로 | 화면 | 설명 |
|---|---|---|---|
| POST | `/v1/users/sync` | 앱 실행 / 가입 후 | `users/{uid}` 생성·갱신. 익명 로그인 직후, 가입(linkWithCredential) 후 `getIdToken(true)` 뒤 호출 |
| GET | `/v1/users/me` | G01 | 내 정보 + `inspectionCount` |
| POST | `/v1/users/merge` | S09 | 기존 계정 로그인 후 호출. 헤더=기존 계정 토큰, body=`{"anonymousIdToken": "<임시 계정 토큰>"}` → 임시 기록(+사진)을 기존 계정으로 이전, 임시 users 문서·Auth 계정 삭제 |
| POST | `/v1/quality-check` | S03 | multipart `image` → 밝기/선명도/반사광 `passed` |
| POST | `/v1/analyze` | S05 | multipart `image` → 등급·사유·Class별 개수·손상 목록. **DB 저장 안 함** |
| POST | `/v1/inspections` | P01·S07 | multipart `payload`(JSON `{damages, savePhoto, modelVersion}`) + 선택 `photo`. 사진은 `savePhoto=true`일 때만 저장. 임시 계정도 가능 |
| GET | `/v1/inspections?limit&cursor` | S11 | 최신순 목록, 회원 전용 |
| GET | `/v1/inspections/{id}` | S12 | 상세, 회원 전용 |

- 비회원이 기록 조회 시 `403 {"error":{"code":"ANONYMOUS_LOCKED","pendingCount":N}}` → G01 화면에 사용.
- 오류 형식: `{"error": {"code", "message", ...}}` (`UNAUTHENTICATED`, `INVALID_TOKEN`, `INVALID_IMAGE`, `FILE_TOO_LARGE`, `MODEL_UNAVAILABLE`, `PHOTO_REQUIRED`, `INVALID_PAYLOAD`, `NOT_FOUND` …)
- 손상 좌표(`bbox`, `polygon`)는 0~1 정규화 → 화면 크기와 무관하게 사진 위 오버레이 가능. `id`가 사진 위 번호.
- 저장 시 등급/개수는 서버가 `damages`로 재계산(클라이언트 값 불신).

### 프론트 연동 흐름 (참고)
1. 앱 실행 → Firebase 익명 로그인 → `POST /users/sync`
2. 촬영 → `POST /quality-check` → 통과 시 `POST /analyze` → 결과 표시
3. [저장] → `POST /inspections` (사진 저장 토글값 = `savePhoto`)
4. 회원가입: `linkWithCredential` → `getIdToken(true)` → `POST /users/sync`
5. 로그인(기존 계정): 로그인 **전에** 임시 토큰 보관 → 로그인 → `POST /users/merge`

## 등급 기준 (`app/grading.py`)
D: Class4 또는 Class2 존재 / C: Class3 1개 / B: 깨짐 없음 + Class1 ≥ 4 / A: 그 외.
설계서에 없어서 **가정한 부분**: 경미 깨짐(Class3) 2개 이상 → D, 경미 스크래치 1~3개 → A.

## Firebase 설정
- Authentication: 익명 + 이메일/비밀번호 활성화
- Firestore: `firestore.indexes.json` 배포 (`inspections: uid ASC, savedAt DESC` 복합 인덱스 필수), `firestore.rules`/`storage.rules`는 전체 차단(백엔드 Admin SDK만 접근)
- 사진 저장은 **Cloudinary(무료, 카드 불필요, 추천)** 또는 Firebase Storage(Blaze 필요) 중 선택. 둘 다 안 쓰면 사진 저장 기능만 꺼지고(`photoSaved:false`) 나머지는 정상 동작
  - Cloudinary: `.env`에 `CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET` 입력 (비공개 업로드 + 서명 URL)
  - 저장 경로: `photos/{uid}/{inspectionId}`

## 모델 연결
- `models/best.pt` 에 최종 모델(김은진+김채원) 가중치를 넣으세요.
- 모델의 클래스 index → 앱 Class(1~4) 매핑은 `.env`의 `CLASS_ID_MAP`. 매핑 없는 클래스(phone 등)는 무시됩니다.
- 가중치가 없으면 서버는 뜨지만 `/analyze`가 503, `/health`의 `modelLoaded=false`.
- 품질검사 임계값(`MIN_SHARPNESS` 등)은 실제 촬영 사진으로 튜닝 필요.
