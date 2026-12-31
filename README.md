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
npm run test:map
```

`npm run test:map`은 Chromium 없이 동작합니다. Vite SSR 로더로 `src/data`의 실제 모듈을 읽어 8개 지역 마커가 자기 시/도 경계 안에 있는지, 5개 탭 크기에서 제주·서울 마커가 예보 카드·검색 헤더 영역을 침범하지 않는지, 남한 세로 비중과 육지 가로 비중이 참고 이미지 범위에 있는지 검사합니다.

브라우저 검증(`npm run test:mobile`, `npm run screenshots`)은 Chromium이 필요합니다. 두 스크립트는 Chromium의 시스템 라이브러리(`libglib-2.0.so.0` 등)가 없는 환경에서 실행을 즉시 건너뛰고 `[skip]`을 출력합니다. 건너뛴 실행은 검증 통과가 아니며, 실제 브라우저 검증은 PR의 `CI`·`Screenshots` 워크플로에서 수행합니다.

강제로 로컬 실행하려면 `ALLOW_LOCAL_BROWSER=1`을 지정합니다. 이때는 `npx playwright install chromium`이 필요하고, 이 설치를 반복하면 세션 한도만 소모됩니다.

## 화면

- 홈: PM2.5 히어로, 4단계 테마 전환, 시간별 차트, 환기·운동 추천, 재고 연동 구매 카드
- 지도: 8개 지역 히트맵, 지역 검색, 바람 애니메이션, 24시간 예보 슬라이더
- 마스크: localStorage 재고 관리, KF94·KF80 상품, 쿠팡·네이버 최저가 검색 모달
- 마이: 사용자 유형별 추천 기준, 알림 토글, 관심 지역 추가·전환

## 구조

- `src/data/airQuality.ts`: 더미 데이터, 등급 계산, 사용자별 추천, 예보 생성, API 진입점
- `src/components/`: 탭별 화면과 공통 UI 컴포넌트
- `src/hooks/usePersistentState.ts`: 재고·설정·관심 지역 영구 저장
- `dust-fixed-check.mjs`: 모바일 문서 스크롤·하단 바 겹침·컨트롤 도달 검증
- `scripts/browser-guard.mjs`: 브라우저 검증 스크립트의 실행 가드. 의존 라이브러리가 없으면 Chromium 실행 전에 종료
- `public/manifest.webmanifest`, `public/sw.js`: PWA 매니페스트와 오프라인 캐시

에어코리아 OpenAPI를 연결할 때는 `src/data/airQuality.ts`의 `fetchAirQuality`를 실제 fetch 함수로 교체하고 응답을 `RegionAirQuality[]` 형태로 변환하면 됩니다. API 키는 소스에 직접 넣지 말고 환경 변수로 주입하세요.

## 문서

- [AGENTS.md](AGENTS.md): 작업 규칙과 새 세션이 읽는 순서
- [docs/BACKLOG.md](docs/BACKLOG.md): 진행 중·대기 작업 보드
- [docs/UI_ALIGNMENT.md](docs/UI_ALIGNMENT.md): 참고 이미지 대조 체크포인트
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md): 세션별 분석과 검증 기록
