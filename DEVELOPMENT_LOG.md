# 개발 로그

## 2026-12-31 — PR #14 지도 질감 최종 검증 완료

이전 세션이 남긴 PR #14 헤드 `49162b9`부터 이어받았다. 이번 세션은 앱을 다시 구현하지 않고 실제 스크린샷을 참고 이미지와 비교한 뒤 검증 기록과 문서를 마무리했다. 추가 코드 수정은 필요하지 않았다.

### 시각 검증

- 기준 이미지: `docs/reference/map.jpg`. 결과 이미지: `Screenshots` run `52884606259`의 `map-390x844.png`, `map-320x568.png`.
- 390×844에서 Relief는 어두운 지형 위에 낮게 깔려 과도하게 밝거나 거칠지 않다. 주황·빨강 히트도 주변 어두운 배경으로 부드럽게 페이드되며 캔버스 경계에서 끊기는 선이 보이지 않는다.
- 320×568에서도 열기 번짐의 경계 잘림이 없고, 예보 카드가 지역 마커·팝업을 덮지 않는다. 검색 바·예보 슬라이더·하단 내비게이션도 정상적으로 보인다.
- 따라서 이전 세션에서 지적한 Relief 밝기·거칠기와 짧은 화면 열기 경계 문제는 현재 헤드에서 재현되지 않는다.

### 최종 검증

```text
npm ci              PASS
npm run typecheck   PASS
npm run build       PASS (Vite 6.4.6, 1950 modules)
npm run test:data   PASS
CI verify           PASS — run 52884606271
Screenshots capture PASS — run 52884606259
```

- `verify` 로그에서 실제 Chromium으로 5개 viewport × 4개 탭 = 20개 화면 검증과 지도 팝업·마커 겹침 검사가 통과한 것을 확인했다.
- 로컬 `npm run test:mobile`과 `npm run screenshots`는 Chromium 시스템 라이브러리 부재로 실행하지 않았다. `[skip]` 출력을 검증 통과로 기록하지 않았고 브라우저 검증은 위 CI 결과를 사용했다.
- 에어코리아 실응답 검증과 백그라운드 웹푸시는 이번 PR 범위가 아니므로 `docs/BACKLOG.md`의 대기 항목으로 그대로 남긴다.

## 2026-12-31 — PR #13 최종 검증 완료

이전 세션이 플랫폼 한도로 종료된 뒤 PR #13 브랜치 `vibe/map-refresh-cdacfd`의 헤드 `8e1cb72`부터 이어받았다. 최신 CI와 스크린샷 아티팩트를 확인해 좁은 화면 팝업 겹침 수정이 완료됐음을 확인했다.

### 최종 검증

```text
npm ci              PASS
npm run typecheck   PASS
npm run build       PASS (Vite 6.4.6, 1950 modules)
npm run test:data   PASS
CI verify           PASS — run 52880696817
Screenshots capture PASS — run 52880696852
```

- `verify` 로그에서 5개 viewport × 4개 탭 = 20개 화면 검증 통과를 확인했다. 지도 탭의 팝업·마커 겹침 검사도 320×568을 포함해 모두 통과했다.
- `capture` 아티팩트의 `map-320x568.png`와 `map-390x844.png`를 직접 확인했다. 서울 팝업이 춘천 `42`·인천 `68` 마커와 겹치지 않고, 검색 바·예보 카드·하단 내비게이션에 가리지 않는다. 지형 질감, 히트맵, 바람선과 예보 슬라이더도 정상 렌더된다.
- 로컬 `npm run test:mobile`은 이 샌드박스의 Chromium 시스템 라이브러리 부재로 실행하지 않았다. 브라우저 검증은 실제 Chromium이 실행된 위 CI 결과로 확인했다.

대기 항목인 에어코리아 실응답 검증과 백그라운드 웹푸시는 이번 PR 범위가 아니므로 그대로 남긴다.

## 2026-12-31 — PR #13 좁은 화면 팝업 겹침 수정

### 실패 원인

- PR #13 헤드 `ea1c7a2`의 `verify` run `52880042335`는 `320x568 지도: 지도 팝업이 춘천 42 마커를 가림` 한 건만 실패했다. 나머지 4개 viewport와 스크린샷 capture는 통과했다.
- 서울 팝업은 기본 `translate: -64% -125%`를 사용한다. 320px 화면에서는 팝업 오른쪽과 춘천 마커 버튼의 히트 영역이 겹치지만 390px 이상에서는 겹치지 않으므로, 좁은 화면에만 적용하는 보정이 필요하다.

### 변경 내용

- `src/index.css`: `@media (max-width: 370px)`에서 서울 팝업만 `translate: -80% -125%`로 옮긴다. 390px 이상의 배치와 다른 지역 팝업은 바꾸지 않는다.
- `dust-fixed-check.mjs`: 팝업·마커 겹침 실패 메시지에 두 요소의 `left/top/right/bottom` 좌표를 모두 출력해 다음 실패도 로그만으로 위치를 계산할 수 있게 한다.

### 검증

```text
npm ci              PASS
npm run typecheck   PASS
npm run build       PASS (Vite 6.4.6, 1950 modules)
npm run test:data   PASS
npm run test:mobile NOT RUN — 로컬 Chromium 시스템 라이브러리 부재. PR #13 CI에서 확인 예정
```

## 2026-12-31 — 에어코리아 계층과 알림 발송 경로

### 배경

백로그의 대기 항목 두 건을 처리했다. 공공데이터포털 인증키는 아직 발급 전이므로, 키가 없어도 앱이 그대로 동작하고 키를 넣는 순간 실데이터로 바뀌는 구조가 필요했다. 알림은 토글 값만 저장하고 발송 경로가 없어 실제로 아무것도 뜨지 않았다.

### 실데이터 계층

- `src/data/airkoreaParse.ts`(신규): 응답 파싱·시도 평균·지역 병합·캐시 판정을 브라우저 API 없이 쓸 수 있는 순수 함수로 분리했다. `pm25Value`가 `-`나 빈 문자열인 측정소는 평균에서 제외하고, 500 초과 값도 버린다. `SIDO_BY_REGION`이 `chuncheon`을 `강원`에 매핑하는 등 표시명과 시도명이 다른 지점을 흡수한다.
- `src/data/airkorea.ts`(신규): `getCtprvnRltmMesureDnsty`를 8개 시도에 대해 병렬 호출하고 8초 타임아웃을 건다. 키가 없으면 호출하지 않고, 실패하면 `dust-air-cache`(30분 TTL) → 더미 순으로 폴백하며 절대 throw하지 않는다. 발급 키는 이미 URL 인코딩된 문자열이라 `serviceKey`만 재인코딩하지 않고 붙였다. CORS 차단이나 프록시가 필요하면 `VITE_AIRKOREA_ENDPOINT`로 교체한다.
- `src/data/airQuality.ts`: `fetchAirQuality()`가 `loadAirQuality()`를 호출하도록 바꿔 `source`·`updatedAt`을 함께 돌려준다. `HomeLocation.regionId`를 추가해 `삼성동 → seoul`을 연결했고, `withLiveValues()`가 관심 지역 목록의 수치도 실데이터로 맞춘다. 8개 지역 밖인 판교와 직접 추가한 지역은 저장값을 유지한다.

### 알림

- `src/lib/notificationSchedule.ts`(신규): 출근 08:00·퇴근 18:00을 각 4시간 창으로 판정하고(`isSlotDue`), 재고 3개 이하일 때 재고 알림을 만든다. `dust-notification-log`의 날짜가 다르면 기록을 초기화해 하루 1회만 발송한다.
- `src/lib/notifications.ts`(신규): 권한 요청과 서비스 워커 `showNotification` 표시. 서비스 워커가 없으면 `new Notification`으로 폴백한다.
- `src/App.tsx`: 60초 주기 + `visibilitychange`에서 규칙을 평가한다. 알림 본문은 미리보기 테마가 아니라 실제 지역 값·등급·마스크 기준이다.
- `src/components/MyTab.tsx`: 토글을 켤 때 권한이 `default`면 요청하고, 카드 제목 옆에 `권한 필요`/`알림 차단됨`/`미지원` 칩을 표시한다.
- `public/sw.js`: `notificationclick`에서 기존 창을 포커스하거나 새 창을 연다. `src/index.css`: `.notice-chip` 추가.

### 검증 결과

```text
npm ci              PASS
npm run typecheck   PASS
npm run build       PASS (Vite 6.4.6, 1950 modules)
npm run test:data   PASS (파싱·병합·알림 규칙)
npm run test:mobile [skip] — libglib-2.0.so.0 부재, 검증 통과로 계산하지 않음
```

`scripts/data-check.mjs`는 Node 22.24의 타입 스트리핑으로 `src`의 `.ts` 모듈을 직접 import해 다음을 확인한다. 결측(`-`, 빈 값, 500 초과) 제외, 시도 평균 반올림(`30`,`41` → `36`), 강원→춘천 병합, 병합 실패 시 원본 참조 유지, 캐시 형태 검증(NaN·누락 지역 거부), 슬롯 경계(08:00·11:59 발송, 07:59·12:00 미발송, 18:00 발송), 재고 임계값, 하루 1회 중복 방지, 알림 본문 문자열.

### 검증하지 못한 것

- **실 API 응답**: 인증키가 없어 실제 호출은 한 번도 일어나지 않았다. 파싱 함수는 문서 기준 필드명으로 작성했고 픽스처로만 검증했다. 키 주입 후 실응답·CORS·일일 한도(호출 1회당 8건)를 확인해야 한다. `docs/BACKLOG.md` 대기로 남겼다.
- **브라우저 알림 표시**: 이 샌드박스에서 Chromium이 뜨지 않고, 권한 프롬프트는 사용자 제스처가 필요해 자동화할 수 없다. 규칙과 발송 경로까지만 검증했다.
- **백그라운드 발송**: 앱이 닫힌 상태의 알림은 웹푸시 서버가 필요하다. 현재 구현은 앱 실행·복귀 시점 평가다. 대기 항목으로 분리했다.

## 2026-12-30 — 브라우저 검증 로컬 실행 가드 추가

### 배경

세션 한도 종료 메시지가 반복되는 원인은 브라우저 검증 단계였다. `npx playwright install`이 매번 131MiB를 내려받은 뒤 `libglib-2.0.so.0` 부재로 즉시 죽었고, 그 실패가 세션마다 한도를 소모했다. 문서 규칙만으로는 실행 자체를 막을 수 없어 스크립트 진입부에 가드를 넣었다.

### 변경 내용

- `scripts/browser-guard.mjs`: `browserBlocker()`가 `linux`에서 `libglib-2.0.so.0` 탐색 경로를 확인하고, 없으면 `null`이 아닌 차단 사유를 반환한다. `CI` 환경 변수와 `ALLOW_LOCAL_BROWSER=1`은 가드를 통과한다. `darwin`·`win32`는 번들 Chromium을 쓰므로 차단하지 않는다.
- `dust-fixed-check.mjs`, `scripts/screenshots.mjs`: `@playwright/test`·`vite` 정적 import를 가드 뒤 동적 import로 바꿨다. 차단 시 `[skip]` 세 줄을 출력하고 종료 코드 0으로 끝난다. `node_modules`가 없는 환경에서도 `ERR_MODULE_NOT_FOUND` 대신 skip이 먼저 나온다.
- `README.md`, `AGENTS.md`: 로컬 검증 명령에서 `npx playwright install chromium`을 제거하고, skip은 검증 통과가 아니며 실제 검증은 CI·Screenshots 워크플로라는 점을 명시했다.

### 검증

이 샌드박스는 `node_modules`와 Playwright 브라우저 캐시가 없고 `libglib-2.0.so.0`도 없는 상태다.

```text
node dust-fixed-check.mjs          -> [skip] 3줄 출력, exit 0
node scripts/screenshots.mjs       -> [skip] 3줄 출력, exit 0
ALLOW_LOCAL_BROWSER=1 node ...     -> 실제 실행 경로 진입 (node_modules 부재로 ERR_MODULE_NOT_FOUND)
CI=true node ...                   -> 실제 실행 경로 진입 (동일)
```

즉 가드가 로컬에서 Chromium 실행을 막고, CI 경로는 그대로 유지된다. `npm run typecheck`·`npm run build`는 의존성이 설치되어 있지 않아 이 샌드박스에서 실행하지 못했고, 변경 파일이 `.mjs`와 문서뿐이라 `src` 타입 검사 대상은 아니다. PR의 `CI`(verify)와 `Screenshots`(capture)에서 실제 브라우저 검증 결과를 확인한다.

PR 올린 뒤 `npm ci`로 의존성을 설치하고 다시 실행한 결과는 다음과 같다.

```text
npm run typecheck   PASS
npm run build       PASS (dist/index.html 0.90kB, CSS 33.70kB, JS 307.51kB)
npm run test:mobile [skip] 3줄, exit 0  (node_modules가 있어도 Chromium 미실행)
npm run screenshots [skip] 3줄, exit 0
~/.cache/ms-playwright 없음 — 설치·다운로드 시도조차 없음
```

PR #8의 CI는 `verify` 52s, `capture` 43s 모두 PASS였다. `verify` 로그에 `[skip]` 없이 `20개 뷰포트 화면 검증 통과`가 찍혀 CI에서는 가드가 걸리지 않고 실제 Chromium 검증이 수행됨을 확인했다.


## 2026-12-30 — 세션 실패 원인 규명, UI 정렬 마무리, 재개 문서 체계 도입

### 세션 실패 원인

사용자가 "세션 계속 실패한다"고 보고한 원인은 코드가 아니라 플랫폼 세션 한도였다.

- `main` `258d2ec` 기준 `npm ci`, `npm run typecheck`, `npm run build` 모두 통과했고 CI·Deploy·Screenshots 워크플로도 전부 성공 상태였다.
- 이전 세션 종료 메시지는 `This session reached a platform limit and couldn't continue.`였고, 매번 브라우저 검증 단계에서 끊겼다.
- 이 샌드박스는 Chromium을 실행할 수 없다. `npx playwright install`은 성공하지만 실행하면 `error while loading shared libraries: libglib-2.0.so.0`으로 죽고, 루트 권한이 없어 `--with-deps`도 쓸 수 없다. 세션마다 131MiB 다운로드와 즉시 실패가 반복되며 한도를 소모했다.

대응으로 브라우저 검증은 CI 전용으로 정하고 `AGENTS.md`에 명시했다.

### UI 정렬 완료 (PR #5, 병합 `0760701`)

- 지도: 시도 경계 GeoJSON 경위도 데이터를 등거리 원통 투영해 `src/data/koreaGeo.ts`(12KB 정적 데이터)로 교체했다. 지역 좌표도 `project()` 계산으로 바꿨고, 8개 지역 좌표가 각자의 시도 폴리곤 내부에 들어오는 것을 점-다각형 판정으로 확인했다. 마커는 `점 + 지역명`/`수치` 2단, 선택 지역은 점만 + 2행 팝업, 예보 제목은 `시간별 대기 이동 예측`.
- 마스크: `추천 상품` 우측 표기와 `추천` 칩을 없애고 마스크 이미지를 원형 받침 위에 올렸다.
- 마이: 선택 칩을 액센트 그라데이션 + 흰 글자·흰 점으로, 관심 지역 수치에 등급 색을 적용했다.
- 검증: `npm run typecheck`·`npm run build` PASS, PR의 `verify`·`capture` PASS, 스크린샷 아티팩트(390×844, 320×568)로 4개 탭 실측, 병합 후 `main`의 CI·Deploy PASS와 배포 사이트 HTTP 200 확인.

### 재개 문서 체계

- `AGENTS.md`: 새 세션이 읽는 순서, 작업 전 백로그 등록, 항목 단위 커밋, 검증 규칙, 문서 갱신 절차.
- `docs/BACKLOG.md`: 진행 중·대기·완료 작업 보드. 이번 시점의 대기는 에어코리아 API 연결과 알림 실제 발송 두 건이다.
- `README.md`: 문서 목록과 `test:mobile`의 CI 전용 안내를 추가했다.

## 2026-12-30 — 모바일 문서 스크롤 및 하단 바 겹침 수정

### 증상 재현

수정 전 Chromium 측정에서 320×568 화면의 문서 높이는 홈 881px, 지도 709px, 마스크 810px, 마이 858px였다. 390×844에서도 홈 849px, 마이 859px로 viewport를 넘었다. `#root`, `.app-shell`, `.tab-page`에 고정 `height`가 없고 `min-height`만 있어 콘텐츠만큼 문서가 계속 커지는 것이 원인이었다.

### 수정 내용

- `src/index.css`: `html`·`body`의 문서 스크롤을 잠그고 `#root`·`.app-shell`을 `100vh`/`100dvh` 고정 높이로 변경했다.
- `.tab-frame`이 `--nav-clearance`만큼 하단 내비게이션 공간을 비워 두므로 스크롤 중에도 콘텐츠가 내비게이션 뒤로 지나가지 않는다. 콘텐츠가 남는 경우에만 `.tab-page` 내부에서 세로 스크롤한다.
- `@media (max-height: 700px)`에 히어로·벤토 그리드·지도·상품·설정 카드의 높이별 압축 스타일을 추가했다. safe-area와 데스크톱 700px 이상 프레임도 유지한다.
- `dust-fixed-check.mjs`: 루프백 Vite 서버와 Playwright Chromium으로 문서 스크롤, 가로 넘침, 셸·내비게이션 경계, 탭·내비게이션 분리, 마지막 카드와 컨트롤 도달을 검사한다.
- `npm run test:mobile` 명령과 CI 브라우저 검증 단계를 추가했다.

### 검증 결과

```text
npm run typecheck  PASS
npm run build      PASS (Vite 6.4.6, 1945 modules)
npm run test:mobile PASS (5개 viewport × 4개 탭 = 20개 화면)
```

아래 수치는 각 탭의 `clientHeight/scrollHeight`다. 모든 경우 문서 높이는 viewport 높이와 같고 가로 스크롤도 없다.

| viewport | 홈 | 지도 | 마스크 | 마이 |
| --- | --- | --- | --- | --- |
| 320×568 | 466/466 | 466/466 | 466/582 | 466/636 |
| 360×640 | 538/538 | 538/538 | 538/582 | 538/636 |
| 390×844 | 742/742 | 742/742 | 742/742 | 742/747 |
| 480×800 | 698/752 | 698/766 | 698/708 | 698/747 |
| 800×900 | 750/752 | 750/753 | 750/750 | 750/750 |

콘텐츠가 많은 화면에서는 탭 내부 스크롤이 의도적으로 남는다. 탭 스크롤 영역의 하단은 항상 내비게이션 위에서 끝나며, 320×568에서 마스크 마지막 카드 466.1px·마이 마지막 카드 457.1px가 내비게이션 상단 482px 위에 위치하는 것까지 확인했다.

## 2026-12-30 — 이전 세션 분석 (수정 전 기록)

아래는 수정 전 분석이며 최신 완료 상태는 위 로그를 따른다.

### 기준 상태

- 저장소: `testdev1168/dust1`
- 기준 커밋: `618922d` (`main`, PR #1 병합)
- 분석 범위: `src/` 전체, PWA·CI 설정, 업로드된 이전 세션 스크린샷
- 분석 시작 시 작업 트리는 깨끗했으며, `main`에는 이전 세션의 고정 레이아웃 변경이 없었다.

### 이전 세션 기록

업로드된 스크린샷에는 다음 작업 흐름이 남아 있다.

1. 사용자가 모바일 화면에 맞게 문서 스크롤을 고정해 달라고 요청했다.
2. 이전 세션은 `App.tsx`와 `index.css`를 읽고 `min-height: 100dvh`와 고정 높이 카드 때문에 콘텐츠가 화면보다 길어진다고 진단했다.
3. 문서 스크롤 잠금, 탭별 유연한 높이, 짧은 화면용 압축 레이아웃을 적용했고 빌드도 통과했다는 응답을 남겼다.
4. 이어서 320×568부터 큰 모바일까지 문서 스크롤, 하단 탭 바 겹침, 카드 잘림을 측정하겠다고 했고 `dust-fixed-check.mjs`를 수정했다.
5. 측정 도중 세션이 종료됐다. 화면에 보이는 오류는 `This session reached a platform limit and couldn't continue.`이며, 마지막 메시지가 처리되지 않았을 수 있다는 안내도 함께 표시됐다.

**해석:** 종료 원인은 앱의 빌드·런타임 예외가 아니라 플랫폼 세션 한도다. 다만 스크린샷만으로 파일 저장이나 커밋 여부를 확정할 수 없으므로, 이전 세션의 “적용됐다”는 응답을 완료 증거로 간주하면 안 된다.

### 현재 코드와의 대조

| 이전 세션 기록 | 현재 저장소에서 확인된 상태 | 판정 |
| --- | --- | --- |
| 모바일 고정 레이아웃 적용 | `#root`(`src/index.css:72`), `.app-shell`(`src/index.css:76`), `.tab-page`(`src/index.css:168`)가 모두 `min-height` 기반이다. `.tab-page`는 `min-height: 100dvh`와 하단 `128px` 패딩을 갖고 문서 스크롤 잠금이나 고정 높이 셸은 없다. | 미반영 |
| 짧은 화면용 압축 스타일 적용 | 폭 기준 `@media (min-width: 700px)`(`src/index.css:1613`)와 `@media (max-width: 370px)`(`src/index.css:1643`)는 있지만 높이 기준 압축 미디어 쿼리는 없다. | 미반영 |
| 빌드 통과 | 현재 `main` 기준으로 typecheck와 프로덕션 빌드를 다시 실행해 둘 다 통과했다. 이는 이전 세션의 변경사항이 아니라 현재 커밋에 대한 결과다. | 현재 커밋만 검증됨 |
| 모바일 측정 진행 | `dust-fixed-check.mjs`와 측정 결과물이 저장소에 없다. 현재 클론의 reflog에서도 이전 고정 레이아웃 작업 커밋을 찾지 못했다. | 미완료·재작업 필요 |

### 현재 구현 요약

- **상태 흐름:** `src/App.tsx:29-53`에서 활성 탭, 지역, 테마 미리보기, 구매 모달을 관리한다. 관심 지역·선택 지역·재고·사용자 유형·알림 설정은 `usePersistentState`로 `localStorage`에 저장한다.
- **테마와 추천:** `src/App.tsx:49-50`에서 표준 등급(`getAirLevel`)은 `data-air` 테마에, 사용자별 등급(`getRecommendation`)은 마스크·환기·운동 추천에 사용한다. 두 기준은 별도로 계산된다.
- **홈:** PM2.5 숫자, 4단계 테마 전환, SVG 시간별 차트, 환기·운동 카드, 재고 연동 구매 카드를 렌더링한다.
- **지도:** 8개 더미 지역, 검색, 바람 애니메이션, 0~24시간 예보 슬라이더를 제공한다. 예보값은 `getForecastValue`의 결정적 계산식으로 만든다.
- **마스크:** 재고 증감, KF94·KF80 추천, 쿠팡·네이버 검색 링크 모달을 제공한다.
- **마이:** 사용자 유형, 알림 토글, 관심 지역 추가·전환을 제공한다. 알림은 현재 설정값 저장만 하며 실제 푸시 발송이나 시간 스케줄링은 없다.
- **데이터:** `fetchAirQuality`(`src/data/airQuality.ts:118-120`)는 아직 `DEFAULT_REGIONS`를 그대로 반환한다. 에어코리아 실데이터는 연결되지 않았다.
- **PWA:** 프로덕션에서만 서비스 워커를 등록하며, 매니페스트와 네트워크 우선·캐시 폴백 방식의 오프라인 셸을 갖는다.

### 다음 세션 작업 순서

1. `src/App.tsx`와 `src/index.css`에 모바일 고정 레이아웃을 다시 구현한다. `100dvh` 셸, 문서 스크롤 제어, 탭별 남은 높이 배분, 짧은 화면용 압축 스타일을 현재 코드에 맞춰 적용한다.
2. 콘텐츠를 단순히 `overflow: hidden`으로 가리지 않는다. 작은 화면에서도 모든 카드와 버튼에 도달할 수 있어야 하며, 필요하면 문서가 아닌 탭 내부의 의도된 스크롤을 사용한다.
3. 고정 하단 내비게이션(`src/index.css:698`)과 콘텐츠 겹침, safe-area, 모바일 브라우저 주소창에 따른 `dvh` 변화를 함께 확인한다. 데스크톱의 700px 이상 프레임 스타일은 유지한다.
4. `dust-fixed-check.mjs` 또는 동등한 브라우저 측정 스크립트를 다시 만들고 결과를 이 로그에 즉시 기록한다. 측정 대상은 홈·지도·마스크·마이 각 탭과 320×568, 360×640, 390×844, 큰 모바일 화면이다.
5. 의미 있는 변경 단위마다 커밋해 플랫폼 세션이 다시 종료돼도 작업을 복구할 수 있게 한다.

### 완료 기준

- [ ] 네 개 탭에서 의도하지 않은 문서 세로·가로 스크롤이 없다.
- [ ] 하단 탭 바가 카드를 가리지 않고 카드·버튼이 잘리지 않는다.
- [ ] 320×568을 포함한 대상 화면에서 모든 핵심 콘텐츠와 컨트롤에 도달할 수 있다.
- [ ] 모바일 측정 스크립트와 실제 결과물이 커밋된다.
- [ ] `npm run typecheck`와 `npm run build`가 통과한다.

### 검증 기록

현재 커밋 `618922d` 기준:

```text
npm ci             PASS
npm run typecheck  PASS
npm run build      PASS (Vite 6.4.6, 1945 modules)
모바일 브라우저 실측  NOT RUN
```

이전 세션의 고정 레이아웃과 압축 스타일은 현재 코드에 없으므로, 위 빌드 성공을 해당 변경사항의 검증으로 사용해서는 안 된다.

## 2026-12-31 지도 탭 320×568 잘림 수정

이전 세션은 `320×568`에서 서울 팝업이 검색 바에 가리고 제주 라벨이 예보 카드에 잘린다는 지점까지 찾고 플랫폼 한도로 종료됐다. 이번 세션은 그 지점부터 이어받았다.

- **원인:** `.map-canvas`가 `56vh`(짧은 화면)와 `aspect-ratio`(그 외)로 고정 높이를 쓰고, `.forecast-slider`가 `margin: -8px 2px 0`(짧은 화면 `-4px`)으로 지도 위를 덮었다. 탭 내용 높이가 탭 높이와 1~2px 차이로 맞물려 스크롤이 생기고, 지도 하단의 제주 라벨과 서울 팝업이 각각 예보 카드·검색 바 아래로 밀렸다.
- **수정:** `.map-tab`을 `display: flex; flex-direction: column; overflow: hidden`으로 바꾸고 헤더·예보 카드를 `flex: none`, `.map-canvas`를 `flex: 1 1 auto; min-height: 0`으로 두어 지도가 남은 높이를 전부 받게 했다. `56vh`·`aspect-ratio` 고정 높이를 지우고 짧은 화면에서는 예보 카드 음수 마진을 `0`, 지도 하단 여백을 `6px`로 바꿨다. 마커 좌표는 캔버스 대비 백분율 그대로라 지형과의 정렬은 바뀌지 않는다.
- **검증 스크립트:** `dust-fixed-check.mjs`에 지도 탭 전용 검사를 넣었다. 지도 탭은 `overflow-y: hidden`이면서 `scrollHeight <= clientHeight`여야 하고, 8개 마커와 팝업이 탭 좌우·상단 밖으로 나가지 않으며 예보 카드 상단에 가리지 않아야 한다.

검증 결과(커밋 `d0aa62c`):

```text
npm run typecheck   PASS
npm run build       PASS
npm run test:data   PASS
npm run test:mobile 샌드박스 실행 불가 (Chromium 시스템 라이브러리 없음)
```

브라우저 실측은 PR의 `CI`·`Screenshots` 워크플로에서 확인해야 한다. 실패하면 `dust-fixed-check.mjs`가 출력하는 `320x568 지도: canvas=…, card=…, popup=…, markers=…` 줄이 다음 세션의 시작점이다.

### PR #12 CI 실측 (지도 탭)

`verify` job의 `npm run test:mobile` 출력이다. 지도 탭은 320×568부터 800×900까지 모두 `tab=466/466`처럼 `scrollHeight`가 `clientHeight`와 같아 넘침이 없고, 제주 마커 하단이 예보 카드 상단보다 항상 위에 있다.

```text
320x568 지도: canvas=56.0~377.5, card=383.5, popup=146.6~207.6, markers=서울:253/인천:255/춘천:241/대전:289/광주:327/대구:305/부산:326/제주:379
360x640 지도: canvas=56.0~449.5, card=455.5, popup=186.3~247.3, markers=… 제주:448
390x844 지도: canvas=74.0~640.5, card=632.5, popup=299.6~360.6, markers=… 제주:630
480x800 지도: canvas=74.0~596.5, card=588.5, popup=275.3~336.3, markers=… 제주:588
800x900 지도: canvas=99.0~673.5, card=665.5, popup=329.0~390.0, markers=… 제주:663
20개 뷰포트 화면 검증 통과
```

- `CI`(verify) run `52875480311` PASS, `Screenshots`(capture) run `52875480288` PASS.
- `map-320x568.png`·`map-390x844.png` 아티팩트 확인: 서울 팝업이 검색 바 아래에 온전히 보이고, 제주 `18` 라벨이 예보 카드 위에 남는다.
