# UI 정렬 체크포인트

목표는 `docs/reference/`의 참고 이미지 4장과 실제 렌더 화면을 일치시키는 것이다. 이 문서는 세션이 끊겨도 다음 세션이 그대로 이어받을 수 있도록 현재 상태와 남은 작업을 기록한다. 2026-12-31 기준 남은 항목은 없으며, 아래 "검증 기록"의 CI·스크린샷 결과로 4개 탭 정렬을 확인했다.

## 참고 이미지 (목표 화면)

| 탭 | 파일 | 기준 상태 |
| --- | --- | --- |
| 홈 | `docs/reference/home.jpg` | 삼성동, PM2.5 85, 매우 나쁨, KF94 필수 |
| 지도 | `docs/reference/map.jpg` | 서울 선택, 85 · KF94 팝업, 예보 슬라이더 지금 |
| 마스크 | `docs/reference/mask.jpg` | 재고 3/10, KF94 대형·KF80 새부리형 |
| 마이 | `docs/reference/my.jpg` | 비염·민감군 선택, 알림 3개 켜짐, 삼성동·판교 |

배경 테마는 모두 `very-bad`(85) 계열이다. 참고 이미지의 상단 상태 표시줄과 기기 프레임은 목업 장식이며 구현 대상이 아니다.

## 이어받는 방법

1. `git fetch origin` 후 이 브랜치(`vibe/ui-match-reference-<suffix>`)를 체크아웃한다.
2. `docs/UI_ALIGNMENT.md`의 "남은 작업"을 확인한다. 현재 `[ ]` 항목은 없으므로, 새 차이가 생기면 항목을 추가하고 처리한 항목은 커밋에서 `[x]`로 바꾼다.
3. 항목 단위로 커밋·푸시한다. 한 항목이 커지면 탭 단위로 쪼갠다.
4. 작업 후 "검증 기록" 절에 명령과 결과를 추가한다.

## 검증 환경 제약

- 이 샌드박스에는 Chromium이 필요로 하는 시스템 라이브러리(`libglib-2.0.so.0` 등)가 없고 루트 권한도 없다. `npx playwright install chromium`은 성공하지만 실행 시 `error while loading shared libraries`로 실패하므로 로컬 스크린샷과 `npm run test:mobile`은 사용할 수 없다.
- 로컬에서 가능한 검증: `npm run typecheck`, `npm run build`.
- 시각 확인: GitHub Actions `Screenshots` 워크플로를 수동 실행(`gh workflow run screenshots.yml --ref <브랜치>`)하고 `gh run download <run-id> -n screenshots`로 결과 PNG를 받아 참고 이미지와 비교한다.

## 남은 작업

### 홈 (`src/components/HomeTab.tsx`, `src/components/AirChart.tsx`, `src/index.css`)

- [x] 활동 카드 라벨을 참고 이미지 문구로 맞춘다. `환기 가능/환기 자제`, `실외운동 가능/실외운동 자제`.
- [x] 활동 카드 상태 점: 현재 구현이 추천 불가일 때 이미 붉은 점(`status-dot negative`)을 쓰므로 변경하지 않았다. 추천 가능 상태는 초록 점을 유지한다.
- [x] 시간별 예보를 5개 시점(`11시`~`15시`)으로 줄였다. 12시 지점에 현재 수치가 표시된다.
- [x] 커머스 카드 CTA 문구를 `최저가 구매`로 맞췄다.
- [x] 재고 경고는 이미 `⚠ 재고 {n}/10` 형태로 렌더되므로 변경하지 않았다.
- [x] 히어로 스케일 바 마커를 액센트 링을 두른 흰 손잡이로 바꿨다.
- [x] 헤더 우측 구성: 참고 이미지에는 알림 버튼만 있다. 테마 전환은 4단계 확인용 테스트 스위치라 유지하기로 했고, 대신 크기와 대비를 낮춰 알림 버튼보다 약하게 보이도록 정리했다.

### 지도 (`src/components/MapTab.tsx`, `src/index.css`)

- [x] 예보 카드 제목을 `시간별 대기 이동 예측`으로 맞췄다.
- [x] 지역 마커를 `점 + 지역명` 위, `수치` 아래 2단 구성으로 바꿨다.
- [x] 선택 팝업을 2단 카드로 바꿨다. 1행 `핀 + 지역명`, 2행 `수치 · 마스크` + 마스크 아이콘.
- [x] 비선택 지역은 2단 라벨을, 선택 지역은 점만 남기고 팝업은 선택 지역에만 표시한다.
- [x] 한반도 지형을 시도 경계 GeoJSON 경위도 데이터의 등거리 원통 투영으로 교체했다(`src/data/koreaGeo.ts`). 더미 지역 좌표도 같은 투영으로 계산해 각 지역이 해당 시도 폴리곤 안에 들어오는 것을 확인했다.
- [x] 남한 지형을 확대하고 SVG 지형·히트맵과 HTML 마커·팝업에 동일한 좌표 변환을 적용했다(PR #13).
- [x] 지형 질감, 국지적 2층 히트맵, 가는 바람선과 앰버 글래스 스타일을 적용하고 예보 눈금을 실제 시간 비율로 배치했다(PR #13).
- [x] 370px 이하에서만 서울 팝업을 좌측으로 옮겨 춘천 마커와의 겹침을 해소했다(PR #13).
- [x] 헤더·예보 카드 뒤까지 지도를 확장하고 다크 비네트로 경계를 부드럽게 마감했다(PR #14).
- [x] Relief의 조명·그레인을 낮추고 2층 히트 필터와 radial gradient를 보정해 밝기·거칠기와 열기 경계 끊김을 줄였다(PR #14).
- [x] 320×568 등 짧은 화면에서는 헤더·지도·예보 카드 3단 레이아웃을 유지해 컨트롤과 마커 겹침을 방지했다(PR #14).

### 마스크 (`src/components/MaskTab.tsx`, `src/index.css`)

- [x] `추천 상품` 제목 우측의 추천 마스크 표기를 제거했다. 쓰이지 않게 된 `.section-heading > span` 스타일도 함께 지웠다.
- [x] 상품 카드의 `추천` 칩을 없애고 추천 여부는 카드 테두리 강조로만 남겼다. 마스크 이미지는 원형 받침 위에 올렸다.
- [x] 상품명은 `KF94 대형 (50매)` 한 줄, `장당 258원` 회색 톤, CTA 전체 폭을 그대로 유지했다.

### 마이 (`src/components/MyTab.tsx`, `src/index.css`)

- [x] `내 유형` 선택 칩을 액센트 그라데이션 + 흰 글자 + 흰 점으로 맞췄다.
- [x] 관심 지역 수치는 원래 `85 ㎍/m³ 나쁨` 순서였다. 수치와 등급에 같은 등급 색을 적용해 강조를 맞췄다.

## 검증 기록

기준 브랜치: `vibe/ui-match-reference-5f74db` (main `258d2ec`에서 분기)

```text
npm ci                      PASS
npm run typecheck           PASS (커밋 d746ec7, 20529fb, 041258c)
npm run build               PASS (Vite 6.4.6, 1945 modules)
npm run test:mobile         샌드박스 실행 불가 (Chromium 시스템 라이브러리 없음)
CI / Screenshots 워크플로    PASS (run 52849036087, 52849036077)
```

시각 검증은 `Screenshots` 워크플로 아티팩트(390×844, 320×568)로 확인했다.

- 지도: 해안선·도 경계가 실제 지형과 일치하고, 마커는 2단, 선택 지역은 점 + 2행 팝업(`📍 서울` / `85 · KF94`), 예보 카드 제목은 `시간별 대기 이동 예측`이다. 320px 폭에서도 라벨과 팝업이 겹치지 않는다.
- 마스크: 제목만 남고 `추천` 칩이 없으며 마스크 이미지가 원형 받침 위에 올라가 있다.
- 마이: 선택 칩이 액센트 그라데이션 + 흰 글자·흰 점이고, 관심 지역은 `85 ㎍/m³ 나쁨` / `38 ㎍/m³ 좋음` 색 조합으로 렌더된다.
- 좌표 검증: 투영된 8개 지역 좌표가 각자의 시도 폴리곤 내부에 포함되는 것을 스크립트로 확인했다.

### PR #13 최종 확인 (2026-12-31)

기준 브랜치: `vibe/map-refresh-cdacfd`, 코드 헤드 `8e1cb72`

- CI `verify` run `52880696817` PASS: 5개 viewport × 4개 탭 = 20개 화면과 지도 팝업·마커 겹침 검사 통과.
- Screenshots `capture` run `52880696852` PASS: `map-320x568.png`·`map-390x844.png` 확인. 서울 팝업과 춘천·인천 마커가 겹치지 않고 검색 바·예보 카드·하단 내비게이션에 가리지 않음.
- 로컬 `npm run typecheck`·`npm run build`·`npm run test:data` PASS. 로컬 브라우저 검증은 시스템 라이브러리 부재로 실행하지 않고 실제 Chromium이 실행된 CI 결과를 사용했다.

### PR #14 최종 확인 (2026-12-31)

기준 브랜치: `vibe/map-atmosphere-68838a`, 코드 헤드 `49162b9`

- CI `verify` run `52884606271` PASS: 5개 viewport × 4개 탭 = 20개 화면과 지도 팝업·마커 겹침 검사 통과.
- Screenshots `capture` run `52884606259` PASS: `map-390x844.png`와 `map-320x568.png`를 `docs/reference/map.jpg`와 비교했다. Relief가 과도하게 밝거나 거칠지 않고 열기 번짐이 캔버스 경계에서 끊기지 않으며, 짧은 화면에서 예보 카드가 마커·팝업을 덮지 않음을 확인했다.
- 로컬 `npm ci`·`npm run typecheck`·`npm run build`·`npm run test:data` PASS. 로컬 `npm run test:mobile`·`npm run screenshots`는 Chromium 시스템 라이브러리 부재로 실행하지 않았으며 `[skip]`을 통과로 계산하지 않았다.
