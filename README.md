# 채용 파이프라인 보드

채용 파이프라인 보드 과제(`docs/ASSIGNMENT.md`)에서 출발해, 채용 담당자가 쓰는 ATS 내부 서비스 형태로 넓혀 본 프론트엔드 구현이다. 백엔드는 없고 MSW와 `localStorage`가 mock API 역할을 한다.

- 배포: https://callu9.github.io/recruitment-pipeline-board-fe/

## 실행

Node 24가 필요하다(`.nvmrc`). Node 26에서는 테스트가 실패한다.

```bash
npm ci
npm run dev
```

검증 명령:

```bash
npm run lint
npm run test
npm run build
```

### 데모 데이터를 처음 상태로 되돌리기

지원자와 포지션은 브라우저 `localStorage`에 저장된다. 개발자 도구 콘솔에서 아래 키를 지우고 새로고침하면 시드 데이터가 다시 만들어진다(`src/mocks/mockDb.ts`). 이 방법은 지원자·포지션 데이터만 되돌린다. 입력 중이던 평가·운영 폼 초안은 그 탭의 `sessionStorage`에 남아 있어 같은 시드 ID의 폼에 다시 채워진다(`FeedbackForm.tsx:32`, `ApplicantOperations.tsx:84`). 초안까지 지우려면 탭을 닫거나 아래 마지막 명령으로 이 앱의 초안 키(`recruitment-feedback-draft:`, `recruitment-operation-draft:`로 시작)만 지운다. 코드로 확인했고 브라우저에서 실행하지는 않았다(`미검증`).

```js
localStorage.removeItem('recruitment-pipeline-board:applicants:v3')
localStorage.removeItem('recruitment-pipeline-board:applicants:v3:1000') // 1,000건 모드
localStorage.removeItem('recruitment-pipeline-board:positions:v3')
Object.keys(sessionStorage)
  .filter((k) => k.startsWith('recruitment-feedback-draft:') || k.startsWith('recruitment-operation-draft:'))
  .forEach((k) => sessionStorage.removeItem(k)) // 입력 중이던 폼 초안만
```

## 화면 구성

위쪽 탭 여섯 개로 나뉜다.

| 탭 | 내용 |
| --- | --- |
| 지원자 | 보관하지 않은 지원자 목록, 검색·필터·정렬, 상세 패널, 단계 이동, 지원 접수 |
| 오늘 할 일 | 할 일이 있는 지원자를 한 사람에 한 줄씩 `지연`·`오늘`·`예정`으로 묶은 목록. `내 담당`과 `전체` 중 하나를 고른다 |
| 캘린더 | 오늘부터 7일의 면접과 평가·오퍼·입사 마감, 면접 일정 미정 지원자. `내 담당`과 `전체` 중 하나를 고르고 유형·직무·담당자로 거른다 |
| 포지션 | 포지션별 상태, 마감일, 필수 요건, 진행 중 인원, 합격 / 목표 인원. 이름을 누르면 그 포지션의 지원자 목록으로 가고, `+`와 연필로 여는 오른쪽 패널에서 포지션을 등록·수정한다 |
| 리포트 | 단계별 통과·진행·종료 인원과 통과율·평균 기간·종료 사유, 포지션별 합격 / 목표 인원과 단계별 인원·최장 체류 일수 |
| 보관·인재풀 | 보관했거나 인재풀에 있는 지원자의 포지션, 종료 단계와 사유, 담당자, 재연락일. `전체`·`인재풀`·`보관` 중 하나를 고르고 이름·직무·담당자로 거른다. 재연락일이 된 지원자는 상세가 `연락 기록`이 열린 채로 뜬다 |

지원자 탭에서는 `표`와 `보드` 중 하나를 고른다. 기본은 `표`이고, `보드`를 고르면 서류검토·면접·처우협의·최종합격·불합격 다섯 컬럼에 지원자 카드가 나온다. 고른 쪽은 주소(`?layout=board`)에 남는다. 표는 한 번에 20명(20·50·100 중 선택)씩 보이고, 보드는 컬럼마다 50장을 그린 뒤 `더 보기`로 50장씩 늘린다.

## 과제 요구 대응표

상태는 `구현`, `일부`, `미구현`, `기각` 중 하나다. 검증 칸의 이름은 `src/` 아래 테스트 이름이다. 사용자가 직접 한 수동 검증은 이번 정리 범위 어디에도 없다(아래 "알려진 한계").

| 과제 항목 | 상태 | 구현 위치 | 검증 |
| --- | --- | --- | --- |
| Must 1. 보드·컬럼·카드 (이름, 직무, 지원일, 현재 단계) | 구현 | `features/recruitment-board/components/ApplicantBoard.tsx`, `model/applicantBoard.ts` | `ApplicantBoard.test.tsx` "opens on the board with the acting user's cards, folded ended columns, and switches to the list" |
| Must 2. 단계 이동(명시적 버튼), 새로고침 후 유지 | 구현 | 상세 패널의 단계 선택과 `이동` 버튼(`components/ApplicantDetail.tsx`), 보드 카드의 이동 폼(`components/ApplicantBoard.tsx`의 `Card`), `api/useMoveApplicantStage.ts`, `src/mocks/handlers.ts`, `mockDb.ts` | `handlers.test.ts` "persists a successful PATCH", "keeps two successful PATCH changes after a later GET". 브라우저 새로고침 확인은 `미검증` |
| Must 3. 낙관적 업데이트, 실패 시 복구와 알림 | 구현 | `api/useMoveApplicantStage.ts`, `model/applicantCache.ts`, `App.tsx`(토스트) | `applicantCache.test.ts`, `App.test.tsx` "keeps optimistic rollback scoped to the failed applicant", `ApplicantBoard.test.tsx` "returns the same card to its column with a failure alert when the move fails, and focus on close" |
| Must 4. 이름 검색, 직무 필터 | 구현 | `components/ApplicantsView.tsx`와 `model/applicantSelectors.ts`의 `filterPipelineApplicants`, 보관·인재풀 탭은 `components/ArchiveView.tsx`와 `filterArchiveRows` | 이름 검색: `App.test.tsx` "resets same-count searches and preserves tab context", `ApplicantBoard.test.tsx` "applies the name search to board cards". 직무 필터: 직무를 고르는 칸은 보관·인재풀 탭의 필터 상자에 있고 지원자 탭은 포지션으로 거른다. `applicantSelectors.test.ts` "archive filter: the segment, a trimmed name whatever its case, the role and the owner narrow together", `App.test.tsx` "the archive search and filter box narrow the rows without the address, say when nothing matches, and reset to the search" |
| Must 4. 200건 이상에서 체감 지연 없음 | 일부 | 표 페이지네이션(`model/workspaceSelectors.ts`의 `paginateApplicants`), 보드 컬럼당 50장 | `App.test.tsx` "pages all 240 IDs once without fetching or changing the full cache/storage"는 동작만 확인한다. 체감 지연은 이 저장소의 현재 코드 기준 측정이 없어 `미검증` |
| Must 5. 상세 보기 | 구현 | `components/ApplicantDetail.tsx` | 표 행에서 열기: `App.test.tsx` "opens the context-preserving detail panel and restores trigger focus". 보드 카드에서 열기: `ApplicantBoard.test.tsx` "starts on the board when the URL has layout=board and opens the detail panel" |
| Must 6. 로딩·오류·빈 상태 | 구현 | `App.tsx`(로딩·오류), `components/ApplicantsView.tsx`(빈 상태) | `App.test.tsx` "renders the header and tabs before applicants load, with empty tab badges", "keeps the header and tabs when applicants fail to load", "retries applicants after one initial failure and exposes the active refetch", "an empty list and each empty column say 없음" |
| Should. 경쟁 상태 처리 | 구현 | `api/useMoveApplicantStage.ts`의 `pendingIdsRef`, `api/applicantPending.ts` | `App.test.tsx` "allows page navigation while pending, blocks the same ID, and rolls back only A after B succeeds on another page" |
| Should. 1,000건 성능 | 일부 | 1,000건 모드(`.env.performance`), 표 페이지네이션, 보드 컬럼당 50장 | 가상 스크롤은 없다. 현재 코드의 성능 측정은 없다(`미검증`). 아래 "1,000건 모드" 참고 |
| Should. Undo | 기각 | 없음 | 이유는 `DECISIONS.md`의 "기각한 것" |
| Should. 테스트 | 구현 | `src/**/*.test.ts(x)` (Vitest + React Testing Library + MSW) | 낙관적 롤백은 위 Must 3 행. `npm run test` 결과는 PR 본문에 있다 |
| Should. 웹 접근성(키보드만으로 단계 이동·상세 열람) | 일부 | 상세 패널과 그 안의 단계 선택·`이동` 버튼(`components/ApplicantDetail.tsx`), 보드 카드와 카드의 이동 폼(`components/ApplicantBoard.tsx`의 `Card`), 확인 창(`components/StageConfirmationDialog.tsx`) | 키보드로 상세 열기: `App.test.tsx` "opening the detail from a focused row with the keyboard keeps focus in the panel and returns it on Escape". 이동 뒤 포커스 유지: `ApplicantBoard.test.tsx` "moves a card optimistically from its detail, keeps it after success, and returns focus to it"는 버튼에 포커스를 준 뒤 `fireEvent.click`으로 누르므로 키보드 입력 자체는 확인하지 않는다. 키보드로 단계를 옮기는 테스트는 없고(`미검증`), 이동 버튼이 `button` 요소라는 점만 코드로 확인했다. 스크린리더 확인도 `미검증` |

## 모의 API

- 지연: 요청마다 200~800ms(`src/mocks/mockConfig.ts`의 `MIN_DELAY_MS`, `MAX_DELAY_MS`).
- 실패율: 기본 0.15(`DEFAULT_FAILURE_RATE`). 실패한 단계 변경은 지원자 데이터에 저장되지 않는다(실패를 정한 뒤에야 저장한다, `src/mocks/handlers.ts:160-170`). 다만 포지션 데이터가 아직 없으면 요청을 확인하는 중에 포지션 시드가 먼저 저장될 수 있다(`mockDb.ts:205`).
- 저장: 성공한 변경은 `localStorage`에 쓴다. 지원자는 `recruitment-pipeline-board:applicants:v3`(1,000건 모드는 `:1000`을 붙인 키), 포지션은 `recruitment-pipeline-board:positions:v3`이다. 포지션 키는 1,000건 모드도 같다.
- 단계 이동 규칙(`model/stages.ts`): 서류검토 → 면접·불합격, 면접 → 처우협의·불합격, 처우협의 → 최종합격·불합격. 최종합격과 불합격은 끝난 상태다. 보통은 다음 단계 버튼(예: `면접 진행`)이나 행 메뉴의 `불합격 처리`로 옮긴다. 이동이 허용되는 경우에는 경고가 없는 보통 이동이 바로 시작되고, 최종합격·불합격으로 옮길 때, 미작성 평가 같은 경고가 있을 때, 단계를 정정할 때는 확인 창이 열린다. 허용되지 않는 이동(예: 실제 입사한 지원자의 단계 정정)은 확인 창 없이 오류 알림만 띄운다(`src/App.tsx:245-267`, `App.workflow.test.tsx` "requires rationale for missing evaluation and persists the confirmed transition").
- 실패를 강제로 재현하려면 `.env.local`(저장소에 올라가지 않는다)에 `VITE_MOCK_FAILURE_RATE`를 적고 개발 서버를 다시 시작한다. `0`은 항상 성공, `1`은 항상 실패다. 0~1 밖의 값은 범위로 잘리고 숫자가 아니면 기본값 0.15를 쓴다(`resolveFailureRate`).
- 시드 데이터는 처음 만들 때의 오늘 날짜를 기준으로 계산한다(`src/mocks/seedApplicants.ts`). 지원일은 오늘로부터 7~56일 전, 면접은 오늘 또는 1~7일 뒤, 평가 기한은 2일 전 또는 1~12일 뒤, 포지션 마감은 대부분 10~45일 뒤이고 한 곳은 10일 전이다. 한 번 저장된 뒤에는 날짜가 바뀌지 않는다. 기본 시드는 지원자 30명(`DEFAULT_APPLICANT_SEED_SIZE`)이다. 불합격자 가운데 다섯 명은 불합격 처리한 날 보관한 상태이고, 그중 세 명은 인재풀에 있다(재연락일은 어제, 22일 뒤, 39일 뒤). 1,000건 모드에서도 보관한 지원자는 이 다섯 명뿐이다(`SEED_ARCHIVE`).

## 1,000건 모드

지원자 1,000명을 시드로 쓰는 모드가 있다.

```bash
npm run dev:performance                 # 개발 서버
npm run build -- --mode performance     # 빌드
npm run preview                         # 빌드 결과 확인
```

`vite --mode performance`가 `.env.performance`의 `VITE_APPLICANT_SEED_SIZE=1000`을 읽는다. 지원자 저장 키만 기본 모드와 다르다. 포지션은 두 모드가 같은 키를 쓰므로, 한 모드에서 만든 포지션이 다른 모드에도 보인다(`src/mocks/mockDb.ts:32`, `:196`, `:267`).

- 확인할 수 있는 것: 지원자 1,000명에서 표 페이지네이션(20·50·100명), 보드의 컬럼당 50장 제한과 `더 보기`, 필터·정렬 반응.
- 확인한 것: 모드 설정을 읽는 테스트(`mockConfig.test.ts` "uses VITE_APPLICANT_SEED_SIZE after reloading the module")가 있다. `npm run build -- --mode performance`는 exit 0으로 끝났다.
- 측정하지 않은 것: 현재 코드의 필터 입력 지연, 스크롤, 첫 렌더 시간. 페이지네이션을 넣기 전 코드에서 1,000행 필터링에 1.4초가 걸렸다는 기록만 있다(`PROMPTS.md`의 `[recruitment-workspace-ux]`). 가상 스크롤은 쓰지 않는다.
- 이 모드를 브라우저에서 실행해 보지는 않았다(`미검증`).

## 기술 구성

- React 19, TypeScript, Vite 8
- 서버 상태: TanStack Query 5
- 모의 API: MSW 2, `localStorage`
- 화면: Tailwind CSS 4, shadcn 기반 컴포넌트(Radix), CSS Modules(`src/App.module.css`), 토스트는 Sonner
- 테스트: Vitest 4, React Testing Library, jsdom

폴더 구조(`src/` 한 단계):

| 경로 | 내용 |
| --- | --- |
| `App.tsx`, `App.module.css`, `main.tsx`, `index.css` | 앱 진입점과 탭 구성 |
| `components/ui/` | 공용 UI 부품(Button, Table, Badge 등) |
| `features/recruitment-board/` | 채용 화면. 아래 세 폴더로 나뉜다. `api/`(Query hook), `components/`(화면), `model/`(순수 함수와 타입) |
| `mocks/` | MSW handler, 시드 데이터, `localStorage` 저장소 |
| `test/` | 테스트 공통 설정 |

## 주요 설계 결정

자세한 내용과 원문 위치는 [`DECISIONS.md`](./DECISIONS.md)에 있다.

1. 지원자 목록은 TanStack Query cache 하나에서만 관리한다.
2. 낙관적 단계 이동에서 실패한 지원자 한 명만 되돌리고, 같은 지원자의 겹치는 요청은 막는다.
3. MSW와 `localStorage`로 지연·실패가 있는 모의 API를 만든다.
4. 드래그 대신 단계 이동 버튼을 쓰고, 결과는 지원자별 진행 표시와 토스트로 알린다.
5. 과제 범위를 채용 운영 화면으로 넓히되, 과제의 컬럼 보드는 보기 전환으로 둔다.

기각한 것(Undo)과 끝내지 못한 것(1,000건 성능)도 `DECISIONS.md`에 있다.

## AI 활용 방식

- [`PROMPTS.md`](./PROMPTS.md)에 기능 하나마다 섹션 하나를 둔다. 섹션 제목의 scope 이름은 커밋 제목의 scope와 같다.
- 섹션은 프롬프트 원문, AI 출력 요지, 리뷰·검증, 연결 커밋으로 이루어진다. 리뷰·검증에는 실제로 실행한 명령과 결과만 적고, 확인하지 못한 것은 `미검증`으로 쓴다.
- 구현, 독립 리뷰, 검증을 기능 단위로 나눠 진행했다. 리뷰 지적 중 받지 않은 것과 그 이유도 같은 섹션에 적는다(예: `[recruitment-workspace-hardening]`).
- 커밋 해시는 섹션마다 연결해 두었다. 해시를 동기화하지 못한 섹션은 `PROMPTS.md`의 `[submission-review]`에 사유와 함께 적었다.
- 과제 원문과 기획·설계 문서는 `docs/`에 있다.

## 알려진 한계와 미검증 범위

아래는 `PROMPTS.md`에 이미 기록된 것이다. 검증한 것으로 읽으면 안 된다.

- 사용자 수동 검증: 이번 개선 작업의 모든 scope에서 하지 않았다. 사용자가 미검증을 수락한 것도 아니며 수락 여부는 사용자 확인을 기다린다(`[ci-node-version]`, `[code-format]`, `[view-split]`, `[board-view]`, `[seed-relative-dates]`, `[ui-copy]`, `[applicant-actions-detail]`, `[workspace-shell]`, `[submission-review]`).
- 스크린리더와 실기기 모바일: 확인하지 않았다(`[recruitment-workspace-ux]`, `[workspace-ui-audit]`, `[workspace-workflow]`, `[workspace-shell]`).
- 1,000건 성능: 현재 코드에서 측정하지 않았다(`[recruitment-workspace-ux]`, `[board-view]`, `[seed-relative-dates]`).
- 예전 저장 데이터: 이전에 저장된 지원자는 자기 값을 그대로 유지한다. 담당자, 포지션, 다음 행동, 기한, 일정, 평가 중 저장 데이터에 없는 값만 시드 템플릿에서 채운다(`src/mocks/mockDb.ts:102`, `[seed-relative-dates]`). 보관·인재풀 값은 채우지 않는다. 시드의 보관 지원자 다섯 명이 생기기 전에 저장된 데이터에서는 보관·인재풀 탭이 비어 있고, "데모 데이터를 처음 상태로 되돌리기"의 지원자 키를 지워야 새 시드가 보인다(`[archive-redesign]`).
- 테스트 시간 초과: CI의 `verify` 작업이 `src/App.workflow.test.tsx`의 기본 5초 제한 초과로 실패한 적이 있다(`dev` 푸시 실행 50976880116, 51482084675의 1차). 코드 차이 없이 느린 러너에서 걸렸고, 기본 제한을 15초로 늘렸다(`vite.config.ts`, `[test-timeout]`). `src/App.test.tsx`의 `keeps failure A after success B expires …`는 CI에서 최대 12.9초가 걸려 15초에도 여유가 적다.
