# 404 Found · 스마트폰 외관 검수 앱 — 프론트엔드

AI(YOLOv8-seg)로 스마트폰 외관의 스크래치·깨짐을 찾아 A~D 등급을 매기는 앱의 프론트엔드입니다.
화면은 화면설계서(S01~S12, H01, P01, B01, G01)를 기준으로 구현했습니다.

## 1. 개발 환경

| 구분 | 내용 |
|---|---|
| 프레임워크 | React Native + Expo (SDK 58) |
| 언어 | TypeScript |
| 화면 이동 | Expo Router (파일 하나 = 화면 하나, `src/app` 폴더) |
| 카메라 / 앨범 | expo-camera, expo-image-picker |
| 손상 영역 표시 | react-native-svg |
| 로그인 정보 저장 | @react-native-async-storage/async-storage |
| 아이콘 | @expo/vector-icons (Ionicons) |
| 인증 | Firebase Authentication (REST API로 익명 로그인·이메일 가입·로그인) |
| 백엔드 연동 | FastAPI REST API (`/v1/*`), Firebase ID 토큰을 `Authorization: Bearer` 헤더로 전달 |
| 개발 도구 | Node.js, VS Code, Expo Go(안드로이드 실기기 테스트) |
| 배포 | EAS Hosting (웹 버전), GitHub (코드 공유) |

## 2. 실행 방법

```
npm install
npx expo start          # QR 코드를 Expo Go 앱으로 찍어 실행
```

웹 배포:

```
npx expo export --platform web
eas deploy --prod
```

## 3. 설정 (`src/lib/config.ts`)

| 값 | 설명 |
|---|---|
| `API_BASE_URL` | 백엔드 서버 주소. **비워두면 목업 모드**로 동작 (서버 없이 가짜 분석 결과로 전체 흐름 확인 가능) |
| `FIREBASE_API_KEY` | Firebase 웹 API 키. 비워두면 백엔드 개발 모드 토큰(`dev:<uid>`, `dev:<uid>:anon`) 사용 |

- 목업 모드: 백엔드의 `DETECTOR=mock` 과 같은 방식으로 손상 0~4개를 임의로 만들고, 등급 기준도 백엔드(`grading.py`)와 동일하게 계산합니다. 저장한 기록은 앱을 끄면 사라집니다.
- 백엔드 개발 모드로 연동 테스트: 백엔드를 `STORE=memory AUTH_MODE=dev DETECTOR=mock` 으로 실행하고 `API_BASE_URL` 만 채우면 됩니다.

## 4. 구현한 화면

| 화면 ID | 화면 | 파일 | 주요 기능 |
|---|---|---|---|
| S01 | 촬영 가이드 | `app/index.tsx` | 촬영 주의사항 5개, 촬영 시작, 기록 보기(회원 → S11 / 비회원 → G01) |
| S02 | 사진 촬영 | `app/camera.tsx` | 카메라 미리보기 + 점선 가이드 틀 + 촬영 팁 칩, 셔터, 앨범 선택, 품질 미달 시 "다시 찍어주세요" 배너 |
| H01 | 촬영 도움말 팝업 | `app/help.tsx` | 바텀시트, Q&A 6개 |
| S03 | 사진 품질 검사 | `app/quality.tsx` | `POST /v1/quality-check` → 밝기·선명도·반사광 결과, 통과 시 자동으로 분석, 미달 시 S02로 |
| S05 | AI 분석 중 | `app/analyzing.tsx` | `POST /v1/analyze`, 단계 표시(업로드·손상 탐지·등급 계산) |
| S06 | 검수 결과 | `app/result.tsx` | 등급 배지+이유, 사진 위 손상 영역(실선=스크래치, 점선=깨짐)·번호, Class별 개수 4칸, 손상 목록 |
| P01 | 저장 확인 팝업 | `app/save-confirm.tsx` | 저장 / 저장 안 함(같은 폰 다시 촬영) |
| S07 | 저장 옵션 | `app/save-options.tsx` | 사진 함께 저장 토글, `POST /v1/inspections` |
| B01 | 가입 안내 배너 | `app/join-banner.tsx` | 비회원 첫 저장 시 1회만 표시 |
| S08 | 회원가입 | `app/signup.tsx` | 이메일·비밀번호, 임시 계정에 연결해 기록 유지 |
| S09 | 로그인 | `app/login.tsx` | 기존 계정 로그인 후 `POST /v1/users/merge` 로 임시 기록 이전 |
| S10 | 저장 완료 | `app/saved.tsx` | 상태별 문구(회원 저장·가입 후 연결·임시 저장), 저장 요약 카드 |
| S11 | 검수 기록 목록 | `app/records.tsx` | `GET /v1/inspections`, 총 건수, 기록 카드, 더 불러오기 |
| S12 | 검수 기록 상세 | `app/record/[id].tsx` | `GET /v1/inspections/{id}`, 저장된 사진 위 손상 표시 |
| G01 | 기록 잠김 안내 | `app/locked.tsx` | 비회원 안내, 임시 저장 건수(`GET /v1/users/me`) |

## 5. 폴더 구조

```
src/
├─ app/            화면 (Expo Router)
├─ components/     공통 부품: 버튼(ui), 결과 표시(result-parts), 로그인 폼(auth-form)
└─ lib/
   ├─ config.ts    서버 주소 / Firebase 키 설정
   ├─ api.ts       백엔드 API 호출 (목업 모드 자동 전환)
   ├─ mock.ts      목업 데이터
   ├─ auth.ts      익명 로그인, 회원가입(계정 연결), 로그인, 토큰 갱신
   ├─ session.ts   촬영~저장 흐름에서 화면끼리 주고받는 데이터
   ├─ grading.ts   등급 계산 (백엔드와 동일 기준)
   └─ theme.ts     색상 (포인트 색 #8BCCD2, 등급 색)
```

## 6. 사용자 흐름

1. 앱 실행 → 임시(익명) 계정 자동 생성 → `POST /v1/users/sync`
2. 촬영 가이드 → 촬영/앨범 → 품질 검사 → (통과) AI 분석 → 결과
3. 완료 → 저장 확인 → 저장 옵션 → 저장
   - 회원: 저장 완료
   - 비회원 첫 저장: 가입 안내 → 회원가입 / 로그인 / 나중에(임시 저장)
4. 기록 보기 → 회원은 목록·상세, 비회원은 기록 잠김 안내

## 7. 남은 작업 / 참고

- 가이드 일러스트 이미지 적용 (팀 제작 후)
- 실제 서버 주소·Firebase 키 입력 후 실기기 연동 테스트
- 웹 브라우저에서는 카메라 사용 시 브라우저 권한 허용이 필요하며, 앨범 선택은 파일 선택 창으로 동작
