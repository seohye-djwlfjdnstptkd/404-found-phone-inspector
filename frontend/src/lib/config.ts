// ─────────────────────────────────────────────────────────────
// 앱 설정. 백엔드/Firebase 정보를 받으면 여기만 채우면 돼요.
// ─────────────────────────────────────────────────────────────

// 백엔드 서버 주소 (끝에 / 없이). 비워두면 "임시 데이터(목업) 모드"로 동작해요.
// 예: "https://404found-api.onrender.com"
export const API_BASE_URL: string = "https://d3v318yq73ees6.cloudfront.net"; // 팀 서버(EC2) 앞의 CloudFront HTTPS 주소

// Firebase 웹 API 키 (Firebase 콘솔 → 프로젝트 설정 → 웹 앱의 apiKey).
// 비워두면 백엔드 개발 모드용 토큰("dev:<uid>")을 사용해요.
export const FIREBASE_API_KEY: string = "AIzaSyCsBfS14Ac0ZuV-8IWbX0e7pZNFMKTfK1M"; // found-phone-inspector

export const USE_MOCK = API_BASE_URL === "";
export const USE_FIREBASE = FIREBASE_API_KEY !== "";
