# UI 정렬 체크포인트

목표는 `docs/reference/`의 참고 이미지 4장과 실제 렌더 화면을 일치시키는 것이다. 이 문서는 세션이 끊겨도 다음 세션이 그대로 이어받을 수 있도록 현재 상태와 남은 작업을 기록한다.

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
2. `docs/UI_ALIGNMENT.md`의 "남은 작업"에서 `[ ]` 항목부터 처리한다. 완료한 항목은 커밋에서 `[x]`로 바꾼다.
3. 항목 단위로 커밋·푸시한다. 한 항목이 커지면 탭 단위로 쪼갠다.
4. 작업 후 "검증 기록" 절에 명령과 결과를 추가한다.

## 검증 환경 제약

- 이 샌드박스에는 Chromium이 필요로 하는 시스템 라이브러리(`libglib-2.0.so.0` 등)가 없고 루트 권한도 없다. `npx playwright install chromium`은 성공하지만 실행 시 `error while loading shared libraries`로 실패하므로 로컬 스크린샷과 `npm run test:mobile`은 사용할 수 없다.
- 로컬에서 가능한 검증: `npm run typecheck`, `npm run build`.
- 시각 확인: GitHub Actions `Screenshots` 워크플로를 수동 실행(`gh workflow run screenshots.yml --ref <브랜치>`)하고 `gh run download <run-id> -n screenshots`로 결과 PNG를 받아 참고 이미지와 비교한다.

## 남은 작업

### 홈 (`src/components/HomeTab.tsx`, `src/components/AirChart.tsx`, `src/index.css`)

- [ ] 활동 카드 라벨을 참고 이미지 문구로 맞춘다. 현재 `환기 O/X`, `운동 X/외출 X` → 목표 `환기 자제`, `실외운동 자제`.
- [ ] 활동 카드 상태 점을 목표 색으로 통일한다. 참고 이미지는 두 카드 모두 붉은 점이다(현재 `status-dot positive` 초록 사용).
- [ ] 시간별 예보를 5개 시점으로 줄인다. 참고 이미지는 `11시`~`15시`, 12시 지점에 `85` 표시다(현재 `createHourlyForecast`는 7개 시점 `11시`~`17시`).
- [ ] 커머스 카드 CTA 문구를 `최저가 구매`로 맞춘다(현재 `최저가`).
- [ ] 재고 경고를 `⚠ 재고 3/10` 형태로 맞춘다(현재 `재고 {n}/10`).
- [ ] 히어로 스케일 바 마커를 흰 원형 손잡이로 맞춘다(현재 액센트 색 점).
- [ ] 헤더 우측 구성 확인: 참고 이미지는 알림 버튼만 있고 테마 전환 트리거가 없다. 테마 전환은 유지하되 시각적 비중을 낮출지 결정 필요.

### 지도 (`src/components/MapTab.tsx`, `src/index.css`)

- [ ] 예보 카드 제목을 `시간별 대기 이동 예측`으로 맞춘다(현재 `시간별 예보`).
- [ ] 지역 마커를 `점 + 지역명` 위, `수치` 아래 2단 구성으로 맞춘다(현재 한 줄).
- [ ] 선택 팝업을 2단 카드로 맞춘다. 1행 `핀 + 지역명`, 2행 `수치 · 마스크` + 마스크 아이콘.
- [ ] 선택되지 않은 지역은 히트맵 위에 점만 남기고, 선택 지역에만 팝업을 띄운다(현재는 항상 팝업 표시).
- [ ] 한반도 지형 정밀도. 현재 `LAND_PATH`/`NORTH_PATH`는 수작업 근사 폴리곤이라 해안선과 도 경계가 목표와 차이가 크다. 경위도 투영 기반 폴리곤으로 교체 필요(닫힌 PR #4가 같은 방향의 작업이었다).

### 마스크 (`src/components/MaskTab.tsx`, `src/index.css`)

- [ ] `추천 상품` 제목 우측의 추천 마스크 표기를 제거한다. 참고 이미지는 제목만 있다.
- [ ] 상품 카드의 `추천` 칩을 제거하거나 축소하고, 마스크 이미지를 원형 받침 위에 올린 구도로 맞춘다.
- [ ] 상품명을 `KF94 대형 (50매)` 한 줄 형태로 유지하되, 참고 이미지의 `장당 258원` 회색 톤과 CTA 폭을 맞춘다.

### 마이 (`src/components/MyTab.tsx`, `src/index.css`)

- [ ] `내 유형` 선택 칩을 액센트 그라데이션 + 밝은 글자로 맞춘다(현재 점 표시만).
- [ ] 관심 지역 수치 표기를 `85 ㎍/m³ 나쁨` 색상 조합으로 맞춘다(현재 `㎍/m³`와 수치 순서 확인 필요).

## 검증 기록

기준 브랜치: `vibe/ui-match-reference-<suffix>` (main `258d2ec`에서 분기)

```text
npm ci                      PASS
npm run typecheck           (아래 커밋마다 기록)
npm run build               (아래 커밋마다 기록)
npm run test:mobile         샌드박스 실행 불가 (Chromium 시스템 라이브러리 없음)
```
