# 작업 규칙

이 저장소에서 작업하는 모든 세션이 따르는 절차다. 세션이 플랫폼 한도로 끊겨도 다음 세션이 그대로 이어받는 것을 목표로 한다.

## 시작할 때 읽는 순서

1. `docs/BACKLOG.md` — 진행 중·대기 작업과 재개 지점
2. `DEVELOPMENT_LOG.md` — 이전 세션이 남긴 분석과 검증 기록
3. `docs/UI_ALIGNMENT.md` — 화면 정렬 체크포인트와 `docs/reference/` 참고 이미지 대조 기준
4. `README.md` — 실행·검증 명령

## 작업 전

- `docs/BACKLOG.md`의 "진행 중"에 이번 작업 항목을 `[ ]`로 추가하고 먼저 커밋한다. 세션이 끊겨도 재개 지점이 남는다.
- 대상 파일과 가장 가까운 동일 패턴 코드를 먼저 읽고, `git status`·최근 커밋·원격 브랜치를 확인한다.
- 버그나 CI 실패는 실제 실패 출력을 먼저 확인하고 그 원인만 고친다.

## 작업 중

- 항목 하나를 끝낼 때마다 커밋한다. 한 항목이 커지면 탭·기능 단위로 쪼갠다.
- 완료한 항목은 같은 커밋에서 `[x]`로 바꾸고, 실행한 검증 명령과 결과를 `DEVELOPMENT_LOG.md`나 해당 체크포인트 문서에 남긴다.

## 검증

- 이 샌드박스에서는 `npm run test:mobile`과 로컬 스크린샷을 실행할 수 없다. Chromium이 필요로 하는 시스템 라이브러리(`libglib-2.0.so.0` 등)가 없고 루트 권한도 없다.
- `dust-fixed-check.mjs`와 `scripts/screenshots.mjs`는 `scripts/browser-guard.mjs`로 스스로를 막는다. 라이브러리가 없으면 Chromium을 띄우기 전에 `[skip]`을 출력하고 종료하므로, 이 출력을 검증 통과로 기록하지 않는다. `CI` 환경 변수가 있으면 가드를 지나 정상 실행된다.
- 로컬에서 실행할 것: `npm run typecheck`, `npm run build`, `npm run test:map`.
- `npm run test:map`은 Chromium이 필요 없다. Vite SSR 로더로 `src/data` 모듈을 읽어 지도 마커·창 기하를 검사하므로 브라우저 검증 전에 항상 돌린다.
- 브라우저 검증은 GitHub Actions에 맡긴다. PR을 올리면 `CI`(verify)와 `Screenshots`(capture)가 자동 실행된다. 수동 실행은 `gh workflow run screenshots.yml --ref <브랜치>` 후 `gh run download <run-id> -n screenshots`로 PNG를 받아 참고 이미지와 비교한다.
- `npx playwright install`을 반복하지 않는다. 실행되지 않고 세션 한도만 소모한다. 강제 로컬 실행은 `ALLOW_LOCAL_BROWSER=1`로만 한다.

## 커밋과 PR

- 브랜치는 `vibe/<slug>-<suffix>`. 병합은 merge 커밋을 쓴다.
- 스테이징은 파일 경로를 지정한다. 이 저장소에는 `.gitignore`가 없어 `dist/`와 `node_modules/`가 추적되지 않은 채로 남는다.
- PR 본문은 Summary / Verification 형식으로 쓰고, 실패했거나 실행하지 못한 검증은 이유와 함께 그대로 적는다.

## 문서 갱신

- 새 작업을 발견하면 `docs/BACKLOG.md`의 "대기"에 추가하고, 완료하면 "완료"로 옮긴다.
- 세션이 끝나는 시점의 상태는 `DEVELOPMENT_LOG.md`에 날짜와 함께 덧붙인다.
