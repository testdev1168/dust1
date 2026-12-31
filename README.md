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
npm run test:data
```

`npm run test:data`는 Node가 TypeScript를 직접 실행해(`scripts/data-check.mjs`) 에어코리아 응답 파싱·시도 평균·지역 병합·캐시 판정과 알림 스케줄 규칙을 확인한다. 브라우저가 필요 없다.

브라우저 검증(`npm run test:mobile`, `npm run screenshots`)은 Chromium이 필요합니다. 두 스크립트는 Chromium의 시스템 라이브러리(`libglib-2.0.so.0` 등)가 없는 환경에서 실행을 즉시 건너뛰고 `[skip]`을 출력합니다. 건너뛴 실행은 검증 통과가 아니며, 실제 브라우저 검증은 PR의 `CI`·`Screenshots` 워크플로에서 수행합니다.

강제로 로컬 실행하려면 `ALLOW_LOCAL_BROWSER=1`을 지정합니다. 이때는 `npx playwright install chromium`이 필요하고, 이 설치를 반복하면 세션 한도만 소모됩니다.

## 화면

- 홈: PM2.5 히어로, 4단계 테마 전환, 시간별 차트, 환기·운동 추천, 재고 연동 구매 카드
- 지도: 8개 지역 히트맵, 지역 검색, 바람 애니메이션, 24시간 예보 슬라이더
- 마스크: localStorage 재고 관리, KF94·KF80 상품, 쿠팡·네이버 최저가 검색 모달
- 마이: 사용자 유형별 추천 기준, 알림 토글과 권한 상태, 관심 지역 추가·전환

## 실데이터 연결

기본 상태는 더미 데이터다. 에어코리아를 연결하려면 `.env.local`에 인증키를 넣고 다시 빌드한다.

```bash
VITE_AIRKOREA_API_KEY=<공공데이터포털_일반인증키>
# CORS가 막히거나 별도 프록시를 쓸 때만 지정한다
VITE_AIRKOREA_ENDPOINT=<프록시_URL>
```

- 인증키가 없으면 `loadAirQuality()`(`src/data/airkorea.ts`)가 더미값을 그대로 쓰고, 키가 있어도 실패하면 `dust-air-cache`(30분 TTL) → 더미 순으로 폴백한다. 호출은 throw하지 않는다.
- 서비스 경로는 `getCtprvnRltmMesureDnsty`이며 8개 시도(서울·인천·강원·대전·광주·대구·부산·제주)를 병렬로 요청해 PM2.5를 시도 평균으로 병합한다. 요청 1회에 8건을 쓰므로 일일 한도를 확인한다.
- 인증키가 발급 키 형태(이미 URL 인코딩된 문자열)이므로 `serviceKey`는 재인코딩하지 않고 그대로 붙인다.
- 홈 지역은 `regionId`가 있는 경우(`삼성동` → `seoul`) 실데이터를 따라간다. 8개 지역 밖인 `판교`나 직접 추가한 지역은 저장된 값을 유지한다.

## 알림

- 마이 탭에서 토글을 켜면 Notification 권한을 요청하고, 권한이 없으면 카드 제목 옆에 `권한 필요`/`알림 차단됨`/`미지원` 칩이 표시된다.
- 앱이 열려 있거나 화면으로 돌아올 때 60초 주기로 규칙을 평가한다. 출근 08:00, 퇴근 18:00은 각 4시간 창 안에서, 재고 부족은 3개 이하일 때 발송한다.
- 발송 기록은 `dust-notification-log`에 남겨 하루 1회만 보낸다. 앱을 닫은 상태의 발송은 웹푸시 서버가 필요하며 아직 없다(`docs/BACKLOG.md` 대기).

## 구조

- `src/data/airQuality.ts`: 더미 데이터, 등급 계산, 사용자별 추천, 예보 생성, API 진입점
- `src/data/airkorea.ts`: 에어코리아 호출·캐시·폴백
- `src/data/airkoreaParse.ts`: 응답 파싱·시도 평균·지역 병합 순수 함수
- `src/lib/notificationSchedule.ts`: 알림 슬롯·중복 방지 순수 규칙
- `src/lib/notifications.ts`: 권한 요청과 서비스 워커 알림 표시
- `src/components/`: 탭별 화면과 공통 UI 컴포넌트
- `src/hooks/usePersistentState.ts`: 재고·설정·관심 지역 영구 저장
- `dust-fixed-check.mjs`: 모바일 문서 스크롤·하단 바 겹침·컨트롤 도달 검증
- `scripts/data-check.mjs`: 실데이터 파싱·알림 규칙 검증(`npm run test:data`)
- `scripts/browser-guard.mjs`: 브라우저 검증 스크립트의 실행 가드. 의존 라이브러리가 없으면 Chromium 실행 전에 종료
- `public/manifest.webmanifest`, `public/sw.js`: PWA 매니페스트와 오프라인 캐시

에어코리아 OpenAPI를 연결할 때는 `src/data/airQuality.ts`의 `fetchAirQuality`를 실제 fetch 함수로 교체하고 응답을 `RegionAirQuality[]` 형태로 변환하면 됩니다. API 키는 소스에 직접 넣지 말고 환경 변수로 주입하세요.

## 문서

- [AGENTS.md](AGENTS.md): 작업 규칙과 새 세션이 읽는 순서
- [docs/BACKLOG.md](docs/BACKLOG.md): 진행 중·대기 작업 보드
- [docs/UI_ALIGNMENT.md](docs/UI_ALIGNMENT.md): 참고 이미지 대조 체크포인트
- [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md): 세션별 분석과 검증 기록
