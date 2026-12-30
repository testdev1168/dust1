# Dust

참고 이미지 기반의 모바일 퍼스트 미세먼지 알림·마스크 추천 PWA입니다. React, Vite, TypeScript, Tailwind CSS, Framer Motion, Lucide React로 구성했습니다.

## 실행

```bash
npm install
npm run dev
```

## 검증

```bash
npm run typecheck
npm run build
npx playwright install chromium
npm run test:mobile
```

## 화면

- 홈: PM2.5 히어로, 4단계 테마 전환, 시간별 차트, 환기·운동 추천, 재고 연동 구매 카드
- 지도: 경위도 기반 SVG 행정경계, 입체 히트맵·등고선, 등급 범례, 마커 연결선, 지역 검색, 바람 애니메이션, 24시간 예보 슬라이더
- 마스크: localStorage 재고 관리, KF94·KF80 상품, 쿠팡·네이버 최저가 검색 모달
- 마이: 사용자 유형별 추천 기준, 알림 토글, 관심 지역 추가·전환

## 구조

- `src/data/airQuality.ts`: 더미 데이터, 등급 계산, 사용자별 추천, 예보 생성, API 진입점
- `src/components/`: 탭별 화면과 공통 UI 컴포넌트
- `src/hooks/usePersistentState.ts`: 재고·설정·관심 지역 영구 저장
- `dust-fixed-check.mjs`: 모바일 레이아웃·지도 마커/팝업·검색·바람·예보 인터랙션 검증
- `public/manifest.webmanifest`, `public/sw.js`: PWA 매니페스트와 오프라인 캐시

에어코리아 OpenAPI를 연결할 때는 `src/data/airQuality.ts`의 `fetchAirQuality`를 실제 fetch 함수로 교체하고 응답을 `RegionAirQuality[]` 형태로 변환하면 됩니다. API 키는 소스에 직접 넣지 말고 환경 변수로 주입하세요.

## 개발 로그

- [지도 SVG 개선, 모바일 스크롤 수정 및 이전 세션 분석](DEVELOPMENT_LOG.md)
