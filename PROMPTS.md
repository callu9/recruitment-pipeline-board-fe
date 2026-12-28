# PROMPTS.md

## 작성 원칙

- 기능 scope와 커밋 scope를 동일하게 사용한다.
- 주요 프롬프트는 요약이 아니라 실제 문구를 남긴다.
- `AI 출력 요지`는 결과를 짧게 요약한다.
- `리뷰 / 검증`에는 실제로 읽거나 실행하거나 재현한 내용만 쓴다.
- 코드와 해당 기능 기록을 같은 커밋에 포함한다.
- 사소한 오타 수정은 생략할 수 있으나, 설계·구현·디버깅에 영향을 준 프롬프트는 남긴다.
- 검증하지 못한 사항은 `미검증`이라고 명시한다.
- 계획·문서 검토도 하나의 scope로 기록한다. 세션명이 `00-planning-review`라면 제목과 커밋 scope도 `[00-planning-review]`로 동일하게 사용한다.

## [00-planning-review] 요구사항·설계·커밋 계획 검토

### 목표 / 수용 기준

- 과제 Must 요구사항의 문서 누락 확인
- PRD와 TECH_SPEC 정합성 검토
- 기능별 커밋 경계 검토
- 낙관적 업데이트·경쟁 상태 설계 검토
- 6~10시간 범위의 과설계 제거
- 코드 생성, 프로젝트 초기화, 자동화, 커밋은 수행하지 않음

### 프롬프트 1 — 최초 문서 검토

00-planning-review

이 저장소는 AI 협업 과정을 기능별 커밋과 PROMPTS.md로 제출하는 프론트엔드 채용 과제다.

먼저 AGENTS.md와 docs/ASSIGNMENT.md, docs/PRD.md, docs/TECH_SPEC.md,
docs/IMPLEMENTATION_AND_COMMIT_PLAN.md, DECISIONS.md를 모두 읽어라.

이번 단계에서는 코드를 생성하거나 프로젝트를 초기화하지 마라.
다음만 검토해라.

1. 과제 Must 요구사항 중 문서에 누락된 항목
2. PRD와 TECH_SPEC 사이의 모순
3. 한 커밋에 두 기능이 섞일 가능성이 있는 작업 단위
4. 낙관적 업데이트 실패 롤백과 경쟁 상태 설계의 취약점
5. 6~10시간 범위에서 제거해야 할 과설계

각 발견은 근거 문서와 섹션을 명시하고,
`문제 / 영향 / 최소 수정안` 형식으로 제시해라.
확실한 문제와 선택 가능한 개선안을 구분해라.
파일은 수정하지 말고 검토 결과만 출력해라.

### AI 출력 요지

- Must 기능 전체가 누락된 경우나 PRD–TECH_SPEC의 직접적인 동작 모순은 없다고 판단했다.
- 다음 수용 기준의 기술·검증 계획 연결이 부족하다고 지적했다.
  - 현재 데이터에서 직무 필터 옵션 생성
  - 상세 패널 종료 후 검색·필터·스크롤 맥락 유지
  - mock API의 200~800ms 지연과 기본 실패율 검증
- 낙관적 업데이트와 동일 지원자 pending guard가 별도 커밋에 분리되어 중간 커밋이 경쟁 상태에 취약하다고 지적했다.
- 여러 기능의 회귀 테스트를 한 커밋에 모으는 계획이 기능별 커밋 원칙을 흐릴 수 있다고 판단했다.
- `version`, `total`, `stageUpdatedAt` 정렬, 선행 `useDeferredValue`, 별도 스켈레톤, Undo, 1,000건 가상화를 과설계 후보로 제시했다.

### 후속 프롬프트 2 — 문서 반영 요청

PROMPTS.md 작성 및 자동화는 제외하고
(추후 프로젝트 세팅 및 개발 시작 시부터 예정)
전부 문서에 반영후 재검토
아직 커밋은 하지 않는다.

### 반영 내용

- 과제 원문, PRD FR, TECH_SPEC, 구현 커밋, DECISIONS, README를 연결하는 추적성 표를 추가했다.
- GET 응답을 별도 `total`이 없는 `Applicant[]`로 단순화했다.
- 사용되지 않는 `version`과 `stageUpdatedAt`을 제거했다.
- 직무 옵션을 현재 지원자 데이터에서 생성하도록 명시했다.
- 상세 패널이 검색·필터·스크롤 맥락을 보존하도록 수용 기준과 검증 시나리오를 추가했다.
- 동일 지원자 synchronous pending guard와 다른 지원자 병렬 이동을 `optimistic-update` 범위에 포함했다.
- 서로 다른 두 PATCH 성공 결과가 모두 `localStorage`에 유지되는 검증 시나리오를 추가했다.
- 커밋 계획을 16개에서 12개로 줄였다.
- Undo와 1,000건 가상화는 활성 구현 범위에서 제외했다.
- CSS 전략을 CSS Modules로 통일했다.
- Vite 초기화 시 기존 문서를 보존하고, dev 서버는 30초 안에 준비 여부를 확인한 뒤 종료하도록 명시했다.

### 리뷰 / 검증

#### 문서 정독

- 채택:
  - 데이터 기반 직무 옵션 생성
  - 상세 패널 맥락 유지 검증
  - 엔티티 단위 롤백
  - 동일 지원자 synchronous pending guard
  - 서로 다른 지원자의 병렬 이동·저장 검증
- 수정:
  - 경쟁 상태 검증을 별도 후행 커밋에서 `optimistic-update` 커밋으로 이동
  - 여러 기능을 묶은 회귀 테스트 커밋 제거
  - 커밋 scope와 향후 PROMPTS scope 통일
- 기각:
  - 실제 충돌 검출에 사용되지 않는 `version`
  - 페이지네이션 없이 중복되는 `total`
  - Must가 아닌 정렬을 위한 `stageUpdatedAt`
  - 측정 전 `useDeferredValue`·가상화
  - 로컬 mock의 단일 stage 요청에 대한 별도 body 크기 제한

#### 자동 검증

- 실행:
  - Markdown code fence 개수 검사
  - trailing whitespace 검색
  - 커밋 scope와 향후 PROMPTS scope 대응 검색
  - 제거 대상 용어 잔존 여부 검색
  - `git diff --check -- README.md`
  - 문서 QA
- 결과:
  - Markdown code fence가 모두 정상적으로 닫혀 있었다.
  - trailing whitespace가 발견되지 않았다.
  - 계획된 커밋 scope와 향후 PROMPTS scope가 일치했다.
  - 최종 문서 QA 결과는 `0.94 PASS`였다.

#### 미검증 범위

- 프로젝트가 초기화되지 않아 다음 명령은 실행하지 않았다.
  - `npm run lint`
  - `npm run test`
  - `npm run build`
- API, 롤백, 접근성, 성능의 실제 동작은 구현 이후 기능별로 검증해야 한다.
- 커밋은 수행하지 않았다.

#### 사용자 최종 판단

- 채택 여부: 사용자 diff 확인 후 작성
- 최종 확인 범위: 사용자 확인 후 작성
- 남은 위험: 실제 구현과 브라우저 동작은 아직 미검증

### 연결 커밋

- 메시지: `docs(00-planning-review): 과제 요구사항과 구현 기준 검토`
- 해시: `d907088`

## [project-setup] React TypeScript 프로젝트와 품질 도구 초기화

### 목표 / 수용 기준

- 연결 근거: D-001, 구현·커밋 계획 Commit 02
- 이번 기능에서 완료할 범위:
  - Vite 기반 React + TypeScript 앱 초기화
  - TanStack Query provider 연결
  - ESLint, Vitest, React Testing Library, MSW Node server 테스트 기반 설정
  - 기본 예제 제거 및 빈 app shell 렌더링
- 이번 기능에서 하지 않을 범위:
  - Applicant 도메인 타입·stage 상수
  - MSW API handler·localStorage 저장소
  - 보드·카드·검색·단계 이동 UI
  - 커밋

### 프롬프트 1 — 최초 지시

AGENTS.md와 아래를 읽고 작업. 참고: 이번 작업 scope는 project-setup 하나뿐이다.

목표:

- Vite React TypeScript 프로젝트 초기화
- 기본 예제 제거
- TanStack Query provider 연결
- Vitest + React Testing Library + MSW Node 테스트 기반 설정
- lint, test, build가 통과하는 빈 app shell 구성

금지:

- Applicant 도메인 타입 작성
- mock API handler 작성
- 보드/카드 UI 작성
- 검색, 단계 이동 등 다음 기능 선행 구현
- 커밋 실행

편집 전에 먼저 다음을 출력해라.

1. 생성·수정할 파일
2. 각 파일 책임
3. 실행할 검증 명령
4. project-setup 범위를 넘어갈 위험

그 뒤 최소 구현을 수행하고 실제 lint/test/build 결과와 변경 파일을 보고한 뒤 멈춰라.

### AI 출력 요지

- Vite React TypeScript 기반을 만들고, 기본 예제 화면·자산 대신 제목만 있는 app shell로 교체했다.
- `src/main.tsx`에 단일 `QueryClient`와 `QueryClientProvider`를 연결했다.
- Vitest는 `src/**/*.{test,spec}.{ts,tsx}`만 수집하고, jsdom·RTL matcher·MSW Node server lifecycle을 설정했다.
- `App.test.tsx`에서 Query provider 아래 app shell 제목 렌더링을 확인했다.
- Vite 기본 `oxlint` 설정은 계획에 맞춰 ESLint 설정으로 교체했다.

### 리뷰 / 검증

#### 1. 코드 정독

- 유지:
  - 지원자 원본 상태를 두지 않고 Query provider만 연결했다.
  - MSW Node server는 빈 handler 배열로만 구성해 다음 `mock-api` scope를 선행하지 않았다.
  - 테스트 수집 범위를 `src/`로 제한해 저장소의 `.codex` hook 및 의존성 내부 테스트를 실행하지 않도록 했다.
- 수정:
  - 기본 Vite 예제 자산·카운터·문서 링크를 제거하고 빈 shell로 축소했다.
  - `exclude`만 지정하면 Vitest 기본 제외 목록을 덮어써 `node_modules` 테스트가 수집되는 것을 확인했다. 앱 테스트만 수집하는 `include` 설정으로 교체했다.
- 범위 외로 남김:
  - Applicant 타입, mock API handler, 보드·카드 UI, 검색, 단계 이동.

#### 2. 자동 검증

- 실행 명령:
  - `git diff --check`
  - `npm run lint`
  - `npm run test`
  - `npm run build`
- 실제 결과:
  - diff whitespace 오류 없음.
  - lint 통과.
  - Vitest: 1개 파일, 1개 테스트 통과.
  - production build 통과.
- 실패한 테스트와 원인:
  - 설정 중 `.codex/hooks`와 `node_modules` 내부 테스트가 수집되어 실패했다.
  - 원인은 Vitest의 기본 제외 목록을 대체한 `exclude` 설정이었다.
  - `src/` 테스트만 수집하도록 변경한 후 전체 테스트가 통과했다.

#### 3. 수동 검증

- 검증: `npm install`, `npm run dev` 실행
- `npm run lint`: 통과
- `npm run test`: 통과
- `npm run build`: 통과
- `git diff --check`: 통과

#### 4. 최종 판단

- 수정 후 채택.
- 내가 자동 검증으로 확인한 범위: Vite build, ESLint, app shell 렌더링 테스트, MSW Node server lifecycle 설정.
- 미검증 또는 남은 위험: 실제 브라우저 렌더링·콘솔 상태는 사용자 확인이 필요하다. MSW handler와 실제 API 동작은 다음 scope에서 구현·검증한다.

### 연결 커밋

- 메시지: `chore(project-setup): React TypeScript 프로젝트와 품질 도구 초기화`
- 해시: `092e31c`

## [prompt-workflow] 세션별 프롬프트 기록 흐름 개선

### 목표 / 수용 기준

- `UserPromptSubmit` 훅이 프롬프트 저장 후 현재 로그 세션 ID를 모델에 전달한다.
- `prompt-record`는 전달받은 세션의 JSONL 파일 하나만 읽는다.
- 세션 ID나 해당 파일이 없으면 다른 로그를 추측하지 않고 중단한다.
- 사이드 대화 로그와 최신 로그 탐색을 사용하지 않는다.
- 관련 단위 테스트를 추가한다.
- `PROMPTS.md` 수정과 커밋은 이번 구현 범위에서 제외한다.

### 프롬프트 1 — 세션 로그 선택 방식 개선

커밋 전 `PROMPTS.md` 추가할 내용 산출은 자동화됐지만, 입력 자동화는 되지 않았다. 훅을 개선하고
세션에서 응답을 줄 때 매번 PROMPTS.md 리뷰한 내용을 포함할 수 있도록 응답 포맷을 개선하고자 한다.
scope: prompt-workflow

1. capture-prompt.mjs가 프롬프트 저장 후 현재 session_id를
   PROMPT_LOG_SESSION_ID 형식의 additionalContext로 반환하도록 수정한다.

2. prompt-record/SKILL.md가 PROMPT\LOG_SESSION_ID에 해당하는
   .codex/session-logs/<session_id>.jsonl 하나만 읽도록 수정한다.

3. ID가 없거나 파일이 없으면 최신 로그를 추측하지 말고 중단한다.

4. 관련 단위 테스트를 추가하고 실행한다.

사이드 대화 로그는 삭제하거나 읽지 않고 무시한다.

### AI 출력 요지

- `capture-prompt.mjs`가 프롬프트 기록 후
  `PROMPT_LOG_SESSION_ID=<session_id>`를 `additionalContext`로 반환하도록 변경했다.
- `prompt-record`가 해당 ID의 로그만 읽도록 전용 reader를 추가했다.
- ID가 없거나 파일이 없을 때 종료하고 다른 로그를 검색하지 않도록 했다.
- 선택된 로그와 사이드 로그가 함께 있어도 선택된 로그만 반환하는 테스트를 추가했다.

### 리뷰 / 검증

#### 1. 코드 정독

- 유지:
  - 기존 JSONL 기록 형식과 세션별 파일 구조
  - 사용자 프롬프트 원문 저장 방식
- 수정:
  - 로그 저장 성공 뒤 세션 ID를 hook output으로 반환
  - `main_session_id` 또는 최신 파일 탐색 대신 hook이 전달한 ID 사용
- 기각:
  - `.codex/session-logs` 전체 glob
  - 수정 시각을 이용한 최신 로그 선택
  - 사이드 대화 로그 병합

#### 2. 자동 검증

- 실행 명령:
  - `node --test .codex/hooks/capture-prompt.test.mjs .agents/skills/prompt-record/prompt-record.test.mjs`
  - `node --check .codex/hooks/capture-prompt.mjs`
  - `node --check .agents/skills/prompt-record/scripts/read-prompt-log.mjs`
  - `git diff --check`
- 실제 결과:
  - Node 단위 테스트 5개 통과
  - 두 스크립트 구문 검사 통과
  - diff whitespace 오류 없음
- 확인한 경계 조건:
  - 지정된 세션 로그만 읽음
  - 세션 ID가 없으면 실패
  - 지정 파일이 없으면 다른 로그를 선택하지 않고 실패

#### 3. 수동 검증

- 사용자 보고: `mock-api` feature에서 프롬프트 기록 흐름 검증 완료.
- 구체적인 재현 단계와 관찰 결과: 미기록.

#### 4. 최종 판단

- 수정 후 채택.
- 확인한 범위: hook 반환 계약, 정확한 세션 로그 선택, fail-closed 동작, 단위 테스트.
- 사용자 확인 범위: `mock-api` feature에서 실제 프롬프트 기록 흐름 검증 완료.
- 남은 위험: 구체적인 수동 검증 절차와 관찰 결과는 기록되지 않음.

### 연결 커밋

- 메시지: `chore(prompt-workflow): 세션별 프롬프트 기록 흐름 개선`
- 해시: `83231eb`
- AI 초안 수정 요약: 최신 로그 추측을 제거하고 hook이 전달한 세션 ID만 사용하도록 제한했다.

## [mock-api] 지원자 조회·단계 저장과 지연·실패·영속화 구현

### 목표 / 수용 기준

- 연결 근거: 과제 §4 mock API 기술 제약, TECH_SPEC §3–5, 구현·커밋 계획 Commit 03
- 이번 기능에서 완료한 범위:
  - Applicant 도메인 타입과 `STAGES`
  - 결정적 240건 seed 및 localStorage 저장소
  - MSW `GET /api/applicants`, `PATCH /api/applicants/:applicantId/stage`
  - browser worker와 테스트용 Node server 연결
  - 200–800ms 지연, 기본 약 15% 실패, `VITE_MOCK_FAILURE_RATE` override
  - 저장소 런타임 검증 및 실패 PATCH 저장소 불변성
  - mock API 자동 테스트
- 이번 기능에서 하지 않은 범위:
  - TanStack Query query/mutation hook
  - 보드·카드·검색·상세 UI
  - 낙관적 업데이트·캐시 롤백·pending guard
  - Undo, 가상화, 개발용 데이터 초기화 UI
  - 새 라이브러리 추가
  - 커밋

### 프롬프트 1 — 최초 지시

```text
AGENTS.md, docs/ASSIGNMENT.md, docs/PRD.md, docs/TECH\_SPEC.md,
docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md, DECISIONS.md와 현재 코드를 읽어라.

이번 작업 scope는 `mock-api` 하나뿐이다.
연결 근거는 과제 §4 mock API 기술 제약이며, 구현·커밋 계획의 Commit 03을 따른다.

완료 기준:

- `Applicant`, `ApplicantStage`, `ApplicantRole`, `MoveApplicantStageRequest`, `ApiErrorBody` 타입과 `STAGES`를 구현한다.
- 최초 실행 시 결정적으로 생성되는 240건의 지원자 데이터를 `localStorage`에 저장·조회한다.
- `GET /api/applicants`와 `PATCH /api/applicants/:applicantId/stage`를 MSW로 구현한다.
- 모든 요청은 200\~800ms 지연을 가지며 기본 실패율은 약 15%다.
- 실패 여부는 저장 전에 판정하며, 실패한 PATCH는 `localStorage`를 변경하지 않는다.
- PATCH는 존재하지 않는 ID, 빈·잘못된 JSON, 객체가 아닌 body, 유효하지 않은 stage 타입·값을 저장 없이 적절한 400/404 오류로 반환한다.
- 브라우저 MSW worker와 테스트용 MSW Node server를 연결한다.
- 다음을 테스트한다: 결정적 seed, GET 성공 240건, GET 강제 실패 503, PATCH 성공 영속화, PATCH 실패 시 저장소 불변, 잘못된 PATCH 입력 거부, 지연 범위와 기본 실패율, 서로 다른 두 PATCH 성공 후 재조회 시 두 변경 유지.

이번 작업에서 하지 않을 것:

- TanStack Query query/mutation hook
- 보드·카드·검색·상세 UI
- 낙관적 업데이트·캐시 롤백·pending guard
- Undo, 가상화, 개발용 데이터 초기화 UI
- 새 라이브러리 추가
- 커밋 실행

제약:

- 기존 project-setup 범위와 문서를 보존한다.
- UI는 실제 `fetch('/api/...')` 경계를 사용할 수 있게 MSW handler를 구현한다.
- 저장소 함수는 UI와 분리하고, PATCH 성공 시 최신 `localStorage`를 읽어 대상 한 건만 동기적으로 갱신·저장한다.
- 랜덤 실패에 의존하는 flaky 테스트를 작성하지 않는다. 테스트에서는 handler override 또는 주입 가능한 설정으로 성공·실패를 결정적으로 제어한다.
- 불필요한 추상화·설정·의존성을 추가하지 않는다.
- `PROMPTS.md`의 실제 프롬프트·검증 기록은 내가 작성한다. 내용 초안만 제안할 수 있다.
- 커밋하지 않는다.

편집 전에 먼저 다음을 출력해라.

1. 현재 코드에서 재사용할 설정과 파일
2. 생성·수정할 파일과 각 책임
3. `GET → handler → localStorage` 및 `PATCH → 검증 → 실패 판정 → 저장` 흐름
4. 실패·경계 시나리오와 저장소 불변 조건
5. 먼저 작성하거나 확인할 테스트
6. 범위를 넘는 제안과 그 필요성

그 뒤 `mock-api` 범위만 최소 구현해라.

완료 후에는 다음을 실제 결과만으로 보고하고 멈춰라.

- 변경 파일과 diff 요약
- 실행한 관련 테스트 및 `npm run lint`, `npm run test`, `npm run build` 결과
- 수동 검증 항목
- 만족한 완료 기준
- 알려진 한계
- AI 생성 코드 중 수정·기각한 부분과 이유
- `PROMPTS.md`에 기록할 `AI 출력 요지` 초안
```

### AI 출력 요지

- `Applicant`, `ApplicantStage`, `ApplicantRole`, `MoveApplicantStageRequest`, `ApiErrorBody`, `STAGES`를 구현했다.
- index 기반으로 결정적 240건 seed를 생성하고 localStorage에 저장·조회·단계 변경을 구현했다.
- MSW로 GET/PATCH API를 구현하고 browser worker와 Node server에 같은 handler를 연결했다.
- 요청마다 200–800ms 지연을 적용하고, 기본 실패율 0.15와 `VITE_MOCK_FAILURE_RATE`의 0–1 제한을 구현했다.
- PATCH는 body·stage·ID를 검증하고, 실패 판정 뒤 성공한 경우에만 최신 저장 데이터의 대상 한 건을 동기적으로 저장한다.
- 결정적 seed, GET 성공·실패, PATCH 성공·실패, 입력 오류, 동시 PATCH 유지, 손상 저장소 복구, 환경 실패율을 테스트했다.

### 리뷰 / 검증

#### 1. 코드 정독

- 최초 구현에서 MSW Node server가 상대 route를 매칭하지 않아 실제 fetch 테스트가 실패했다. Node와 browser 모두에서 매칭되도록 `*/api/...` route로 수정했다.
- 생성된 MSW worker의 vendor lint 경고는 worker를 수정하지 않고 lint 대상에서 제외했다.
- 후속 리뷰에서 다음 문제를 발견해 수정했다.
  - 저장소 스키마 검증이 `id`, `stage` 문자열만 확인해 필수 필드 누락·허용되지 않은 role/stage를 통과시켰다.
  - 빈 localStorage에서 강제 실패 PATCH가 ID 검증 중 seed를 저장해 저장소 불변 조건을 어겼다.
  - README에 안내된 `VITE_MOCK_FAILURE_RATE=0/1`이 실제 failure 판정에 연결되지 않았다.
- 전체 목록 snapshot 복원, query hook, UI, reset UI, 추가 상태 라이브러리는 이번 scope에서 기각했다.

#### 2. 자동 검증

- RED 확인:
  - 빈 저장소에서 강제 실패 PATCH 후 저장 키가 생성되는 문제를 재현했다.
  - name, role, stage 등 손상된 저장 데이터가 그대로 반환되는 문제를 재현했다.
  - 실패율 resolver 부재를 재현했다.
- 테스트 범위:
  - 결정적 seed
  - GET 240건 성공 및 강제 503
  - PATCH 성공 영속화, 일반 실패·최초 실패의 저장소 불변
  - 빈·잘못된 JSON, 객체가 아닌 body, 유효하지 않은 stage, 존재하지 않는 ID 거부
  - 두 PATCH 성공 뒤 재조회 시 두 변경 유지
  - 손상된 Applicant 필드와 허용되지 않은 role·stage의 seed 복구
  - 실패율 기본값·0·1·음수·1 초과·비숫자
  - `VITE_MOCK_FAILURE_RATE=0/1` 설정 뒤 module reload한 `shouldMockApiFail()` 결과
- 실제 실행 결과:
  - `npm run lint` 통과
  - `npm run test` 통과 — 5 files, 35 tests
  - `npm run build` 통과
  - `git diff --check` 통과
- build는 500kB 초과 chunk 경고를 출력했다. mock-api scope에서는 code-splitting을 추가하지 않았다.

#### 3. 수동 검증

- 사용자 보고:
  - `VITE_MOCK_FAILURE_RATE=0`과 `1`을 각각 설정하고 dev server를 재시작했다.
  - 브라우저 콘솔의 `fetch('/api/applicants')`가 각각 200과 503을 반환하는 것을 확인했다.
- 미검증:
  - API 호출 UI가 아직 없어 UI 상태에서의 성공·실패 표시는 검증하지 않았다.

#### 4. 최종 판단

- 수정 후 채택.
- 확인한 범위:
  - mock API HTTP 계약, localStorage 영속화, 입력 오류, 실패 PATCH 불변성, 손상 저장소 복구, 결정적 실패 제어.
- 남은 위험:
  - 다음 UI 범위에서 query hook·낙관적 업데이트와 결합한 브라우저 동작을 검증해야 한다.

### 후속 프롬프트 2 — 개발 명세와의 차이 리뷰

```markdown
개발 명세와 동일하지 않은 부분을 발견했다

- `mockDB.ts`의 스키마 검증이 불완전하다. id, stage 외에도 name, role, skill 등 누락된 데이터도 체크하여 모든 필수 필드 타입을 확인하고 허용 role을 확인한다
- 실패한 PATCH는 저장소를 변경하지 않는다는 개발 명세를 위반한다. 사용자가 앱을 처음 실행해 localStorage가 비어있는 경우를 테스트하여 이 경계를 확인하고 놓치지 않아야 한다
- 기본 실패율은 `VITE_MOCK_FAILURE_RATE ?? 0.15`이며 0\~1 범위로 제한해야 하는데, 브라우저에서 실패율을 고정할 방법이 없고 0.15로 고정되어 있어 테스트 내부에서만 실패율을 바꿀 수 있다. 사용자가 실패를 확인할 수 있는 환경인지 확인한다

코드 수정은 하지 않고 개선점 리뷰만
```

### 후속 출력과 추가 검증

- 리뷰에서 세 지적을 재현·확인했다.
- `mockDb.ts`는 id와 stage만 확인해 손상된 Applicant를 통과시켰다.
- 빈 localStorage에서 강제 실패 PATCH가 ID 검증 중 seed를 저장했다.
- `VITE_MOCK_FAILURE_RATE`는 README에만 기록되고 실제 failure 판정에는 연결되지 않았다.
- 이 단계에서는 사용자 요청대로 코드를 수정하지 않았다.

### 후속 프롬프트 3 — 수동 확인과 회귀 검토

```go
`VITE_MOCK_FAILURE_RATE` `0`/`1`을 설정하고 dev server 재시작 후 브라우저 콘솔의 `fetch('/api/applicants')`가 각각 200/503을 반환하는지 확인했다
빈 저장소 PATCH 불변성, 저장 데이터 런타임 검증, 실패율 범위 제한을 구현했고, 해당 테스트로 회귀를 감지하고 있는지 확인 필요
```

### 후속 출력과 추가 검증

- 사용자 보고의 브라우저 수동 확인을 기록했다.
- 빈 저장소 실패 PATCH, 저장소 런타임 검증, 실패율 범위 제한 테스트가 각각의 회귀를 감지하는지 확인했다.
- 당시 환경값과 `shouldMockApiFail()`의 실제 연결은 자동 테스트로 완전히 보장되지 않는다는 공백을 확인했다.

### 후속 프롬프트 4 — 환경값 module reload 테스트

```go
`VITE_MOCK_FAILURE_RATE`를 바꾼 상태로 모듈을 다시 불러와 `shouldMockApiFail()` 결과까지 확인하는 테스트를 추가해
```

### 후속 출력과 추가 검증

- `VITE_MOCK_FAILURE_RATE=0/1`을 설정한 뒤 module cache를 비우고 `mockConfig`를 다시 import하는 테스트를 추가했다.
- 난수 0.5에서 `0`은 실패하지 않고 `1`은 실패하는 것을 확인했다.
- `npm run lint`, `npm run test`, `npm run build`, `git diff --check`를 실행했다.
- 최종 결과: lint 통과, 테스트 5 files / 35 tests 통과, build 통과. build는 500kB 초과 chunk 경고만 출력했다.

### 연결 커밋

- 메시지:

  ```
  feat(mock-api): 지원자 조회·단계 저장과 지연·실패·영속화 구현

  - MSW GET/PATCH와 localStorage 기반 240건 seed를 추가해 실제 fetch 경계를 유지
  - 실패를 저장 전에 판정하고, 최초 실패 PATCH도 저장소를 초기화하지 않도록 보완
  - 손상된 저장 데이터 복구와 VITE_MOCK_FAILURE_RATE 0~1 제어를 추가
  - AI 초안의 상대 MSW route가 Node에서 매칭되지 않아 origin wildcard route로 수정
  ```

- 해시: ab948cb
- AI 초안 수정 요약: Node MSW route 매칭, 저장소 런타임 검증, 최초 실패 PATCH 불변성, 환경 실패율 연결을 보완했다.

## [board-layout] 채용 단계 컬럼과 보드 기본 레이아웃 구현

### 목표 / 수용 기준

- 연결 요구사항: FR-01
- 이번 기능에서 완료한 범위:
  - `STAGES` 기반 5개 단계 컬럼과 페이지 헤더
  - 단계명·카운트 자리·heading/section 구조
  - 보드 영역 전용 가로 스크롤
  - 키보드 포커스 가능한 이름 있는 보드 영역
- 이번 기능에서 하지 않은 범위:
  - 지원자 조회, 카드 렌더링, 실제 카운트 계산
  - 검색·필터, 상세 보기, 단계 이동, 낙관적 업데이트
  - mock API·도메인 모델 수정, 새 라이브러리 추가, 커밋

### 프롬프트 1 — 최초 지시

```text
AGENTS.md, docs/PRD.md, docs/TECH\_SPEC.md,
docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md, PROMPTS.md와 현재 코드를 읽어라.

이번 작업 scope는 board-layout 하나뿐이다.
연결 요구사항은 FR-01이다.

완료 기준:

- 서류검토, 면접, 처우협의, 최종합격, 불합격의 5개 단계 컬럼을 정해진 순서로 표시한다.
- 각 컬럼은 단계명, 현재 표시 수의 자리, 의미 있는 heading/section 구조를 가진다.
- 화면이 좁을 때 페이지 전체가 아니라 보드 영역만 가로 스크롤된다.
- 페이지 헤더를 제공한다.
- 기존 mock-api의 stage 상수·메타데이터가 있으면 재사용한다.

이번 작업에서 하지 않을 것:

- 지원자 조회, 카드 렌더링, 실제 카운트 계산
- 검색·필터, 상세 보기, 단계 이동, 낙관적 업데이트
- 새 라이브러리 추가
- mock API·도메인 모델 수정
- 커밋 실행

편집 전에 다음을 출력해라.

1. 현재 코드에서 재사용할 부분
2. 생성·수정할 파일과 책임
3. 레이아웃·스크롤 동작 방식
4. 확인할 접근성·반응형 시나리오
5. 먼저 실패를 확인할 테스트 또는 재현 시나리오
6. 범위를 넘는 제안

그 뒤 이번 scope의 최소 구현만 수행해라.
완료 후 변경 파일, diff 요약, 실제 실행한 검증 명령과 결과,
수동 검증 항목, 알려진 한계를 보고하고 멈춰라.
PROMPTS.md를 수정하거나 커밋하지 마라.
```

### AI 출력 요지

- 기존 `STAGES`를 재사용해 정해진 순서의 5개 컬럼을 렌더링했다.
- 페이지 header와 각 단계의 `section`·`h2`·`0명` count 자리를 추가했다.
- 최소 너비 grid를 가로 overflow wrapper 안에 두어 좁은 화면에서는 보드만 스크롤되게 했다.
- 리뷰 후 보드 wrapper에 `role="region"`, `aria-label="채용 단계 보드"`, `tabIndex={0}`을 추가했다.
- 새 의존성·지원자 조회·카드·실제 카운트 계산은 추가하지 않았다.

### 프롬프트 2 — 미커밋 diff 리뷰

```text
현재 미커밋 diff를 읽기 전용으로 리뷰해라.
대상 scope는 board-layout이고 요구사항은 FR-01이다.

우선순위:

1. 다섯 단계의 누락·순서 오류
2. 보드 영역이 아닌 페이지 전체에 가로 스크롤이 생기는 문제
3. semantic HTML, heading/section 구조, 키보드 접근성 문제
4. 이후 card-list와 실제 카운트를 붙이기 어렵게 만드는 불필요한 결합
5. 불필요한 추상화, 의존성, 범위 밖 코드
6. 테스트가 통과해도 놓칠 수 있는 반례

각 지적은 아래 형식으로 작성해라.

- 심각도: blocker / major / minor
- 파일과 코드 위치
- 재현 시나리오
- 왜 문제인지
- 최소 수정안

추측은 추측이라고 표시하고, 스타일 취향만으로 지적하지 마라.
파일을 수정하지 마라.
```

### 리뷰 결과와 후속 프롬프트 3 — 수정 승인

```text
수정안 모두 승인. 코드 수정만
- scope는 board-layout 그대로다.
- 지원자 조회·카드·검색·단계 이동 기능을 추가하지 마라.
- 새 의존성을 추가하지 마라.
- 리뷰에서 확인되지 않은 리팩터링을 하지 마라.
- 수정 후 관련 테스트와 npm run lint, npm run test, npm run build를 실제 실행하고 결과를 보고한 뒤 멈춰라.
- 커밋하지 마라.
```

### 리뷰 / 검증

#### 1. 코드 정독·리뷰

- blocker·major는 발견하지 못했다.
- 보드 스크롤 wrapper가 키보드 포커스를 받지만 이름·역할이 없어 목적을 알기 어려운 minor를 발견했다.
- `role="region"`과 `aria-label="채용 단계 보드"`를 추가했다.
- 기존 테스트가 보드 전용 스크롤 wrapper와 내부 grid 구조를 보호하지 않는 minor를 발견했다.
- 보드 landmark와 `boardViewport` → `board` 구조를 확인하는 테스트를 추가했다.
- landmark 추가로 전체 `region` 수가 6개가 되자, 기존 테스트의 “모든 region은 컬럼” 가정을 `aria-labelledby="stage-*"` 컬럼만 선택하도록 보정했다.

#### 2. 자동 검증

- RED 확인:
  - 5개 stage column `region`이 없다는 이유로 focused 테스트가 실패했다.
  - 이름 있는 `채용 단계 보드` region이 없다는 이유로 후속 focused 테스트가 실패했다.
- 실제 실행 결과:
  - `npm run test -- src/App.test.tsx` 통과 — 1개 파일, 2개 테스트
  - `npm run lint` 통과
  - `npm run test` 통과 — 5개 파일, 36개 테스트
  - `npm run build` 통과
  - `git diff --check` 통과
- build는 500kB 초과 chunk 경고를 출력했다. 이번 scope에서는 code-splitting을 추가하지 않았다.

#### 3. 브라우저 자동 확인

- 360×800 viewport에서 다음을 확인했다.
  - 5개 단계 heading과 각 `0명` 자리
  - 각 section이 내부 heading으로 이름 연결됨
  - 보드 wrapper의 `tabindex="0"`
  - 보드 영역은 가로 스크롤 가능하고 페이지 전체는 수평 overflow가 없음
- 수동 브라우저 검증: 검증
- 콘솔 오류 여부: 검증

#### 4. 알려진 한계

- 카운트는 의도적으로 고정 `0명`이다.
- 실제 지원자 조회·단계별 카드·필터 결과 기반 count 계산은 후속 `card-list` scope에서 구현해야 한다.

### 연결 커밋

- 메시지:

  ```text
  feat(board-layout): 채용 단계 컬럼과 보드 기본 레이아웃 구현

  - STAGES 메타데이터를 재사용해 5개 단계 컬럼의 순서와 라벨을 일관되게 렌더링
  - 페이지 header와 section·heading·카운트 자리를 추가해 FR-01의 기본 구조를 구성
  - 최소 너비 grid를 보드 전용 가로 스크롤 영역에 배치하고 이름 있는 landmark를 추가
  - 컬럼 순서와 보드 viewport/grid 구조를 테스트로 보호
  ```

- 해시: `47a0fde`

## [card-list] 지원자 조회와 단계별 카드 표시 구현

### 목표 / 수용 기준

- 연결 요구사항: FR-02, FR-01의 컬럼 카운트 표시
- 완료 범위: GET 조회·TanStack Query cache, stage별 순수 그룹화, 카드 필수 정보·컬럼 카운트, 명시적 조회 재시도
- 제외 범위: PATCH·이동·낙관적 업데이트·필터·상세·카드 클릭·mock API/저장소 변경·새 라이브러리·커밋

### 프롬프트 1 — 최초 지시

```text
AGENTS.md와 docs/ASSIGNMENT.md, docs/PRD.md, docs/TECH\_SPEC.md,
docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md, DECISIONS.md, PROMPTS.md 및 최근 커밋과 현재 코드를 읽어라.

이번 작업 scope는 card-list 하나뿐이다.
연결 요구사항은 FR-02이며, FR-01의 컬럼 카운트 표시와 연결된다.

완료 기준:

- GET /api/applicants로 지원자 목록을 조회한다.
- 각 지원자는 자신의 현재 stage 컬럼에 정확히 한 번 표시된다.
- 카드에 이름, 직무, 지원일(YYYY.MM.DD), 현재 단계가 표시된다.
- 각 컬럼 카운트가 표시된 카드 수와 일치한다.
- 기존 STAGES와 Applicant 타입을 재사용한다.
- 단계별 그룹화처럼 핵심 변환이 필요하면 순수 함수로 두고 관련 테스트를 작성한다.

이번 작업에서 하지 않을 것:

- 단계 이동, PATCH 연결, 낙관적 업데이트, pending 처리
- 검색·직무 필터
- 상세 패널과 카드 클릭 동작
- 로딩·조회 오류·전체 빈 상태 UI
- mock API 계약·handler·seed·저장소 변경
- 범위 밖 리팩터링, 새 라이브러리, 커밋

편집 전에 다음을 출력해라.

1. 현재 코드에서 재사용할 부분
2. 생성·수정할 파일과 각각의 책임
3. 조회부터 컬럼·카드 렌더링까지의 데이터 흐름
4. 실패·경계 시나리오
5. 먼저 작성하거나 확인할 테스트
6. 요구사항을 넘는 제안과 필요성

계획 뒤 card-list 범위만 최소 구현하라.
완료 후 변경 파일, diff 요약, 실제 실행한 테스트와 npm run lint/test/build 결과,
수동 브라우저 검증 여부와 미검증 항목을 보고하고 멈춰라.
커밋하거나 PROMPTS.md의 리뷰/검증 사실을 추정해 작성하지 마라.
```

### 후속 프롬프트 2 — 미커밋 diff 리뷰

```text
현재 브랜치의 미커밋 diff를 리뷰해라. 파일은 수정하지 마라.

대상 scope는 card-list이고 연결 요구사항은 FR-02다.
AGENTS.md, PRD, TECH\_SPEC, IMPLEMENTATION\_AND\_COMMIT\_PLAN,
현재 코드와 최근 커밋을 먼저 읽어라.

우선순위:

1. 지원자 조회·단계별 배치·카운트의 요구 누락 또는 잘못된 해석
2. 카드의 이름·직무·지원일·현재 단계 불일치
3. API, mock 저장소, 단계 이동, 상세 보기 등 다음 scope의 선행 구현
4. 날짜 처리와 단계 그룹화의 경계 사례
5. semantic HTML·키보드 접근성·중첩 인터랙션 문제
6. 불필요한 추상화·의존성·미사용 코드
7. 테스트가 통과해도 놓치는 반례

각 지적은 아래 형식으로 작성해라.

- 심각도: blocker / major / minor
- 파일과 코드 위치
- 재현 시나리오
- 왜 문제인지
- 최소 수정안

문제가 없으면 요구사항별 확인 근거와 남은 미검증 항목을 구분해라.
추측은 추측이라고 표시하고, 스타일 취향만으로 지적하지 마라.
```

### 후속 프롬프트 3 — 조회 재시도 개선

```text
사용자가 명시적 재시도를 함으로써 목록 표시할 수 있도록 수정안대로 개선 후 재리뷰
```

### AI 출력 요지

- `useApplicantsQuery`로 `GET /api/applicants`를 TanStack Query cache에 연결했다.
- `groupApplicantsByStage`가 모든 `STAGES`를 초기화하고 지원자를 stage별로 한 번씩 배치한다.
- 기존 컬럼에서 카드와 실제 카운트를 렌더링하고, 이름·직무·`YYYY.MM.DD` 지원일·현재 단계를 표시했다.
- `StageColumn`, `ApplicantCard` JSX 시작 지점에 사용자 요청의 설명 주석을 추가했다.
- `retry: false`와 `다시 시도` 버튼의 `refetch()`를 추가했다.
- 새 라이브러리, PATCH·이동·상세·필터, mock API·저장소 변경은 추가하지 않았다.

### 리뷰 / 검증

#### 1. 코드 정독·리뷰

- 채택:
  - 기존 `STAGES`, `Applicant`, TanStack Query provider와 MSW GET handler를 재사용했다.
  - 그룹화를 순수 함수로 분리하고, 빈 stage와 지원자 단 한 번 배치를 테스트했다.
  - 카드 현재 단계는 배치된 컬럼의 label을 사용해 컬럼과 모순되지 않게 했다.
  - 사용자 요청에 따라 실제 컴포넌트 추출 대신 JSX 책임 주석만 추가했다.
- 수정:
  - ISO timestamp에 `replaceAll('-', '.')`만 적용하면 시간 부분이 남았다. `slice(0, 10)` 뒤 점 표기로 바꾸고 ISO fixture 회귀 테스트를 추가했다.
  - diff 리뷰에서 production query가 기본 자동 재시도를 상속한다는 major를 발견했다. PRD·TECH_SPEC의 `retry: 0` 기준에 맞춰 `retry: false`를 추가했다.
  - 사용자 지시에 따라 실패 후 자동 요청 없이 `다시 시도` 버튼을 눌러야 목록이 다시 조회되는 흐름을 구현·테스트했다.
  - 전역 화면 검색이 이전 렌더와 섞이는 것을 확인해 새 비동기 시나리오는 render container 안에서 조회하도록 보정했다.
  - `Object.fromEntries` 단언이 TypeScript build 오류를 일으켜 `STAGES` 순회 초기화로 교체했다.
- 기각:
  - 별도 `ApplicantCard`·`StageColumn` 파일, 추가 상태 라이브러리, mock API/저장소 수정, PATCH·이동·상세·필터: 이번 scope에 불필요하거나 범위 밖이다.
  - 조회 자동 재시도: 사용자의 명시적 재시도 기준과 충돌하므로 제거했다.

#### 2. 자동 검증

- RED 확인:
  - selector 모듈 부재, ISO timestamp 날짜 표기, 503 뒤 재시도 버튼 부재를 각각 재현했다.
- 실제 실행 결과:
  - `npm run test -- src/features/recruitment-board/model/applicantSelectors.test.ts src/App.test.tsx` 통과 — 2개 파일, 4개 테스트.
  - `npm run test -- src/App.test.tsx`에서 명시적 재시도 RED를 확인했다.
  - `npm run test -- src/App.test.tsx src/features/recruitment-board/model/applicantSelectors.test.ts` 통과 — 2개 파일, 5개 테스트.
  - `npm run lint` 통과.
  - `npm run test` 통과 — 6개 파일, 39개 테스트.
  - `npm run build` 통과.
  - `git diff --check` 통과.
- build는 500kB 초과 chunk 경고를 출력했다. 이번 scope에서는 code-splitting을 추가하지 않았다.

#### 3. 수동 검증

- 사용자 직접 수동 브라우저 검증 보고: 검증.
- 카드 클릭·상세 열기, 조회 실패 문구·접근 가능한 오류 안내, 로딩·전체 빈 상태: 검증 및 후속 scope.

#### 4. 알려진 한계

- `다시 시도` 버튼만 사용자 지시로 최소 추가했다. 조회 오류 설명과 전체 상태 UI는 `ui-states` scope에서 완성한다.
- 카드 본문 실행으로 상세를 여는 FR-02 수용 기준은 `detail-panel` scope에 남아 있다.
- 검색·직무 필터가 적용된 카운트 갱신은 `search-filter` scope에 남아 있다.

### 연결 커밋

- 메시지:

  ```text
  feat(card-list): 지원자 조회와 단계별 카드 표시 구현

  - GET 응답을 TanStack Query cache로 읽고 STAGES 기준 순수 그룹화로 컬럼별 카드를 렌더링
  - 기존 Applicant 타입과 단계 상수를 재사용해 API·카드·컬럼의 stage 계약을 일관되게 유지
  - AI 초안의 ISO 날짜 표기와 자동 조회 재시도를 수정하고, 불필요한 컴포넌트 분리·상태 라이브러리·범위 밖 기능은 기각
  ```

- 해시: `04911c5`

## [stage-move] 명시적 단계 변경과 mock API 저장

### 목표 / 수용 기준

- 연결 요구사항: FR-03
- 완료 범위: 현재 단계를 제외한 select, 이동 button, PATCH 요청, 성공 응답의 TanStack Query cache 병합, 실패 피드백, mock 저장소 영속성 및 성공 응답 전 화면 유지 테스트
- 제외 범위: 낙관적 업데이트·rollback, pending guard·동시 이동, 검색·필터·상세·전역 상태 UI, 새 라이브러리, 커밋

### 프롬프트 1 — 최초 지시

```text
mock-api·card-list 완료 확인 후
AGENTS.md와 docs/PRD.md, docs/TECH_SPEC.md,
docs/IMPLEMENTATION_AND_COMMIT_PLAN.md, DECISIONS.md, PROMPTS.md 및 현재 코드를 읽어라.

이번 작업 scope는 stage-move 하나뿐이다.
연결 요구사항은 FR-03이다.

완료 기준:
- 카드마다 현재 단계를 제외한 다른 단계를 선택할 수 있다.
- 선택한 단계로 이동 버튼을 실행할 수 있다.
- PATCH /api/applicants/:id/stage를 호출한다.
- API 성공 뒤 반환된 Applicant를 TanStack Query cache에 반영한다.
- 새로고침 뒤에도 성공한 이동 결과가 유지된다.
- 현재 단계 제출은 불가능하다.
- 실패 시 저장소는 변경되지 않고, 사용자가 인지할 수 있는 기본 피드백을 제공한다.

이번 작업에서 하지 않을 것:
- 낙관적 업데이트와 실패 롤백
- 동일 카드 pending guard 및 동시 이동 처리
- 검색·필터, 상세 패널, 로딩·오류·빈 상태 전반
- 범위 밖 리팩터링, 새 라이브러리 추가, 커밋

제약:
- Applicant 목록은 TanStack Query cache를 단일 진실 공급원으로 사용한다.
- 명시적 stage select와 이동 button을 사용한다.
- 현재 stage는 select 옵션에서 제외한다.
- 성공 전 화면 변경은 다음 optimistic-update scope에서 구현한다.
- 카드 상세 버튼과 이동 컨트롤을 중첩하지 않는다.
- 기존 mock API·도메인 타입·stage 상수를 재사용한다.
- 관련 없는 파일은 수정하지 않는다.

편집 전에 다음을 출력해라.
1. 재사용할 현재 코드
2. 수정·생성할 파일과 책임
3. 성공/실패 데이터 흐름
4. 현재 단계 제출, API 실패, 새로고침의 검증 시나리오
5. 먼저 실패를 확인할 테스트 또는 재현 시나리오
6. 범위를 넘는 제안

그 뒤 stage-move 범위만 최소 구현해라.
구현 후 변경 파일, diff 요약, 실제 실행한 명령과 결과, 수동 검증 항목,
알려진 한계를 보고하고 멈춰라. 커밋하지 마라.
```

### 후속 프롬프트 2 — 미커밋 diff 리뷰

```text
현재 브랜치의 미커밋 diff를 리뷰해라. 파일은 수정하지 마라.

대상 scope는 stage-move이고 연결 요구사항은 FR-03이다.

우선 확인할 사항:
1. PATCH /api/applicants/:id/stage 요청과 응답 병합이 정확한가
2. 현재 단계가 선택·제출될 수 없는가
3. 성공한 이동이 localStorage mock 저장소에 남아 새로고침 후 유지되는가
4. 실패 시 저장소가 변경되지 않는가
5. 성공 전 UI를 바꾸는 낙관적 업데이트가 섞이지 않았는가
6. TanStack Query cache 외에 지원자 목록 복제 상태가 생기지 않았는가
7. 카드 상세 컨트롤과 이동 컨트롤이 중첩되지 않았는가
8. 불필요한 의존성·추상화·범위 밖 변경이 없는가
9. 테스트가 통과해도 놓칠 반례가 있는가

각 지적은 아래 형식으로 작성해라.
- 심각도: blocker / major / minor
- 파일과 코드 위치
- 재현 시나리오
- 왜 문제인지
- 최소 수정안

지적할 문제가 없으면, 확인한 범위와 아직 검증하지 못한 범위를 구분해라.
```

### 후속 프롬프트 3 — 영속성과 비낙관적 이동 테스트 보강

```text
저장된 결과가 앱을 다시 열어도 남는가, 저장 성공 전에는 화면을 미리 바꾸지 않는가를 증명하는 테스트 보강이 필요하다
현재 stage-move 미커밋 diff는 유지하고, 테스트만 최소 보강해라.
파일 수정 전 변경 계획과 테스트 시나리오를 먼저 설명해라.

보완 목표는 두 가지다.

1. 실제 MSW PATCH handler와 localStorage를 사용하는 흐름에서:
   - 카드 이동 성공
   - 앱을 다시 렌더링하거나 새로고침과 같은 GET 재조회
   - 변경된 단계가 계속 보임
   을 확인하는 통합 테스트를 추가해라.

2. PATCH 응답을 지연시키는 테스트에서:
   - 이동 버튼 실행 직후 카드는 아직 기존 컬럼에 남아 있어야 한다.
   - PATCH 성공 응답 뒤에만 목표 컬럼으로 이동해야 한다.
   를 확인해라.

제약:
- optimistic update, rollback, pending guard, 새 라이브러리는 추가하지 마라.
- 실제 mock API handler와 TanStack Query cache를 사용해라.
- 테스트용 handler가 응답만 흉내 내고 localStorage를 우회하지 않게 해라.
- 기존 stage-move 범위 밖 리팩터링 금지.
- 구현 후 focused test, npm run lint, npm run test, npm run build 결과를 보고하고 멈춰라. 커밋하지 마라.
```

### AI 출력 요지

- 카드별 native select와 이동 form을 추가하고, 현재 단계는 option에서 제외했다.
- `PATCH /api/applicants/:id/stage` 성공 응답의 Applicant 한 건만 `['applicants']` Query cache에 병합했다.
- 실패 시 cache를 변경하지 않고 기본 `role="alert"` 피드백을 표시했다.
- 실제 MSW handler와 `localStorage`를 사용하는 재렌더링 영속성 테스트, 지연 PATCH 동안 기존 컬럼을 유지하는 테스트를 추가했다.

### 리뷰 / 검증

#### 1. 코드 정독·리뷰

- 유지:
  - 기존 mock API handler, Applicant 타입, STAGES, TanStack Query cache를 재사용했다.
  - 카드 목록 복제 state 없이 query 결과만 단계별로 렌더링했다.
- 기각:
  - `onMutate` 기반 낙관적 업데이트, rollback, pending guard, 동시 이동 제어, 새 라이브러리.
- 확인:
  - PATCH 성공 전에는 cache를 변경하지 않으며, 성공 콜백에서만 응답 엔티티를 병합한다.
  - 현재 단계는 select option에서 제외하고 submit handler도 방어한다.
  - 실제 handler의 실패는 저장 전 반환되므로 localStorage를 바꾸지 않는다.

#### 2. 자동 검증

- 최초 이동 UI 테스트는 이동 form이 없어 실패하는 것을 확인한 뒤 구현했다.
- 테스트 보강 첫 실행은 `getByRole(...).findByRole` 사용 오류와 정리 누락으로 실패했고, scoped query 호출과 테스트 후 정리로 수정했다.
- `npm run test -- src/App.test.tsx` 통과 — 8개 테스트.
- `npm run lint` 통과.
- `npm run test` 통과 — 6개 파일, 43개 테스트.
- `npm run build` 통과.
- `git diff --check` 통과.
- build는 500kB 초과 chunk 경고를 출력했으며, 이번 scope에서 code-splitting은 추가하지 않았다.

#### 3. 수동 검증

- 사용자 직접 수동 브라우저 검증 보고: 완료.

#### 4. 알려진 한계

- 현재 단계 외 모든 단계로의 이동을 허용한다. 다음 단계로만 제한하는 흐름은 확장·고도화 시 재검토한다.
- 성공 전 즉시 카드 이동, 실패 rollback, 동일 카드 pending guard와 동시 이동 처리는 `optimistic-update` scope에 남긴다.
- 카드 상세 버튼은 아직 없으며, 향후 추가돼도 이동 form과 중첩하지 않는다.

### 연결 커밋

- 메시지:

  ```text
  feat(stage-move): 명시적 단계 변경과 mock API 저장

  - PATCH 요청으로 변경 단계를 mock 저장소에 영속화
  - 성공 응답을 Query cache에 반영
  - 낙관적 업데이트와 경쟁 상태 처리는 다음 scope로 분리
  ```

- 해시: `938dcb9`
- AI 초안 수정 요약: 응답만 흉내 낸 PATCH 테스트를 실제 MSW handler·localStorage 재조회 테스트로 보강했다.

## [prompt-record-automation] PROMPTS 자동 기록과 해시 일괄 동기화

### 목표 / 수용 기준

- 구현·수정·검증 뒤 별도 사용자 명령 없이 현재 scope의 `PROMPTS.md` 기록을 작성한다.
- 기능 작업 중 이전 scope 기록과 해시는 수정하지 않는다.
- `[submission-review]`에서 이전 기능의 대기 중인 해시를 한 번에 동기화한다.
- 예정 제목과 exact scope에 맞는 커밋이 하나가 아니면 추측하지 않고 중단한다.
- 자동 커밋은 추가하지 않고 기존 사용자 diff 검토·커밋 승인 규칙을 유지한다.

### 프롬프트 1 — 자동 기록 병목 개선 검토

매번 구현 및 수정, 검증까지하고 나서 프롬프트 업데이트를 수동으로 해야 한다는 것이 고민. 병목을 만들고 비효율을 발생시킨다고 판단됨. 프롬프트 정리를 자동화하는 로직 및 훅을 추가했음에도 제대로 사용되고 있지 않다
개선 제안해줘. 코드 수정 금지

### 프롬프트 2 — 동일 요청 재전송

매번 구현 및 수정, 검증까지하고 나서 프롬프트 업데이트를 수동으로 해야 한다는 것이 고민. 병목을 만들고 비효율을 발생시킨다고 판단됨. 프롬프트 정리를 자동화하는 로직 및 훅을 추가했음에도 제대로 사용되고 있지 않다
개선 제안해줘. 코드 수정 금지

### 프롬프트 3 — 별도 명령 없는 흐름 확인

이 경우, 내가 직접 명령하지 않는 구조가 가능한지

### 프롬프트 4 — 이전 scope backfill BLOCK 개선

또한 자동화를 사용하지 않고 프롬프팅만 했을 때 이전 커밋 기록을 반영하지 않고
종종 이전 커밋 기록을 업데이트한 채로 신규 기능을 커밋하고자 하면 해당 기능과 관련이 없다고 커밋 BLOCK 당함
개선점 제안

### 프롬프트 5 — 커밋·해시 자동화 분리 검토

커밋 해시 업데이트 및 커밋 자동화는 별도로 진행할 수 없는지

### 프롬프트 6 — 지침 수정 요청

PROMPTS 자동작성 및 여러 해시를 마지막에 한번에 동기화하기 위해 지침 수정

### AI 출력 요지

- 기존 hook은 프롬프트와 세션 ID만 수집하고 `prompt-record` 실행을 시작하지 않아 별도 명령이 필요하다고 분석했다.
- 기존 `prompt-record`가 이전 기능 backfill과 현재 기능 기록을 함께 제안해 단일-scope 커밋 규칙과 충돌한다고 확인했다.
- 기능 검증 뒤 현재 scope 기록을 자동 적용하고, 이전 해시는 `[submission-review]`에서 한 번에 동기화하도록 지침을 변경했다.
- 같은 scope의 커밋이 여러 개 존재할 수 있어 예정 제목과 exact scope가 모두 일치하는 단일 커밋만 허용하도록 보강했다.

### 리뷰 / 검증

#### 1. 지침 정독

- 유지:
  - hook이 전달한 단일 `PROMPT_LOG_SESSION_ID`만 읽는 fail-closed 계약
  - 실제 프롬프트 원문, 실행한 검증, 사용자 보고만 기록하는 증거 기준
  - 전체 diff 사용자 검토와 명시적 커밋 승인
- 수정:
  - 별도 명령 없이 검증 완료 후 `prompt-record`를 실행하도록 `AGENTS.md` 완료 조건에 추가
  - 별도 preview 승인 단계를 제거하고 전체 기능 diff 검토로 통합
  - 이전 기능 즉시 backfill을 제거하고 현재 scope 섹션만 수정
  - 최종 hash sync를 `[submission-review]` 전용 모드로 분리
- 기각·재작성:
  - 신규 기능 커밋에 이전 scope 해시를 섞는 방식은 단일-scope 규칙과 충돌해 제거했다.
  - 최초 exact scope 단독 매칭은 기존 `prompt-workflow` 커밋이 여러 개라 모호해져, 예정 제목과 scope 동시 매칭으로 수정했다.
  - 자동 커밋은 사용자 승인 계약과 별도 범위이므로 추가하지 않았다.

#### 2. 자동 검증

- RED:
  - 기존 계약 테스트가 `Feature record mode` 부재로 실패했다.
  - scope 단독 매칭의 모호성을 발견한 뒤 `planned commit subject` 계약 부재로 추가 실패를 확인했다.
  - 기존 지침을 읽은 독립 시나리오는 별도 승인과 이전·현재 두 섹션 수정을 요구해 단일-scope 충돌을 재현했다.
- GREEN:
  - `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 4개 테스트 통과.
  - `node --check .agents/skills/prompt-record/scripts/read-prompt-log.mjs`: 통과.
  - `git diff --check`: 통과.
  - `npm run lint`: 통과.
  - `npm run test`: 7개 파일, 47개 테스트 통과.
  - `npm run build`: 통과. 500kB 초과 chunk 경고는 유지됐다.
- 독립 시나리오 재검증:
  - 별도 사용자 명령·승인 없이 현재 scope만 기록하고, 이전 해시는 `[submission-review]`까지 건드리지 않는다고 판단했다.
  - `quick_validate.py`는 로컬 Python의 `yaml` 모듈 부재로 실행하지 못했다. frontmatter와 필수 필드는 정독 및 계약 테스트로 확인했다.

#### 3. 수동 검증

- 브라우저 동작과 무관한 지침 변경이므로 브라우저 검증은 수행하지 않았다.
- 사용자 diff 검토: 프롬프트 자동화 관련 항목만 커밋·푸시하도록 승인.

#### 4. 최종 판단

- 자동 검증 기준: 수정 후 채택 제안.
- 사용자 최종 판단: `optimistic-update` 미커밋 변경을 제외한 자동화 관련 항목의 커밋·푸시 승인.
- 남은 한계: `[submission-review]` 커밋 자신의 해시는 같은 커밋에 기록할 수 없어 최종 일괄 동기화 대상에서 제외한다.

### 연결 커밋

- 메시지:

  ```text
  chore(prompt-record-automation): 프롬프트 자동 기록과 해시 일괄 동기화 정리

  - 검증 완료 시 현재 scope 기록을 별도 명령 없이 같은 diff에 반영
  - 이전 기능 backfill을 제거하고 submission-review에서 대기 해시를 일괄 동기화
  - 예정 제목과 scope의 단일 커밋만 허용하는 계약 테스트로 BLOCK 재발 방지
  ```

- 해시: `93108e1`
- AI 초안 수정 요약: scope 단독 해시 매칭을 예정 제목과 scope 동시 매칭으로 좁혀 반복 scope의 모호성을 제거했다.

## [optimistic-update] 즉시 단계 반영과 엔티티 단위 실패 롤백

### 목표 / 수용 기준

- 연결 요구사항: FR-04, FR-08
- 이번 기능에서 완료한 범위: TanStack Query cache 기반 낙관적 stage 변경, 대상 엔티티 단위 rollback·서버 응답 병합, 동일 ID synchronous pending guard, 다른 ID 병렬 이동, 접근 가능한 실패 알림과 관련 테스트
- 이번 기능에서 하지 않은 범위: Undo, 검색·필터, 상세 패널, 조회 상태 UI, 가상화·사전 성능 최적화, mutation 뒤 전체 refetch, 새 상태 관리 라이브러리, 커밋

### 프롬프트 1 — 최초 지시

```text
stage-move 완료 검증 후
AGENTS.md와 docs/PRD.md, docs/TECH_SPEC.md,
docs/IMPLEMENTATION_AND_COMMIT_PLAN.md, DECISIONS.md, PROMPTS.md 및 현재 코드를 읽어라.

이번 작업 scope는 optimistic-update 하나뿐이다.
연결 요구사항은 FR-04와 FR-08이다.

완료 기준:
- 단계 이동 직후 API 응답 전에도 카드가 목표 컬럼에 보인다.
- PATCH 실패 시 실패한 지원자 한 건만 이전 stage로 복원한다.
- PATCH 성공 시 서버가 반환한 Applicant를 TanStack Query cache에 병합한다.
- 동일 지원자의 이동 요청은 처리 중 추가 실행되지 않는다.
- 버튼 disabled만 믿지 않고 synchronous pending guard로 빠른 이중 실행도 차단한다.
- 서로 다른 지원자는 동시에 이동할 수 있다.
- 실패 메시지는 사용자가 인지할 수 있는 role="alert"로 제공한다.
- 전체 목록 snapshot rollback을 사용하지 않는다.
- 낙관적 성공, 실패 롤백, A 실패/B 성공, 동일 카드 중복 차단을 테스트한다.

이번 작업에서 하지 않을 것:
- Undo
- 검색·필터, 상세 패널, 조회 상태 UI
- 1,000건 가상화 또는 측정 전 성능 최적화
- mutation 완료 후 무조건 전체 목록 refetch
- 새 상태 관리 라이브러리, 범위 밖 리팩터링, 커밋

제약:
- 지원자 목록은 TanStack Query cache가 유일한 진실 공급원이다.
- onMutate에서 이전 전체 배열이 아니라 previousApplicant 한 건만 context에 저장한다.
- onError에서는 해당 지원자만 복원한다.
- onSuccess에서는 서버 응답 Applicant 한 건만 병합한다.
- onSettled에서 pending ref와 렌더링용 pending 상태에서 해당 ID만 제거한다.
- 동일 ID는 pending ref에 먼저 즉시 추가한 뒤 mutation을 실행한다.
- 다른 ID는 막지 않는다.
- 기존 stage-move의 명시적 select + 이동 button UI를 재사용한다.
- 관련 없는 파일은 수정하지 않는다.

편집 전에 다음을 출력해라.
1. 현재 코드에서 재사용할 query, mutation, API, 카드 이동 UI
2. 수정·생성할 파일과 각 책임
3. pending guard부터 onMutate/onError/onSuccess/onSettled까지의 알고리즘
4. API 실패 전 저장소 불변, A 실패/B 성공, 동일 카드 빠른 두 번 실행의 경계 시나리오
5. 먼저 실패를 확인할 테스트 계획
6. 범위를 넘는 제안과 제외 이유

그 뒤 optimistic-update 범위만 최소 구현해라.
구현 후 변경 파일, diff 요약, 실제 실행한 명령과 결과, 수동 검증 항목,
알려진 한계를 보고하고 멈춰라. 커밋하지 마라.
```

### 후속 프롬프트 2 — 미커밋 diff 리뷰

```text
현재 브랜치의 미커밋 diff를 리뷰해라. 파일은 수정하지 마라.

대상 scope는 optimistic-update이고 연결 요구사항은 FR-04, FR-08이다.

우선순위:
1. onMutate가 API 응답 전 대상 카드만 목표 stage로 바꾸는가
2. onError가 전체 목록이 아닌 previousApplicant 한 건만 복원하는가
3. A 실패가 B의 성공 또는 pending 상태를 덮지 않는가
4. 동일 카드의 빠른 두 번 실행이 PATCH 한 번으로 제한되는가
5. 다른 카드의 요청은 병렬로 가능한가
6. pending guard가 렌더링 전 이벤트에도 동작하는 synchronous ref 기반인가
7. onSuccess가 서버 응답을 병합하는가
8. onSettled가 실패·성공 모두에서 pending ID를 해제하는가
9. 실패 메시지가 role="alert"로 접근 가능한가
10. 무조건 refetch, 목록 복제 상태, 불필요한 의존성·추상화가 없는가
11. 테스트가 통과해도 놓칠 반례가 있는가

각 지적은 아래 형식으로 작성해라.
- 심각도: blocker / major / minor
- 파일과 코드 위치
- 재현 시나리오
- 왜 문제인지
- 최소 수정안

문제가 없으면, 확인한 범위와 아직 검증하지 못한 범위를 분리해라.
```

### 후속 프롬프트 3 — 리뷰 지적 수정

```text
방금 optimistic-update 리뷰에서 확인된 blocker와 major를 최소 수정안으로 수정해라.

이번 작업은 FR-04, FR-08 범위를 벗어나지 않는다.
Undo, 검색·필터, 상세 패널, 가상화, 전역 상태 라이브러리는 추가하지 마라.

수정 전에 각 지적의 원인과 최소 수정 파일을 짧게 제시해라.
수정 후 아래 검증을 실제로 실행하고 결과를 보고해라.

- 낙관적 이동 성공 테스트
- PATCH 실패 후 엔티티 단위 롤백 테스트
- A 실패/B 성공 동시 이동 테스트
- 동일 카드 빠른 두 번 실행 시 PATCH 1회 테스트
- 서로 다른 카드 동시 이동 테스트
- npm run lint
- npm run test
- npm run build

변경 파일, 수정한 지적, 실제 명령 결과, 남은 미검증 사항을 보고한 뒤 멈춰라.
커밋하지 마라.
```

### 후속 프롬프트 4 — 수동 브라우저 검증 항목

```text
optimistic-update 구현의 수동 브라우저 검증 항목만 정리해라.
파일은 수정하지 마라.

아래 각각에 대해 조작 순서와 기대 결과를 한 줄씩 작성해라.

- 지연된 PATCH 응답 전 카드가 목표 컬럼으로 즉시 이동함
- PATCH 강제 실패 후 해당 카드만 원래 컬럼으로 복원됨
- A는 실패, B는 성공할 때 B는 목표 컬럼에 남음
- 동일 카드 이동 버튼을 빠르게 두 번 실행해도 요청이 한 번만 발생함
- 서로 다른 두 카드는 동시에 이동 가능함
- pending 중 이동 컨트롤이 비활성화되고 처리 상태가 전달됨
- 실패 메시지가 화면과 스크린리더에 전달됨
- 성공 뒤 새로고침해 mock 저장소와 화면이 일치함

실제로 수행하지 않은 항목은 검증 완료로 표시하지 마라.
```

### 후속 프롬프트 5 — 수동 결과와 스테이징 요청

```text
브라우저 검증 항목 결과 안내

강제실패 '단계 이동을 저장하지 못했습니다.' 확인하였고\
PATCH 강제 실패 후 실패 알림을 확인했고, 최종적으로 카드는 원래 컬럼에 있었다. 즉시 목표 컬럼으로 이동했다가 복원되는 중간 프레임은 육안으로 분리해 확인하지 못했다.

A 실패/B 성공은 단계 저장 중 메세지 뜨고, 저장하지 못했다는 메세지 확인했다.

동일 카드 중복은 PATCH 요청 한번만 실행 확인하였다.

서로 다른 카드 병렬도 각각 독립적으로 이동하는 것을 확인했다.

pending UI, 실패알림, 성공 영속성까지 완료했다
```

### AI 출력 요지

- `useMoveApplicantStage` hook에 PATCH mutation lifecycle을 모아, `onMutate`에서 대상 Applicant만 즉시 stage 교체하고 `previousApplicant` 한 건만 context에 저장했다.
- `onError`와 `onSuccess`는 각각 이전 엔티티와 서버 응답 엔티티만 cache에 병합하며, 전체 배열 snapshot rollback이나 settled refetch를 추가하지 않았다.
- ref와 렌더링용 Set을 함께 써 같은 ID는 동기적으로 차단하고, 다른 ID는 독립적으로 pending 처리했다.
- 최초 테스트가 응답 전 상태와 A/B 응답 순서를 결정적으로 증명하지 못한다는 리뷰를 반영해, deferred PATCH 응답 기반 통합 테스트로 보강했다.

### 리뷰 / 검증

#### 1. 코드 정독·리뷰

- 유지:
  - 지원자 목록 원본은 `['applicants']` TanStack Query cache만 사용한다.
  - `replaceApplicant`와 `moveApplicantOptimistically`는 불변 순수 함수이며 대상 외 엔티티를 그대로 유지한다.
  - `move()`는 mutation 실행 전 `pendingIdsRef`에 ID를 즉시 넣어 렌더 이전의 중복 submit도 막는다.
- 수정:
  - 지연 시간만 사용해 성공을 확인하던 테스트를 deferred 응답으로 변경해, 응답 resolve 전에 목표 컬럼과 pending 상태를 확인했다.
  - A/B 테스트는 B를 pending으로 둔 다음 A 실패를 resolve하고, A만 복원되는지와 B의 pending·성공 상태를 순서대로 확인하도록 변경했다.
  - 성공·실패 모두 `onSettled` 뒤 form의 `aria-busy="false"`를 확인하도록 보강했다.
- 기각:
  - 전체 목록 snapshot rollback, 무조건 refetch, 요청 큐, Undo, 별도 전역 상태 라이브러리.

#### 2. 자동 검증

- RED:
  - `applicantCache` 모듈이 없는 상태와 기존 비낙관적 지연 기대 때문에 focused test가 실패하는 것을 확인했다.
  - 테스트 보강 중 fixture 이름과 selector 불일치로 focused test가 실패했으며, production 동작이 아닌 test selector를 정정했다.
- GREEN:
  - `npm run test -- src/features/recruitment-board/model/applicantCache.test.ts src/App.test.tsx`: 12개 테스트 통과.
  - `npm run test -- src/App.test.tsx`: 10개 테스트 통과.
  - 낙관적 성공, 실패 rollback, A 실패/B 성공, 동일 카드 중복 차단 focused test를 각각 실행해 모두 1개 테스트 통과.
  - `npm run lint`: 통과.
  - `npm run test`: 7개 파일, 47개 테스트 통과.
  - `npm run build`: 통과. 500kB 초과 chunk 경고는 유지됐다.
  - `git diff --check`: 통과.

#### 3. 수동 검증

- assistant 브라우저 검증:
  - 지원자 001 이동 직후 target form의 select/button disabled, `aria-busy="true"`, “단계를 저장하는 중입니다.” 문구를 확인했다.
  - 성공 뒤 새로고침 후 지원자 001이 목표 컬럼에 남아 localStorage mock 저장소와 화면이 일치함을 확인했다.
- 사용자 보고:
  - 강제 PATCH 실패 뒤 “단계 이동을 저장하지 못했습니다.” 알림과 최종 원래 컬럼 복귀를 확인했다. 즉시 목표 컬럼으로 이동했다가 복원되는 중간 프레임은 육안으로 분리하지 못했다.
  - A 실패/B 성공, 동일 카드 요청 1회, 서로 다른 두 카드의 독립 이동, pending UI, 실패 알림, 성공 영속성을 확인했다고 보고했다.

#### 4. 최종 판단

- 수정 후 채택 제안.
- 자동화로 확인한 범위: 낙관적 성공·실패 rollback, 결정적 A/B interleaving, 동일 ID guard, 단건 cache 병합, lint/test/build.
- 남은 위험: 브라우저에서 강제 실패 시 낙관적 이동과 rollback 사이의 중간 프레임은 사용자 육안으로 분리 검증되지 않았으며, 제어된 통합 테스트로 보완했다.

### 연결 커밋

- 메시지:

  ```text
  feat(optimistic-update): 즉시 단계 반영과 엔티티 단위 실패 롤백

  - Query cache에서 대상 지원자만 낙관적으로 변경
  - 실패 시 이전 지원자 엔티티만 복원해 동시 이동 결과 보호
  - synchronous pending guard로 동일 카드의 중복 이동 차단
  ```

- 해시: `153c66b`
- AI 초안 수정 요약: 응답 순서를 제어하는 통합 테스트로 낙관적 상태와 엔티티 rollback 경계를 실제로 검증했다.

## 기능 기록 템플릿

아래 블록을 기능마다 복사한다. 제출 전 빈 템플릿은 제거한다.

````md
## [search-filter] 이름 검색과 데이터 기반 직무 필터

### 목표 / 수용 기준

- 연결 요구사항: FR-05
- 이번 기능에서 완료할 범위:
  - 이름 부분 검색, 공백 무시, 영문 대소문자 무시
  - 현재 지원자 목록 기반 직무 옵션과 전체 옵션
  - 이름·직무 AND 필터, 초기화, 필터 결과 기준 컬럼 카드·카운트 갱신
  - 필터·직무 옵션·단계 그룹화 순수 함수 테스트
- 이번 기능에서 하지 않을 범위:
  - 서버 검색·페이지네이션·검색 인덱스
  - `useDeferredValue`, 가상화 등 측정 전 최적화
  - 상세 패널, 조회 오류·빈 상태, Undo, 전역 상태 라이브러리, 커밋

### 프롬프트 1 — 최초 지시

```text
`card-list`와 `optimistic-update` 개발진행 완료 및 안정된 것을 확인하고

AGENTS.md와 docs/PRD.md, docs/TECH\_SPEC.md,
docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md, DECISIONS.md, PROMPTS.md 및 현재 코드를 읽어라.

이번 작업 scope는 search-filter 하나뿐이다.
연결 요구사항은 FR-05다.

완료 기준:

- 이름 일부 문자열로 지원자를 검색할 수 있다.
- 검색어 앞뒤 공백은 무시한다.
- 영문 이름 검색은 대소문자를 구분하지 않는다.
- 현재 지원자 데이터에 존재하는 직무만 필터 옵션으로 제공한다.
- 전체 직무 옵션을 제공한다.
- 이름 검색과 직무 필터는 AND 조건으로 동작한다.
- 필터 결과에 따라 각 컬럼 카드와 카운트가 함께 갱신된다.
- 필터 초기화 액션이 있다.
- 필터 변경은 mock API나 localStorage 데이터를 바꾸지 않는다.
- 필터와 단계별 그룹화는 순수 함수로 분리하고 테스트한다.
- 기본 240건에서 입력이 끊기지 않도록 단순한 클라이언트 계산을 사용한다.

이번 작업에서 하지 않을 것:

- 서버 검색·페이지네이션·검색 인덱스
- useDeferredValue, 가상화 등 측정 전 성능 최적화
- 상세 패널과 조회 오류·빈 상태 전반
- Undo, 새 전역 상태 라이브러리, 범위 밖 리팩터링
- 커밋

제약:

- 지원자 원본 목록은 TanStack Query cache만 사용한다.
- 검색어와 직무 선택값은 RecruitmentBoard 수준의 로컬 UI state로 둔다.
- 필터링과 그룹화는 React 컴포넌트 밖 순수 함수로 둔다.
- STAGES와 ApplicantRole 등 기존 도메인 모델을 재사용한다.
- 직무 옵션은 현재 조회된 원본 목록에서 중복 없이 생성한다.
- 검색 조건은 nameQuery.trim().toLowerCase()와 동일한 이름 정규화 규칙을 사용한다.
- 기존 카드, 컬럼, 이동 기능을 중복 구현하지 않는다.
- 관련 없는 파일은 수정하지 않는다.

편집 전에 다음을 출력해라.

1. 재사용할 현재 query·board·column·도메인 코드
2. 수정·생성할 파일과 책임
3. 검색어와 직무 필터가 결과·컬럼 카운트로 이어지는 데이터 흐름
4. 공백, 대소문자, AND 조건, 초기화, 데이터 불변성의 경계 시나리오
5. 먼저 실패를 확인할 순수 함수 테스트 계획
6. 범위를 넘는 제안과 제외 이유

그 뒤 search-filter 범위만 최소 구현해라.
구현 후 변경 파일, diff 요약, 실제 실행한 명령과 결과, 수동 검증 항목,
알려진 한계를 보고하고 멈춰라. 커밋하지 마라.
```

### AI 출력 요지

- Query cache의 지원자 목록에서 이름·직무를 순수하게 필터링하고, 필터 결과를 기존 단계 그룹화에 전달했다.
- 현재 조회 데이터에서 중복 없는 직무 옵션을 생성하고, 검색어·직무 선택값은 보드의 로컬 state로만 유지했다.
- 기존 카드·컬럼·단계 이동을 재사용해 필터 결과에 따라 카드와 카운트가 함께 바뀌도록 했다.

### 리뷰 / 검증

#### 1. 코드 정독

- 유지: 지원자 원본은 TanStack Query cache만 사용하고, mock API와 `localStorage` 접근을 추가하지 않았다.
- 수정: 이름 정규화는 검색어와 지원자 이름 모두 `trim().toLowerCase()`로 처리했고, 직무는 `Set`으로 중복 제거했다.
- 기각: 서버 검색, 별도 전역 상태, 검색 인덱스, `useDeferredValue`, 가상화. 기본 240건에는 직접 필터·그룹화로 충분하다.

#### 2. 자동 검증

- RED 확인:
  - `filterApplicants` 부재 상태에서 공백·영문 대소문자 검색 테스트가 `undefined` 결과로 실패했다.
  - `getApplicantRoles` 부재 상태에서 데이터 기반 직무 옵션 테스트가 `undefined` 결과로 실패했다.
  - 툴바 부재 상태에서 통합 테스트가 `이름 검색` label을 찾지 못해 실패했다.
- 실행 명령:
  - `npm run test -- src/features/recruitment-board/model/applicantSelectors.test.ts`
  - `npm run test -- src/App.test.tsx`
  - `npm run lint`
  - `npm run test`
  - `npm run build`
  - `git diff --check`
- 실제 결과:
  - 순수 함수 테스트 3개 통과.
  - 앱 테스트 11개 통과.
  - 전체 Vitest 7개 파일, 50개 테스트 통과.
  - lint와 build 통과, `git diff --check` 통과.
  - build는 기존 500kB chunk 경고를 출력했다.

#### 3. 수동 검증

- 사용자 확인: 이름 부분 검색, 검색어 앞뒤 공백 무시, 직무 단독 필터, 이름·직무 AND 필터, 컬럼별 결과 수 갱신, 필터 초기화, 새로고침 뒤 저장된 단계 불변을 확인했다.
- 사용자 확인: 기본 240건에서 이름 입력 체감 성능, 검색 input·직무 select·초기화 button의 키보드 조작, 탭 순서와 시각적 포커스 표시에 문제 없음을 확인했다.
- 미검증: 현재 mock 성명에 영문 이름이 없어 영문 대소문자 무시 조건은 브라우저에서 수동 확인하지 못했다. 해당 조건은 자동 테스트 fixture로 검증했다.

#### 4. 최종 판단

- 수정 후 채택.
- 내가 최종 책임지고 확인한 범위: 부분 검색, 공백·영문 대소문자 정규화, 역할 AND 조건, 현재 데이터 기반 역할 중복 제거, 필터 결과의 컬럼 카드·카운트 갱신, 초기화, 순수 함수 입력 불변성.
- 미검증 또는 남은 위험: 영문 성명이 없는 현재 mock 데이터에서는 영문 대소문자 수동 검증을 할 수 없다. Must 기능이 모두 안정된 뒤 `mock-data-diversity` 독립 scope에서 영문 성명을 seed에 추가해 시연 범위를 보완한다.

### 후속 프롬프트 2 — 수정 또는 리뷰 요청

```text
승인
```

### 후속 출력과 추가 검증

- 변경 내용: 제시한 최소 설계에 따라 순수 선택 함수와 보드 로컬 필터 state를 구현했다.
- 추가로 발견한 문제: 초기 영문 검색 fixture가 한글 이름 목록과 맞지 않아 영어 이름 fixture로 보정했다.
- 최종 반영 내용: 영문 이름 기준 대소문자·공백 정규화와 UI 필터 결과 검증을 유지했다.

### 후속 프롬프트 3 — 리뷰 지적 보완

```text
최소 수정안으로 회귀 방어 보완하라.
```

### 후속 출력과 추가 검증

- 변경 내용: `filterApplicants`에 전달한 `source` 배열의 호출 전 snapshot을 보존해, 결과뿐 아니라 실제 입력 배열이 변경되지 않음을 검증했다.
- 사용자 수동 검증 반영: 240건 입력 체감 성능과 키보드 탭 순서·시각적 포커스 표시에 문제가 없다고 확인했다.
- 실행: `npm run test -- src/features/recruitment-board/model/applicantSelectors.test.ts`, `npm run lint`, `npm run test`, `npm run build`, `git diff --check`.
- 결과: 순수 함수 테스트 3개 및 전체 50개 테스트, lint, build, diff 검사 통과. build의 기존 500kB chunk 경고는 유지됐다.

### 연결 커밋

- 메시지:

  ```text
  feat(search-filter): 이름 검색과 데이터 기반 직무 필터

  - Query cache 원본 목록을 이름·직무 조건으로 순수 필터링
  - 현재 데이터 기반 직무 옵션과 필터 초기화 UI 추가
  - 서버 저장 상태를 변경하지 않는 로컬 UI 필터로 유지
  ```

- 해시: `bb3ab4b`
- AI 초안 수정 요약: 미검증 브라우저 성능 최적화 대신 240건 직접 계산과 자동 검증 범위만 유지했다.

## [detail-panel] 지원자 상세 다이얼로그 구현

### 목표 / 수용 기준

- 연결 요구사항: FR-06
- 이번 기능에서 완료할 범위:
  - 카드 본문의 상세 열기 button과 우측 sheet 스타일 native `<dialog>`
  - 지원자 상세 필드, 접근 가능한 제목·닫기 button, `showModal()` 호출
  - `close` 이벤트 기반 상태 동기화, trigger focus와 보드 스크롤 복귀
  - 상세 열기·닫기 자동 테스트
- 이번 기능에서 하지 않을 범위:
  - 상세 패널 내부 단계 이동, 모달·focus trap 라이브러리
  - 검색·필터·낙관적 업데이트·조회 상태 UI 변경, 반응형 재설계, 커밋

### 프롬프트 1 — 최초 지시

```text
AGENTS.md와 docs/PRD.md, docs/TECH\_SPEC.md,
docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md, DECISIONS.md, PROMPTS.md 및 현재 코드를 읽어라.

이번 작업 scope는 detail-panel 하나뿐이다.
연결 요구사항은 FR-06이다.

완료 기준:
\- 카드 본문의 상세 열기 컨트롤을 클릭하거나 키보드로 실행하면 우측 패널 형태의 모달이 열린다.
\- 네이티브 \<dialog>와 showModal()을 사용한다.
\- 상세 패널에는 이름, 직무, 지원일, 현재 단계, 이메일, 전화번호,
&#x20; 경력 연차, 주요 기술, 메모가 표시된다.
\- 패널에는 접근 가능한 제목과 닫기 버튼이 있다.
\- Esc로 닫을 수 있다.
\- 닫은 뒤 상세를 열었던 컨트롤로 포커스가 돌아간다.
\- 패널을 열고 닫아도 검색어, 직무 필터, 보드 스크롤 맥락이 유지된다.
\- 상세 열기 컨트롤과 단계 이동 form의 interactive 요소가 중첩되지 않는다.
\- 상세 열기·닫기 키보드 동작을 테스트한다.

이번 작업에서 하지 않을 것:
\- 상세 패널 안의 단계 이동
\- 새 모달 라이브러리·focus trap 라이브러리 추가
\- 검색·필터, 낙관적 업데이트, 조회 상태 UI 변경
\- 모바일 전용 반응형 재설계, 범위 밖 리팩터링
\- 커밋

제약:
\- 선택된 지원자 ID와 패널 열림 상태는 RecruitmentBoard 수준의 로컬 UI state로 관리한다.
\- 지원자 원본 목록은 TanStack Query cache를 재사용한다.
\- \<dialog>는 aria-labelledby로 제목과 연결한다.
\- 브라우저 기본 Esc 닫힘과 React 상태가 불일치하지 않게 close 이벤트를 처리한다.
\- 기존 카드의 stage 이동 form과 상세 열기 button을 구조적으로 분리한다.
\- 관련 없는 파일은 수정하지 않는다.

편집 전에 다음을 출력해라.
1\. 재사용할 카드·보드·지원자 모델 코드
2\. 수정·생성할 파일과 책임
3\. 상세 열기, dialog showModal, 닫기, focus restore의 상태 흐름
4\. Esc, 닫기 button, 키보드 실행, 중첩 interactive 요소, 맥락 보존의 경계 시나리오
5\. 먼저 실패를 확인할 테스트 계획
6\. 범위를 넘는 제안과 제외 이유

그 뒤 detail-panel 범위만 최소 구현해라.
구현 후 변경 파일, diff 요약, 실제 실행한 명령과 결과, 수동 검증 항목,
알려진 한계를 보고하고 멈춰라. 커밋하지 마라.
```

### AI 출력 요지

- Query cache의 지원자 원본에서 선택 ID를 찾고, 보드 로컬 state와 ref로 native `<dialog>` 열기·닫기·focus 복귀를 처리했다.
- 상세 button과 단계 이동 form을 형제 요소로 두고, dialog를 `aria-labelledby` 제목·닫기 button·모든 FR-06 상세 필드로 구성했다.
- 실제 브라우저에서 발견한 focus 복귀 시 보드 가로 스크롤 이동을 열기 전 위치 복원으로 보완했다.

### 리뷰 / 검증

#### 1. 코드 정독

- 유지: 지원자 원본은 TanStack Query cache만 사용했고, 검색어·직무 필터·이동 mutation에는 변경을 추가하지 않았다.
- 수정: `close` 이벤트 하나가 닫기 button과 브라우저 기본 Esc 닫힘을 모두 state 해제·trigger focus 복귀로 연결한다. 이미 열린 dialog에는 `showModal()`을 다시 호출하지 않는다.
- 기각: 별도 모달/focus trap 라이브러리, 패널 내부 단계 이동, 새 전역 상태와 반응형 재설계. native dialog와 보드 로컬 state로 현재 기준을 충족한다.

#### 2. 자동 검증

- RED 확인:
  - 상세 button 부재 상태에서 `김민지 상세 열기` button을 찾지 못해 실패했다.
  - 보드 scrollLeft 복원 로직 부재 상태에서 `30`이 `120`이어야 한다는 테스트가 실패했다.
- 실행 명령:
  - `npm run test -- src/App.test.tsx`
  - `git diff --check`
  - `npm run lint`
  - `npm run test`
  - `npm run build`
- 실제 결과:
  - 앱 테스트 14개 통과.
  - 전체 Vitest 7개 파일, 53개 테스트 통과.
  - lint, build, diff whitespace 검사 통과.
  - build는 기존 500kB chunk 경고를 출력했다.

#### 3. 수동 검증

- 로컬 Vite 앱에서 `지원자 006 상세 열기`를 클릭해 우측 dialog의 제목, 직무, 지원일, 단계, 이메일, 전화번호, 경력, 기술, 메모를 확인했다.
- 닫기 button 뒤 focus가 상세 trigger로 복귀하고, 적용한 `지원자 006` 검색어가 유지되는 것을 확인했다.
- 실제 브라우저에서 focus 복귀가 보드 가로 스크롤을 바꾸는 문제를 `112 → 30`으로 재현했다. 자동 테스트로 열기 전 scrollLeft 복원을 보호했다.
- 사용자 확인: 실제 브라우저에서 Enter/Space 상세 열기, Esc 닫기, 직무 필터 보존, 작은 viewport의 panel overflow를 검증했다.

#### 4. 최종 판단

- 수정 후 채택.
- 내가 최종 책임지고 확인한 범위: native dialog 열기, 상세 필드, 접근 가능한 제목, 닫기 button, close 이벤트 상태 동기화, focus 복귀, 필터와 보드 스크롤 위치 복원, 상세 button/form 구조 분리.
- 미검증 또는 남은 위험: browser-level 키보드 입력 자동화는 현재 Vitest/jsdom 범위에 없다. 실제 브라우저 동작은 사용자 확인으로 기록했다.

### 후속 프롬프트 2 — 미커밋 diff 리뷰

```text
현재 브랜치의 미커밋 diff를 리뷰해라. 파일은 수정하지 마라.

대상 scope는 detail-panel이고 연결 요구사항은 FR-06이다.

우선순위:
1\. 카드 상세 컨트롤이 클릭과 키보드 실행 모두로 dialog를 여는가
2\. \<dialog>와 showModal()을 사용하며 제목이 aria-labelledby로 연결되는가
3\. 요구된 모든 상세 필드가 올바른 지원자 데이터로 표시되는가
4\. 닫기 button과 Esc가 모두 동작하는가
5\. dialog의 close 이벤트와 React 상태가 일치하는가
6\. 닫은 뒤 trigger로 포커스가 복귀하는가
7\. 검색어, 직무 필터, 보드 스크롤이 열기·닫기 과정에서 바뀌지 않는가
8\. 상세 열기 button과 stage 이동 select/button/form이 중첩되지 않는가
9\. 불필요한 모달 의존성, 전역 상태, 범위 밖 변경이 없는가
10\. 테스트가 통과해도 놓칠 접근성 반례가 있는가

각 지적은 아래 형식으로 작성해라.
\- 심각도: blocker / major / minor
\- 파일과 코드 위치
\- 재현 시나리오
\- 왜 문제인지
\- 최소 수정안

문제가 없으면, 확인한 범위와 아직 검증하지 못한 범위를 분리해라.
```

### 후속 프롬프트 3 — 리뷰 지적 보완

```text
실제 브라우저의 Enter/Space·Esc 동작, 직무 필터 보존 자동 회귀, 작은 viewport에서 panel 외형의 overflow => 모두 실제 브라우저에서 검증 완료했고

방금 detail-panel 리뷰에서 확인된 major,minor만 수정해라.

이번 작업은 FR-06 범위를 벗어나지 않는다.
상세 패널 내부 단계 이동, 모달 라이브러리, 검색·필터 변경, 조회 상태 UI,
전역 상태 추가는 구현하지 마라.

수정 전에 각 지적의 원인과 최소 수정 파일을 짧게 제시해라.
수정 후 아래 검증을 실제로 실행하고 결과를 보고해라.

- 카드 상세 button 클릭으로 dialog 열기 테스트
- Enter 또는 Space 키보드 실행 테스트
- 모든 상세 필드 표시 테스트
- Esc 닫기 테스트
- 닫기 button 테스트
- 닫은 뒤 trigger focus 복귀 테스트
- npm run lint
- npm run test
- npm run build

변경 파일, 수정한 지적, 실제 명령 결과, 남은 미검증 사항을 보고한 뒤 멈춰라.
커밋하지 마라.
```

### 후속 출력과 추가 검증

- 수정: 검색어·직무 필터를 설정한 뒤 dialog를 열고 닫아도 두 값이 보존되는 자동 회귀 테스트를 추가했다.
- 수정: dialog에 `box-sizing: border-box`를 추가해 `100dvh`와 padding이 합쳐져 viewport를 넘지 않게 했다.
- 실행: `npm run test -- src/App.test.tsx`, `git diff --check`, `npm run lint`, `npm run test`, `npm run build`.
- 결과: 앱 테스트 15개, 전체 54개 테스트, lint, build, diff 검사가 통과했다. build의 기존 500kB chunk 경고는 유지됐다.

### 후속 프롬프트 4 — 패널 하단·배경 보드 스크롤 분석

```text
모두 정상작동 하나, 패널이 열린 채로 세로 스크롤 이동이 가능하며, 패널 하단 공백이 보여서 하얀색 배경으로 세로가 꽉 차지 않는다. 코드 분석 및 최소 수정안 알려줘
```

### 후속 프롬프트 5 — full-height sheet와 배경 스크롤 보완 확인

```text
상세 패널을 열면 배경 보드가 세로 스크롤되고 패널 하단이 viewport를 채우지 않는 문제를 확인하여
CSS Module 환경에서 body 스크롤 잠금 selector가 dialog의 hashed 클래스와 매칭되도록 :global(body):has(.detailDialog[open]) 형태로 보정
dialog를 우측 full-height sheet로 고정하기 위해 position: fixed, inset: 0 0 0 auto, height: 100dvh, max-height: none, background: #fff, overflow-y: auto를 적용
이 변경 과정에서 기존 border: 0이 빠져 native \<dialog>의 기본 3px border가 다시 보이는 것을 확인하여 border: 0을 다시 추가함
검증내용 확인 및 업데이트
```

### 후속 출력과 추가 검증

- 사용자 수정 확인: `:global(body):has(.detailDialog[open])`은 전역 body와 CSS Module의 해시된 `.detailDialog`를 함께 선택한다. dialog가 열린 동안 배경 보드의 세로 스크롤을 잠근다.
- 사용자 수정 확인: dialog에는 `position: fixed`, `inset: 0 0 0 auto`, `height: 100dvh`, `max-height: none`, 흰 배경, 내부 세로 스크롤, `border: 0`이 적용돼 우측 full-height sheet와 native border 제거를 처리한다.
- 자동 검증: `npm run lint`, `npm run test`, `npm run build`, `git diff --check`를 실행했다. lint와 diff 검사 통과, Vitest 7개 파일·54개 테스트 통과, production build 통과. build의 기존 500kB chunk 경고는 유지됐다.
- 수정: 우측 sheet의 `width`, `padding`, `box-shadow`를 복구했고 full-height·배경 스크롤 잠금·native border 제거 보정은 유지했다.

### 후속 프롬프트 6 — sheet 폭·여백·그림자 복구

```text
이전의 `width`, `padding`, `box-shadow` 복구
```

### 후속 출력과 추가 검증

- 수정: `.detailDialog`에 `width: min(30rem, 100%)`, `padding: 1.5rem`, `box-shadow: -0.5rem 0 1.5rem rgb(23 32 51 / 20%)`를 복구했다.
- 실행: `git diff --check`, `npm run lint`, `npm run test`, `npm run build`.
- 결과: lint와 diff 검사 통과, Vitest 7개 파일·54개 테스트 통과, production build 통과. build의 기존 500kB chunk 경고는 유지됐다.

### 연결 커밋

- 메시지:

  ```text
  feat(detail-panel): 지원자 상세 다이얼로그 제공

  - native dialog와 보드 로컬 선택 state로 상세 패널 추가
  - close 이벤트에서 trigger focus와 보드 스크롤 맥락 복원
  - 상세 필드와 닫기 동작 회귀 테스트 추가
  ```

- 해시: `969f517`
- AI 초안 수정 요약: focus 복귀만으로 충분하다는 초안을 기각하고, 실제 브라우저에서 재현한 가로 스크롤 변경까지 복원했다.

## [ui-states] 로딩·조회 오류·전체 및 필터 빈 상태

### 목표 / 수용 기준

- 연결 요구사항: FR-07
- 초기 로딩, 조회 오류, 전체 빈 상태, 검색 결과 빈 상태와 컬럼 빈 상태를 구분한다.
- 조회 오류는 기술 오류를 노출하지 않고 `role="alert"` 및 `refetch()` 재시도를 제공한다.
- 검색 결과 빈 상태의 초기화는 기존 필터 초기화 동작을 재사용한다.

### 프롬프트 1 — 최초 지시

AGENTS.md와 docs/PRD.md, docs/TECH\_SPEC.md,
docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md, DECISIONS.md, PROMPTS.md 및 현재 코드를 읽어라.

이번 작업 scope는 ui-states 하나뿐이다.
연결 요구사항은 FR-07이다.

완료 기준:

- 초기 조회 중에는 보드 영역과 유사한 최소 로딩 UI가 보인다.
- 로딩 UI에는 aria-busy="true"와
  "지원자 정보를 불러오는 중입니다." 문구가 있다.
- 조회 실패 시 기술 오류를 그대로 노출하지 않는 오류 설명과 다시 시도 button을 제공한다.
- 조회 오류는 role="alert"로 전달한다.
- 원본 지원자 목록이 0건이면 전체 빈 상태를 표시한다.
- 원본은 있지만 검색·필터 결과가 0건이면 별도의 검색 결과 빈 상태를 표시한다.
- 검색 결과 빈 상태에는 필터 초기화 button이 있다.
- 전체 빈 상태와 검색 결과 빈 상태의 문구가 다르다.
- 필터 결과 전체가 0건이 아니고 특정 stage만 비어 있으면 해당 컬럼에 짧은 빈 상태를 표시한다.
- retry 성공 후 정상 보드가 다시 보인다.
- 각 상태를 결정적으로 테스트한다.

이번 작업에서 하지 않을 것:

- 별도 skeleton 컴포넌트·애니메이션·toast 라이브러리
- API 계약, mock DB, 검색·필터 로직, 상세 패널 변경
- 새로운 전역 상태, 범위 밖 리팩터링
- 커밋

제약:

- 기존 useApplicantsQuery의 isPending, isError, data, refetch를 재사용한다.
- 상태 분기 순서는 isPending → isError → 원본 목록 0건 →
  필터 결과 0건 → 보드로 유지한다.
- retry는 refetch()만 호출한다.
- 로딩, 조회 오류, 전체 빈 상태, 검색 결과 빈 상태를 하나의 모호한 문구로 합치지 않는다.
- 검색 결과 빈 상태의 초기화는 기존 필터 초기화 함수를 재사용한다.
- 관련 없는 파일은 수정하지 않는다.

편집 전에 다음을 출력해라.

1. 재사용할 query 상태, 필터 상태, board·column 코드
2. 수정·생성할 파일과 책임
3. 다섯 상태 분기의 우선순위와 데이터 흐름
4. GET 실패, retry 성공, 원본 0건, 필터 결과 0건, 컬럼만 0건의 검증 시나리오
5. 먼저 실패를 확인할 테스트 계획
6. 범위를 넘는 제안과 제외 이유

그 뒤 ui-states 범위만 최소 구현해라.
구현 후 변경 파일, diff 요약, 실제 실행한 명령과 결과, 수동 검증 항목,
알려진 한계를 보고하고 멈춰라. 커밋하지 마라.

### AI 출력 요지

- `useApplicantsQuery`의 `isPending`, `isError`, `data`, `refetch`로 정해진 다섯 상태 분기를 `App`에 추가했다.
- 기존 툴바 초기화 로직을 `resetFilters`로 이름 붙여 검색 결과 빈 상태 버튼에도 재사용했다.
- 정상 보드에서만 stage별 결과가 0건일 때 짧은 빈 문구를 표시했다.
- MSW 응답을 이용해 로딩, 오류·재시도, 두 빈 상태, 컬럼 빈 상태를 결정적으로 테스트했다.

### 리뷰 / 검증

#### 1. 코드 정독

- 유지: Query cache와 기존 필터 selector를 그대로 사용하고 API·mock·상세 패널에는 손대지 않았다.
- 수정: 기존 보드 전제 테스트는 초기 로딩 UI가 먼저 보이는 새 흐름에 맞춰 정상 보드를 기다리도록 보정했다.
- 기각: 별도 skeleton 컴포넌트·애니메이션·toast·전역 상태는 FR-07에 필요하지 않아 추가하지 않았다.

#### 2. 자동 검증

- RED: `npm run test -- src/App.test.tsx` 실행 결과, 새 UI 상태 테스트 5개가 기능 부재로 실패했다.
- GREEN: 같은 명령 실행 결과, `src/App.test.tsx` 20개 테스트가 통과했다.
- 실행: `git diff --check`, `npm run lint`, `npm run test`, `npm run build`.
- 실제 결과: diff whitespace 오류 없음, lint 통과, Vitest 7개 파일·59개 테스트 통과, production build 통과.
- build 경고: 기존 500kB 초과 chunk 경고가 유지되며 이번 scope에서는 변경하지 않았다.

#### 3. 수동 검증

- 사용자 완료 보고:
  - 초기 로딩 문구와 `aria-busy` 표시
  - GET 실패 오류 설명과 다시 시도
  - 재시도 성공 뒤 정상 보드 복귀
  - 원본 0건 전체 빈 상태
  - 검색·직무 조건 0건 검색 결과 빈 상태와 필터 초기화
  - 특정 stage의 컬럼 빈 상태
  - 오류·전체 빈·검색 결과 빈 문구 구분
  - retry와 필터 초기화의 키보드 실행

#### 4. 최종 판단

- 수정 후 채택: FR-07의 로딩, 조회 오류·재시도, 전체/검색 결과 빈 상태, 컬럼 빈 상태를 자동 테스트로 확인했다.
- 남은 위험: build의 기존 500kB 초과 chunk 경고는 이번 scope에서 변경하지 않았다.

### 연결 커밋

- 메시지:

  ```text
  feat(ui-states): 로딩·조회 오류·빈 상태 처리

  - query 상태 우선순위에 따라 로딩과 조회 오류를 구분
  - 전체 데이터 없음과 필터 결과 없음을 별도 UI로 제공
  - retry와 필터 초기화로 정상 보드 복귀 지원
  ```

- 해시: `9caa7da`
- AI 초안 수정 요약: 초기 상태에서도 빈 보드를 렌더링하던 기존 흐름을 상태 우선순위 분기로 교체했다.

## [a11y-live-status] 단계 이동 라이브 상태 메시지

### 목표 / 수용 기준

- 연결 요구사항: FR-04, FR-11
- 진행·성공 메시지를 polite live region으로, 실패 메시지를 rollback 사실을 포함한 alert로 전달한다.
- A 실패 뒤 B 성공에도 실패 alert와 성공 status가 각각 유지된다.
- 기존 Query cache 기반 낙관적 업데이트·엔티티 단위 rollback·동일 ID synchronous pending guard를 변경하지 않는다.

### 프롬프트 1 — 최초 지시

```text
이번 작업 scope는 fix(a11y-live-status) 하나뿐이다.
연결 요구사항은 FR-04와 FR-11이다.

현재 문제:

- 진행 중 문구가 일반 p여서 라이브 리전이 아니다.
- 성공 메시지가 없다.
- 지원자 A의 이동 실패 후 지원자 B가 성공하면, B의 onSuccess가 A의 실패 alert를 지운다.

완료 기준:

- 이동 진행 문구가 role="status" 또는 동등한 polite live region으로 전달된다.
- 성공한 이동은 지원자 이름과 목표 단계가 포함된 성공 메시지로 전달된다.
- 실패 메시지는 role="alert"이며 “이전 상태로 복원” 사실을 포함한다.
- A 실패 뒤 B 성공에도 A의 실패 alert는 유지된다.
- 성공 메시지와 실패 메시지는 별도 상태로 관리한다.
- 기존 낙관적 업데이트, 단건 rollback, 동일 ID synchronous guard, 다른 ID 병렬 이동을 바꾸지 않는다.
- 새 라이브러리, toast 시스템, 전역 상태, 자동 소멸 타이머는 추가하지 않는다.
- 관련 테스트와 PROMPTS.md의 현재 scope 기록을 같은 diff에 포함한다.
- 커밋하지 않는다.
```

### 프롬프트 2 — 미커밋 diff 리뷰와 보완

```text
현재 브랜치의 미커밋 diff를 리뷰해라. 파일은 수정하지 마라.

대상 scope는 fix(a11y-live-status)이고 연결 요구사항은 FR-04, FR-11이다.

우선순위:

1. 진행·성공 메시지가 role="status" 또는 aria-live="polite"로 전달되는가
2. 실패 메시지가 role="alert"이며 rollback 사실을 알리는가
3. A 실패 후 B 성공이 A의 실패 alert를 지우지 않는가
4. 성공·실패 상태가 서로 다른 이동 요청에서도 독립적인가
5. 기존 entity 단위 rollback과 동일 ID synchronous guard가 유지되는가
6. 중첩 interactive 요소, 이름 없는 컨트롤, 색상만 의존한 pending 표시가 없는가
7. toast 라이브러리·전역 상태·타이머 같은 불필요한 확장이 없는가
8. 테스트가 통과해도 놓치는 경쟁 상태 반례가 있는가

방금 fix(a11y-live-status) 리뷰에서 확인된 minor를 최소 수정해라.
```

### AI 출력 요지

- 이동 mutation의 cache·rollback·pending guard는 유지하고, 성공·실패 결과를 App의 별도 로컬 state로 전달했다.
- pending과 success는 `role="status"`, 실패는 `role="alert"`로 렌더링했다. 실패 문구에는 이전 상태 복원 사실을 명시했다.
- A 실패 뒤 B 성공 시 alert 유지와 B의 success status가 동시에 보이는 회귀 assertion을 추가했다.

### 리뷰 / 검증

#### 1. 코드 정독·리뷰

- 원인: 기존 `useMoveApplicantStage`의 단일 `moveError`를 `onSuccess`가 비워, 다른 지원자의 성공이 실패 alert를 지웠다.
- 수정: error state와 success state를 App에서 분리했다. 성공 콜백은 error state를 건드리지 않는다.
- 유지: `previousApplicant` 한 건만 `replaceApplicant`로 복원하고, `pendingIdsRef`의 동기 guard와 카드별 `aria-busy`·disabled를 보존했다.
- 리뷰 보완: A 실패·B 성공 테스트가 alert만 확인하던 빈틈을 발견해 B의 `role="status"`도 확인하도록 보강했다.
- 기각: toast 라이브러리, 전역 상태, 자동 소멸 타이머, rollback/guard 재설계는 요구사항에 필요하지 않아 추가하지 않았다.

#### 2. 자동 검증

- RED: `npm run test -- src/App.test.tsx`에서 success status 부재, pending의 status 부재, rollback 문구 부재, A 실패 alert 유지 미검증 조건으로 4개 테스트 실패를 확인했다.
- focused 실행:
  - A 실패 → B 성공 후 alert와 success status: 통과
  - 성공 status: 통과
  - pending live region: 통과
  - 동일 ID 중복 차단: 통과
- 전체 실행:
  - `git diff --check`: 통과
  - `npm run lint`: 통과
  - `npm run test`: Vitest 7개 파일, 59개 테스트 통과
  - `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.

#### 3. 수동 검증

- 사용자 완료 검증: `docs/LOCAL_BROWSER_TESTING.md` 절차로 다음을 실제 브라우저에서 확인했다.
  - 키보드 상세 열기·닫기와 키보드 단계 이동
  - pending status, select/button disabled, form의 `aria-busy="true"`
  - 강제 성공 status와 강제 실패 rollback alert·카드 위치 복원
  - A 실패 뒤 B 성공에도 A alert 유지
  - 같은 카드 빠른 두 번 실행 차단과 서로 다른 카드 동시 이동
- VoiceOver를 켠 상태에서 pending status가 안내되는 것도 확인했다.

#### 4. 최종 판단

- 수정 후 채택: 진행·성공·실패 메시지의 라이브 리전 역할, rollback 안내, A 실패/B 성공 동시 메시지 보존을 자동 테스트로 확인했다.
- 남은 위험: 동시 pending 카드가 여러 개이면 여러 status region이 생성된다. 이번 scope는 카드별 병렬 이동 허용 계약을 유지한다.

### 연결 커밋

- 메시지:

  ```text
  fix(a11y-live-status): 이동 상태 알림 접근성 보완

  - 진행·성공·실패 상태를 라이브 리전으로 전달
  - 성공 요청이 다른 카드의 실패 alert를 지우지 않도록 상태 분리
  - A 실패/B 성공 경쟁 상태 회귀 테스트 추가
  ```

- 해시: `8b25cc8`

## [submission-review] 제출 전 프롬프트 기록 정합성 검토

### 목표 / 수용 기준

- 연결 근거: 과제 §5~7, PRD §3.2, 구현·커밋 계획 Commit 12
- 이전 feature section의 `최종 동기화 대기` 해시를 실제 단일 커밋과 동기화한다.
- 제출용 빈 기능 템플릿을 제거한다.
- 구현 코드·과거 feature의 검증 주장·README·DECISIONS는 변경하지 않는다.

### 프롬프트 1 — 제출 전 요청

```text
프롬프트 문서 정합성 작업 후 커밋,푸시
```

### AI 출력 요지

- `PROMPTS.md`의 pending record 다섯 개를 조사하고, 각 scope와 예정 subject가 모두 일치하는 HEAD 도달 가능 커밋 하나를 확인했다.
- 확인한 실제 커밋 메시지와 short hash로 record를 치환하고 제출 전 제거 대상으로 표시된 빈 템플릿을 삭제했다.

### 리뷰 / 검증

#### 1. 문서 정독

- 채택: `prompt-record-automation`, `optimistic-update`, `search-filter`, `detail-panel`, `ui-states`의 planned subject와 scope가 각각 하나의 실제 커밋에만 대응함을 확인했다.
- 기각: 이미 커밋된 feature의 코드·검증 서술·README·DECISIONS를 이 문서 정합성 scope에서 수정하지 않았다.

#### 2. 자동 검증

- `read-prompt-log.mjs`로 이 세션의 실제 사용자 요청을 읽었다.
- `git log`와 `git show -s --format=%B`로 각 연결 커밋의 subject·본문을 확인했다.
- `git diff --check`, `npm run lint`, `npm run test`, `npm run build`를 실행했다. diff whitespace 오류 없음, lint 통과, Vitest 7개 파일·59개 테스트 통과, production build 통과를 확인했다. build의 기존 500kB 초과 chunk 경고는 유지됐다.

#### 3. 수동 검증

- 미수행: 문서·Git 메타데이터 정합성 범위라 브라우저 조작은 필요하지 않다.

#### 4. 최종 판단

- 수정 후 채택. 이전 pending hash와 빈 템플릿을 정리했으며, 이 `[submission-review]` 커밋 자신의 해시는 같은 커밋에 기록할 수 없으므로 의도적으로 동기화 대상에서 제외한다.

### 연결 커밋

- 메시지:

  ```text
  docs(submission-review): 프롬프트 기록 정합성 동기화

  - 이전 feature record의 실제 커밋 메시지와 해시를 일괄 반영
  - 제출용 빈 feature 템플릿을 제거
  ```

- 해시: `4c05c42`
- AI 초안 수정 요약: 코드 변경 없이 scope·subject·커밋 본문이 모두 일치하는 기록만 동기화했다.

## [prompt-record-validation-order] 사용자 검증 이후 기록·스테이징

### 목표 / 수용 기준

- 자동 검증과 unstaged diff 보고 뒤 사용자 검증을 먼저 받는다.
- 사용자 검증에서 수정이 필요하면 기록·스테이징하지 않고 구현과 자동 검증으로 돌아간다.
- 사용자 검증 결과 또는 미검증 범위의 명시적 수용 뒤에만 `prompt-record`를 실행하고 현재 scope를 stage한다.
- 이전 scope와 pending hash는 변경하지 않는다.

### 프롬프트 1 — 순서 개선 제안

```text
순서가 잘못된 거 같아. 개선까지 완료하고 스테이지된 변경사항 확인하기 전에 사용자의 검증을 받고 그 내용을 반영하여 프롬프트 업데이트가 이루어져야 하는데
오히려 블로킹 원인이 되고 있는 것 같다 지금은. 어떻게 개선하면 좋을지 제안만. 코드수정은 하지마
```

### 프롬프트 2 — 최소 변경 적용

```text
최소 지침 변경안 반영
```

### AI 출력 요지

- 자동 검증 뒤 `PROMPTS.md`를 먼저 쓰던 흐름을 사용자 검증 대기 단계와 분리했다.
- 사용자 검증에서 코드 변경이 생기면 기록하지 않고 자동 검증과 unstaged 후보 보고를 반복하도록 했다.
- 사용자 검증 또는 미검증 범위 수용 뒤에만 기록·스테이징하도록 프로젝트 지침, `prompt-record` skill, 구현·커밋 계획을 같은 순서로 맞췄다.
- 지침의 핵심 순서를 계약 테스트로 고정하고, 이미 제거된 빈 템플릿 형식에 의존하던 낡은 assertion을 제거했다.

### 리뷰 / 검증

#### 1. 지침 정독

- 원인: 기존 지침은 구현과 자동 검증 직후 completion report 전에 `prompt-record`를 실행해 사용자 검증 결과가 들어갈 자리가 없었다.
- 수정: `자동 검증 → unstaged 후보 보고 → 사용자 검증 → prompt-record → stage → 커밋 승인` 순서로 통일했다.
- 유지: 현재 scope만 기록하고 이전 scope의 pending hash는 `[submission-review]`에서만 일괄 동기화하는 계약을 보존했다.
- 기각: 별도 훅이나 새 자동화 계층은 추가하지 않았다. 기존 지침과 skill trigger 수정만으로 해결했다.

#### 2. 자동 검증

- RED: 새 순서 계약 테스트에서 기존 `before the completion report` trigger와 충돌해 실패함을 확인했다.
- focused: `node --test .agents/skills/prompt-record/prompt-record.test.mjs` — 5개 테스트 통과.
- `git diff --check`: 통과.
- `npm run lint`: 통과.
- `npm run test`: Vitest 7개 파일, 59개 테스트 통과.
- `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.

#### 3. 수동 검증

- 미검증 범위 수용: 사용자가 unstaged 후보 보고 뒤 해당 지침 및 자동화 변경사항의 커밋·푸시를 요청했다.
- 브라우저 미수행: 애플리케이션 실행 동작을 바꾸지 않는 지침·계약 테스트 변경이다.

#### 4. 최종 판단

- 채택: 사용자 검증이 기록과 스테이징보다 앞서며, 수정 발생 시 검증 단계로 되돌아가는 순서를 문서와 테스트에 반영했다.
- 남은 제한: 사용자 검증 결과가 제공되지 않은 경우 자동으로 검증 사실을 만들지 않고 명시적 미검증 수용이 필요하다.

### 연결 커밋

- 메시지:

  ```text
  chore(prompt-record-validation-order): 사용자 검증 게이트 순서 정리

  - 사용자 검증을 PROMPTS 기록과 staging 앞에 배치
  - 검증 수정 발생 시 자동 검증과 후보 보고를 반복
  - 기록 순서 계약 테스트 추가
  ```

- 해시: `6dcaac7`

## [decision-a11y] 단계 이동 라이브 상태 판단 기록

### 목표 / 수용 기준

- 연결 요구사항: FR-11
- native live region으로 진행·성공·실패를 처리한 판단과 A 실패 뒤 B 성공 반례를 `DECISIONS.md`에 기록한다.
- 실제 사용자 검증으로 이미 기록된 범위만 완료로 옮기고, 확인되지 않은 보조기술 동작은 미검증으로 남긴다.
- 앱 코드, 테스트, README는 수정하지 않는다.

### 프롬프트 1 — 접근성 판단 문서화

```text
AGENTS.md, docs/ASSIGNMENT.md, docs/PRD.md, docs/TECH\_SPEC.md,
docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md, DECISIONS.md, PROMPTS.md,
README.md, 현재 코드와 최근 git log를 읽어라.

P0 fix(a11y-live-status)의 사용자 검증 결과가 기록돼 있다고 가정한다.
이번 작업 scope는 docs(decision-a11y) 하나뿐이다.

연결 요구사항은 FR-11이다.

완료 기준:

- DECISIONS.md에 이동 진행·성공·실패 상태를 native live region으로 처리한 판단을 기록한다.
- 성공과 실패 메시지를 분리한 이유를 A 실패 뒤 B 성공 반례와 연결한다.
- 새 toast 라이브러리, 전역 상태, 자동 닫힘 타이머를 기각한 이유를 기록한다.
- Undo와 1,000건 가상화의 기존 미완료 판단은 바꾸지 않는다.
- 실제 사용자 검증 범위만 완료로 기록하고, 미확인 범위는 미검증으로 남긴다.

이번 작업에서 하지 않을 것:

- 앱 코드, 테스트, README 수정
- 검증되지 않은 수동 브라우저 결과 작성
- PROMPTS.md 기록 또는 staging
- 커밋

편집 전에 다음을 출력해라.

1. 재사용할 기존 D-002, D-005, D-006, D-007 판단
2. 수정할 파일과 책임
3. FR-11과 A 실패/B 성공 반례의 연결
4. 기록하면 안 되는 검증 주장
5. 검증 계획
6. 범위 밖 제안과 제외 이유

그 뒤 DECISIONS.md만 최소 수정해라.
npm run lint, npm run test, npm run build, git diff --check를 실제 실행하고,
unstaged diff 요약·실제 결과·사용자가 확인할 문서 항목을 보고한 뒤 기다려라.
```

### AI 출력 요지

- D-002, D-005, D-006, D-007을 전제로 D-010을 추가했다.
- 진행·성공은 `role="status"`, 실패는 rollback 사실을 포함한 `role="alert"`로 기록하고, 성공·실패 상태를 분리해 A 실패 뒤 B 성공에도 A alert가 남는 이유를 설명했다.
- toast 라이브러리, 전역 상태, 자동 닫힘 타이머는 각각 새 의존성·상태 소유권·시간 상태를 더하므로 기각했다.

### 리뷰 / 검증

#### 1. 문서 정독

- 채택: D-002의 키보드 가능한 명시적 이동, D-005·D-007의 카드별 병렬 이동과 엔티티 rollback을 D-010의 근거로 재사용했다.
- 유지: D-006의 Undo와 1,000건 가상화 미완료 판단을 바꾸지 않았다.
- 기각: 앱 코드, 테스트, README, toast 라이브러리, 전역 상태, 자동 닫힘 타이머.

#### 2. 자동 검증

- `npm run lint`: 통과.
- `npm run test`: Vitest 7개 파일, 59개 테스트 통과.
- `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.
- `git diff --check`: 통과.

#### 3. 수동 검증

- 이 문서 scope에서는 브라우저 조작을 수행하지 않았다.
- D-010의 완료 범위에는 기존 `fix(a11y-live-status)` 기록의 사용자 검증만 옮겼다. VoiceOver의 성공·실패 및 여러 카드 동시 pending 안내 순서는 미검증으로 남겼다.

#### 4. 최종 판단

- 사용자 확인: D-010의 완료·미검증 경계를 확인한 뒤 커밋·push를 요청했다.
- 채택: 실제 확인 범위를 넓히지 않고 native live region 선택과 반례를 기록했다.

### 연결 커밋

- 메시지:

  ```text
  docs(decision-a11y): 라이브 상태 알림 판단 기록

  - FR-11 이동 상태를 native live region으로 처리한 이유를 기록
  - A 실패 뒤 B 성공에도 실패 안내를 보존하는 상태 분리 근거를 명시
  ```

- 해시: `faa0bbb`

## [stage-transition-policy] 단방향 단계 전이 정책

### 목표 / 수용 기준

- 연결 요구사항: FR-03; FR-04와 FR-08 회귀 보호
- 일반 채용담당자 UI와 mock API가 하나의 순수 전이 정책을 사용한다.
- 유효하지 않은 stage는 기존 `400 INVALID_STAGE`를 유지하고, 현재 단계에서 허용되지 않은 유효 stage는 저장 없이 `409 INVALID_TRANSITION`으로 거부한다.
- `HIRED`와 `REJECTED`는 이동 form 없이 종료 상태 문구를 표시한다.

### 프롬프트 1 — 단방향 전이 정책 구현

```text
AGENTS.md와 다음 문서를 지정된 순서로 읽어라.

1. docs/ASSIGNMENT.md
2. docs/PRD.md
3. docs/TECH\_SPEC.md
4. docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md
5. PROMPTS.md의 현재 stage-transition-policy 섹션
6. 관련 최근 커밋과 현재 코드

이번 작업 scope는 stage-transition-policy 하나뿐이다.
연결 요구사항은 FR-03이며, FR-04와 FR-08의 기존 동작이 깨지지 않아야 한다.

변경 배경:
현재 문서와 UI는 현재 단계를 제외한 모든 단계로 이동할 수 있게 한다.
향후 단계 변경이 지원자 알림과 연결될 수 있다는 운영 가정에서는
이전 단계 복귀나 임의 단계 건너뛰기가 외부 상태와 불일치를 만들 수 있다.
따라서 일반 채용담당자 UI에서는 단방향 상태 전이만 허용한다.

확정할 전이 정책:

- DOCUMENT\_REVIEW → INTERVIEW 또는 REJECTED
- INTERVIEW → OFFER 또는 REJECTED
- OFFER → HIRED 또는 REJECTED
- HIRED → 이동 불가
- REJECTED → 이동 불가

완료 기준:

- 전이 규칙을 기존 stages 모델에 순수 데이터 또는 순수 함수로 정의한다.
- UI의 단계 선택지는 현재 단계에서 허용된 다음 단계만 표시한다.
- HIRED와 REJECTED 카드에는 이동 form을 렌더링하지 않고
  “종료된 단계입니다.”라는 상태를 표시한다.
- mock API도 같은 전이 정책을 사용한다.
- 유효한 stage지만 현재 상태에서 허용되지 않는 이동은
  409 INVALID\_TRANSITION으로 거부한다.
- 금지된 이동은 localStorage를 변경하지 않는다.
- API 직접 호출로 UI 검증을 우회해도 금지된 이동이 저장되지 않는다.
- 기존 낙관적 업데이트, 엔티티 단위 rollback, pending guard,
  서로 다른 지원자의 병렬 이동은 유지한다.
- UI와 API에 전이표를 중복해서 작성하지 않는다.
- 순수 전이 정책과 API 거부 동작을 테스트한다.

문서 반영:

- docs/PRD.md
  - “현재 단계를 제외한 모든 단계” 가정을 새 전이 정책으로 교체
  - FR-03 수용 기준 갱신
  - FR-09 Undo는 삭제하지 않고, 알림 연동 운영 위험 때문에 채택하지 않은 Should로 기록
- docs/TECH\_SPEC.md
  - 전이 정책 함수와 409 INVALID\_TRANSITION 계약 추가
  - UI와 handler가 같은 정책을 사용하도록 명시
- docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md
  - stage-transition-policy scope와 검증 항목 추가
  - Undo 상태를 “활성 범위 제외”에서 “운영 정책상 기각”으로 명확히 변경
- DECISIONS.md
  - 단방향 전이, 종료 상태, Undo 기각 이유를 새 결정으로 기록
- README.md
  - 현재 단계 이동 규칙과 Undo 미지원 이유를 사용자 관점에서 반영
- docs/ASSIGNMENT.md는 원문이므로 수정하지 않는다.

이번 작업에서 하지 않을 것:

- 단계 변경 확인 dialog
- 실제 지원자 알림 발송
- 감사 로그나 관리자 전용 상태 정정
- seed 데이터 변경
- 리디자인과 반응형 개선
- Undo 구현
- 관련 없는 리팩터링
- 커밋
- 사용자 검증 전 PROMPTS.md 수정이나 staging

편집 전에 먼저 다음을 출력해라.

1. 요구사항 ID
2. 현재 코드에서 재사용할 부분
3. 생성·수정할 파일과 책임
4. 전이 정책 데이터 구조와 알고리즘
5. UI → mutation → mock API → localStorage 데이터 흐름
6. 유효·금지·종료 상태 검증 시나리오
7. 먼저 실패시킬 테스트
8. 범위를 넘는 제안과 제외 이유

테스트를 먼저 작성해 현재 동작에서 실패하는지 확인한 뒤 최소 구현해라.

필수 자동 검증:

- 각 활성 단계의 허용된 다음 단계 목록
- DOCUMENT\_REVIEW → OFFER 같은 단계 건너뛰기 차단
- INTERVIEW → DOCUMENT\_REVIEW 같은 이전 단계 이동 차단
- HIRED와 REJECTED에서 모든 이동 차단
- 유효하지 않은 stage는 기존 INVALID\_STAGE 유지
- 금지된 전이는 409 INVALID\_TRANSITION
- 금지된 전이 뒤 localStorage 불변
- 허용된 전이 성공과 새로고침 영속성
- 허용된 전이의 낙관적 업데이트와 실패 rollback
- 기존 동일 카드 pending guard와 다른 카드 병렬 이동
- npm run lint
- npm run test
- npm run build

자동 검증 후 unstaged diff, 변경 파일, 실제 명령 결과,
수동 검증 시나리오, 수용 기준 충족 여부와 알려진 한계를 보고하고 기다려라.
사용자 검증 결과가 오기 전에는 prompt-record, staging, commit을 진행하지 마라.
```

### 프롬프트 2 — 사용자 검증 후 읽기 전용 리뷰

```text
수동확인 시나리오 모두 확인함.

현재 브랜치의 stage-transition-policy 미커밋 diff를 읽기 전용으로 리뷰. 파일은 수정하지 마라.

연결 요구사항은 FR-03이며 FR-04, FR-08 회귀도 확인한다.

확정 전이:

- DOCUMENT\_REVIEW → INTERVIEW | REJECTED
- INTERVIEW → OFFER | REJECTED
- OFFER → HIRED | REJECTED
- HIRED → 없음
- REJECTED → 없음

우선순위:

1. UI와 mock API가 동일한 순수 전이 정책을 사용하는가
2. UI만 제한하고 직접 PATCH 요청은 허용하는 우회 경로가 없는가
3. 이전 단계 이동과 단계 건너뛰기가 모두 차단되는가
4. 모든 활성 단계에서 REJECTED 전이가 가능한가
5. HIRED와 REJECTED가 실제 종료 상태인가
6. INVALID\_STAGE와 INVALID\_TRANSITION이 정확히 구분되는가
7. 409 응답 전에 localStorage가 변경되지 않는가
8. 허용된 이동의 낙관적 업데이트·rollback·pending guard가 유지되는가
9. 문서와 실제 코드의 전이표가 일치하는가
10. Undo가 원본 과제에서 삭제되지 않고 기각 판단으로 기록됐는가
11. 확인 dialog나 알림 발송 등 다음 scope가 섞이지 않았는가
12. 전이표 중복, 새 의존성, 불필요한 추상화가 없는가

각 지적은 다음 형식으로 작성해라.

- 심각도: blocker / major / minor
- 파일과 코드 위치
- 재현 시나리오
- 문제 원인
- 최소 수정안

추측은 추측이라고 표시하고 스타일 취향만으로 지적하지 마라.
문제가 없다면 확인한 범위와 미검증 범위를 분리해서 보고해라.
```

### AI 출력 요지

- 기존 `stages` 모델에 단일 전이표와 순수 조회·판정 함수를 추가하고, UI select와 MSW PATCH handler가 이를 함께 사용하도록 제안·구현했다.
- 종료 상태에는 form 대신 상태 문구를 표시하고, handler는 저장 함수 호출 전 `409 INVALID_TRANSITION`을 반환하도록 했다.
- 기존 TanStack Query 낙관적 갱신, 대상 엔티티 rollback, 동기 pending guard, 서로 다른 카드 병렬 이동은 변경하지 않았다.
- 문서의 FR-03·API 계약·Undo 기각 판단을 같은 정책으로 갱신하고, 사용자 검증 뒤 읽기 전용 리뷰에서 지적 사항이 없다고 확인했다.

### 리뷰 / 검증

#### 1. 테스트 우선과 구현 검토

- RED: 순수 정책 함수 부재, 금지 PATCH의 200 저장, 서류검토 UI에 허용되지 않은 옵션 노출 때문에 focused 테스트 11개가 실패했다.
- 채택: `ALLOWED_NEXT_STAGES`와 `getAllowedNextStages`/`canTransitionTo`를 `stages.ts`에 두고, UI와 handler가 이 정책을 직접 소비하게 했다.
- 기각: UI와 API에 별도 전이표를 쓰는 방식, 새 상태 저장소·의존성, 확인 dialog·알림 발송·Undo 구현은 범위 밖이므로 추가하지 않았다.

#### 2. 자동 검증

- focused: `npm run test -- src/features/recruitment-board/model/stages.test.ts src/mocks/handlers.test.ts src/App.test.tsx` — 3개 파일, 46개 테스트 통과.
- `npm run lint`: 통과.
- `npm run test`: Vitest 8개 파일, 70개 테스트 통과. 사용자 검증 후 읽기 전용 리뷰에서도 8개 파일, 70개 테스트 통과를 재확인했다.
- `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.
- `git diff --check`: 통과.

#### 3. 수동 검증과 리뷰

- 사용자 확인: 보고한 수동확인 시나리오 모두 확인했다고 응답했다.
- 읽기 전용 리뷰: 단일 정책 공유, 직접 PATCH 차단, 이전·건너뛰기·종료 상태 차단, 오류 코드 구분, 저장 전 409, FR-04·FR-08 회귀, 문서 일치, Undo 기각, 범위 밖 기능·중복·새 의존성 부재를 점검했고 지적 사항은 없었다.
- 직접 브라우저 조작은 이 세션에서 수행하지 않았다.

#### 4. 최종 판단

- 채택: 허용 전이는 낙관적으로 반영되고 성공 응답을 병합하며, 실패 시 이전 applicant 한 건만 복원하는 기존 흐름을 유지했다.
- 제한: 상태 정정·감사 로그·관리자 전용 전이와 실제 알림 발송은 구현하지 않았다.

### 연결 커밋

- 메시지:

  ```text
  feat(stage-transition-policy): 채용 단계의 단방향 전이 강제

  - 활성 단계별 허용된 다음 단계와 불합격 경로 정의
  - UI와 mock API가 동일한 순수 전이 정책을 사용
  - 종료 상태와 금지된 이동의 저장 차단을 테스트로 검증
  ```

- 해시: `5073730`

## [stage-change-confirmation] 단계 변경 전 최종 확인

### 목표 / 수용 기준

- 연결 요구사항: FR-03; FR-04, FR-08, FR-11 회귀 보호
- 허용된 단계 이동도 PATCH 전에 native confirmation dialog에서 최종 확인한다.
- 취소·Esc는 Query cache와 localStorage를 변경하지 않고, 확인 뒤에는 기존 optimistic move 흐름을 사용한다.

### 프롬프트 1 — 단계 변경 확인 구현

```text
AGENTS.md와 다음 자료를 지정된 순서로 읽어라.

1. docs/ASSIGNMENT.md
2. docs/PRD.md
3. docs/TECH_SPEC.md
4. docs/IMPLEMENTATION_AND_COMMIT_PLAN.md
5. PROMPTS.md의 현재 stage-change-confirmation 섹션
6. 최근 stage-transition-policy 커밋과 관련 현재 코드

이번 작업 scope는 stage-change-confirmation 하나뿐이다.
연결 요구사항은 FR-03이며, FR-04·FR-08·FR-11의 기존 동작이 깨지지 않아야 한다.

변경 배경:

단계 변경이 향후 지원자 알림 같은 외부 동작으로 연결될 수 있다.
일반 채용담당자의 실수로 잘못된 알림이 발생하는 것을 줄이기 위해,
허용된 단계 전이라도 실제 PATCH 요청 전에 명시적인 최종 확인을 받는다.

확정 동작:

1. 사용자가 카드에서 허용된 목표 단계를 선택한다.
2. 이동 버튼을 실행한다.
3. 이 시점에는 move()를 호출하지 않는다.
4. 지원자명·현재 단계·변경 단계가 표시된 확인 dialog를 연다.
5. 확인을 실행한 경우에만 기존 move(applicantId, targetStage)를 호출한다.
6. 확인 이후 기존 낙관적 업데이트, PATCH, rollback, pending guard 흐름을 그대로 사용한다.
7. 취소 button 또는 Esc로 닫으면 Query cache와 localStorage를 변경하지 않는다.
8. 취소 뒤 포커스를 확인 dialog를 열었던 이동 button으로 복귀시킨다.
9. HIRED와 REJECTED에는 이동 form이 없으므로 확인 dialog 진입점도 없다.

완료 기준:

- 네이티브 <dialog>와 showModal()을 사용한다.
- dialog 제목을 aria-labelledby로 연결한다.
- 지원자 이름, 현재 단계, 변경 단계를 사람이 읽을 수 있는 라벨로 표시한다.
- 확인 button과 취소 button을 제공한다.
- Esc는 취소와 동일하게 처리한다.
- dialog를 열기 전에는 move(), fetch, mutation.mutate를 호출하지 않는다.
- dialog를 열거나 취소하는 것만으로 TanStack Query cache가 변경되지 않는다.
- dialog를 열거나 취소하는 것만으로 localStorage가 변경되지 않는다.
- 확인 직후에만 기존 낙관적 업데이트가 시작된다.
- 확인 후 PATCH 실패 시 기존 엔티티 단위 rollback을 유지한다.
- 확인 후 동일 카드 중복 요청은 기존 synchronous pending guard로 차단한다.
- 서로 다른 지원자의 이동은 기존처럼 병렬 처리할 수 있다.
- 종료 상태에는 이동 form과 확인 dialog 진입점이 없다.
- 새 모달·상태 관리 라이브러리를 추가하지 않는다.

최소 구현 원칙:

- 기존 ApplicantDetailDialog의 native dialog 사용 방식을 참고하되, 상세 dialog와 확인 dialog를 위한 범용 modal abstraction은 만들지 않는다.
- 기존 StageMoveForm과 useMoveApplicantStage를 재사용한다.
- mutation hook 내부에 확인 UI 책임을 넣지 않는다.
- StageMoveForm submit은 확인 요청을 상위에 전달하고, 실제 move() 호출은 확인 handler에서만 수행한다.
- 확인 대기 상태는 필요한 applicantId와 targetStage만 보관한다.
- 기존 stage 전이 정책을 다시 구현하거나 복제하지 않는다.
- 관련 없는 App 구조 분리나 컴포넌트 리팩터링을 하지 않는다.

예상 변경 파일:

- src/App.tsx
  - 확인 대기 상태
  - StageChangeConfirmationDialog
  - 확인 후 move() 호출 흐름
- src/App.module.css
  - 필요한 경우 기존 dialog 스타일을 재사용한 최소 확인 dialog 스타일
- src/App.test.tsx
  - 확인 전·취소·확인·회귀 테스트
- docs/PRD.md
  - FR-03과 단계 이동 성공·실패 흐름에 확인 단계를 추가
- docs/TECH_SPEC.md
  - 확인 dialog 책임과 mutation 실행 전 흐름 명시
- docs/IMPLEMENTATION_AND_COMMIT_PLAN.md
  - stage-change-confirmation scope와 검증 항목 추가
- DECISIONS.md
  - 단계 변경 확인을 채택한 이유와 범위 기록
- README.md
  - 사용자 관점의 단계 변경 확인 동작 반영
- PROMPTS.md는 사용자 검증 gate 통과 전에는 수정하지 않음
- docs/ASSIGNMENT.md는 원문이므로 수정하지 않음

DECISIONS.md에는 다음 결정을 기록한다.

- 모든 허용된 단계 변경은 실제 요청 전에 채용담당자의 확인을 받는다.
- 목적은 향후 지원자 알림 같은 외부 동작과 잘못된 상태 변경의 위험을 줄이는 것이다.
- 확인 dialog는 안전장치이며 실제 알림 발송이나 감사 로그를 구현하지 않는다.
- 취소·Esc는 아무 상태도 변경하지 않는다.
- 확인 후에는 검증된 기존 move() 흐름을 재사용한다.
- window.confirm, 새 dialog 라이브러리, 전역 확인 상태는 사용하지 않는다.
- 관리자 상태 정정, 알림 발송 실패 정책, 감사 로그는 향후 별도 scope다.

이번 작업에서 하지 않을 것:

- 실제 지원자 알림 발송
- 관리자 전용 상태 정정
- 감사 로그
- Undo
- stage 전이 정책 변경
- seed 데이터 변경
- 리디자인·반응형·성능 개선
- 범용 dialog 시스템
- 관련 없는 리팩터링
- 커밋
- 사용자 검증 전 PROMPTS.md 수정이나 staging

편집 전에 먼저 다음을 출력해라.

1. 요구사항 ID
2. 재사용할 현재 코드와 기존 dialog 패턴
3. 생성·수정할 파일과 책임
4. 확인 대기 상태의 최소 데이터 구조
5. submit → dialog → confirm/cancel → move 흐름
6. Query cache와 localStorage 불변을 확인할 시나리오
7. 먼저 실패시킬 테스트
8. 범위를 넘는 제안과 제외 이유

테스트를 먼저 작성해 현재 동작에서 실패하는지 확인한 뒤 최소 구현해라.

필수 자동 검증:

- 이동 button 실행 시 dialog가 열리고 PATCH는 0회
- dialog에 지원자명·현재 단계·변경 단계 표시
- dialog가 열린 동안 카드가 기존 컬럼에 유지
- 취소 button 후 PATCH 0회
- Esc 후 PATCH 0회
- 취소·Esc 후 Query cache 불변
- 취소·Esc 후 localStorage 불변
- 취소 후 원래 이동 button으로 포커스 복귀
- 확인 button 실행 후 PATCH 1회
- 확인 직후 응답 전 목표 컬럼으로 낙관적 이동
- 확인 후 PATCH 실패 시 이전 applicant 한 건만 rollback
- 동일 카드 빠른 확인 중복 시 기존 pending guard 유지
- 서로 다른 카드의 확인된 이동은 병렬 처리 가능
- HIRED와 REJECTED에는 확인 dialog 진입점 없음
- 기존 직접 API 전이 정책 검증 유지
- npm run lint
- npm run test
- npm run build
- git diff --check

자동 검증 후 변경 파일, unstaged diff, 실제 명령 결과, 수용 기준 충족 여부, 알려진 한계와 사용자 수동 검증 시나리오를 보고하고 기다려라.
사용자가 검증 결과를 보고하거나 미검증 범위를 명시적으로 수용하기 전에는 prompt-record, staging, commit을 진행하지 마라.
```

### 프롬프트 2 — 사용자 검증 후 읽기 전용 리뷰

```text
“두 요청이 실제로 동시에 pending”인 상태를 사람이 재현·검증하기 어렵기 때문에 이 항목은 자동 테스트로만 검증 근거를 삼아야 하고 수동 검증 목록에서는 제외. 나머지 수동 검증 모두 검증 완료.

현재 브랜치의 stage-change-confirmation 미커밋 diff를 읽기 전용으로 리뷰해라.
파일은 수정하지 마라.

연결 요구사항은 FR-03이며 FR-04, FR-08, FR-11 회귀도 확인한다.

우선순위:

1. 이동 form submit이 move()를 직접 호출하지 않는가
2. 확인 전 PATCH, mutation, Query cache 변경이 전혀 없는가
3. 취소와 Esc가 Query cache와 localStorage를 변경하지 않는가
4. 확인한 경우에만 기존 move()를 정확히 한 번 호출하는가
5. 확인 직후 기존 낙관적 업데이트가 시작되는가
6. 실패 시 previousApplicant 한 건만 rollback하는 기존 흐름이 유지되는가
7. pendingIdsRef의 동일 카드 synchronous guard가 유지되는가
8. 서로 다른 지원자는 계속 병렬 이동할 수 있는가
9. dialog가 지원자명·현재 단계·목표 단계의 사람이 읽을 수 있는 라벨을 표시하는가
10. aria-labelledby, 확인·취소 이름, Esc, 취소 후 focus restore가 올바른가
11. HIRED와 REJECTED에는 이동 form과 dialog 진입점이 없는가
12. 기존 단방향 전이 정책을 복제하거나 우회하지 않는가
13. 문서와 실제 UI 흐름이 일치하는가
14. 실제 알림 발송·Undo·감사 로그·리디자인이 섞이지 않았는가
15. 범용 modal abstraction, 새 의존성, 전역 상태 같은 과설계가 없는가

각 지적은 다음 형식으로 작성해라.

- 심각도: blocker / major / minor
- 파일과 코드 위치
- 재현 시나리오
- 문제 원인
- 최소 수정안

추측은 추측이라고 표시하고 스타일 취향만으로 지적하지 마라.
문제가 없다면 확인한 범위와 미검증 범위를 분리해서 보고해라.
```

### AI 출력 요지

- `StageMoveForm`의 submit을 확인 요청으로 바꾸고, `App`의 최소 확인 대기 상태는 applicantId와 targetStage만 보관했다.
- 확인 dialog는 기존 native dialog 패턴과 `STAGES` 라벨을 사용하며, 확인 handler만 기존 `move()`를 호출한다.
- mutation hook·전이 정책·mock API는 수정하지 않아 기존 낙관적 업데이트, 한 엔티티 rollback, pending guard와 직접 PATCH 정책 검증을 재사용했다.

### 리뷰 / 검증

#### 1. 테스트 우선과 구현 검토

- RED: `npm run test -- src/App.test.tsx`에서 확인 dialog를 찾지 못해 1개 테스트가 실패했고, 기존 submit이 즉시 pending·낙관적 이동을 시작한 DOM을 확인했다.
- 채택: native `<dialog>`와 `showModal()`을 사용해 submit과 mutation 사이에 확인 경계를 넣었다. 취소 trigger는 ref로만 보관해 확인 대기 state를 applicantId·targetStage로 제한했다.
- 기각: `window.confirm`, 새 dialog/state 라이브러리, 범용 modal abstraction, mutation hook 내부 확인 UI, 전이 정책 복제는 기존 패턴과 범위를 넓히므로 사용하지 않았다.

#### 2. 자동 검증

- focused: 구현 후 `npm run test -- src/App.test.tsx` — 23개 테스트 통과.
- 전체: `npm run lint` 통과, `npm run test` — 8개 파일·72개 테스트 통과, `npm run build` 통과.
- `git diff --check` 통과. build의 500kB 초과 chunk 경고는 기존 경고로 유지됐다.
- 확인 전 PATCH 0회·Query cache/localStorage 불변, 취소·Esc 불변, 취소 후 focus 복귀를 통합 테스트로 검증했다. 확인 후 optimistic update·실패 rollback·동일 카드 guard·다른 카드 병렬 pending 회귀도 기존 통합 테스트 흐름에서 확인했다.

#### 3. 사용자 검증과 읽기 전용 리뷰

- 사용자 확인: 두 요청이 실제로 동시에 pending인 경우는 자동 테스트만 근거로 삼고 수동 목록에서 제외했다. 이를 제외한 보고된 수동 검증 시나리오는 모두 완료됐다.
- 읽기 전용 리뷰: FR-03과 FR-04·FR-08·FR-11 회귀, native dialog 접근성, 종료 상태, 단일 전이 정책, 문서 일치, 범위 밖 기능·새 의존성·전역 상태 부재를 점검했고 지적 사항은 없었다.
- 직접 브라우저 조작은 이 세션에서 수행하지 않았다.

#### 4. 최종 판단

- 채택: 확인 전과 취소 후에는 저장·cache mutation이 없고, 확인 시에만 검증된 기존 move 흐름이 시작된다.
- 제한: 실제 지원자 알림, 관리자 상태 정정, 감사 로그, Undo와 스크린리더별 native dialog 안내 세부 동작은 이 scope에서 구현·검증하지 않았다.

### 연결 커밋

- 메시지:

  ```text
  feat(stage-change-confirmation): 단계 변경 전 사용자 확인 추가

  - 지원자·현재 단계·목표 단계를 native dialog로 확인
  - 확인 전과 취소 시 cache·저장소 변경을 차단
  - 확인 후 기존 낙관적 업데이트·rollback·pending guard 재사용
  - 운영 결정과 실제 사용자 검증을 문서·PROMPTS 기록에 반영
  ```

- 해시: `4ee37a7`

## 좋은 리뷰 예시

```md
### 리뷰 / 검증

- AI 초안은 `onError`에서 전체 query snapshot을 복원했다. 서로 다른 카드 A/B 이동을 동시에 실행한 뒤 A만 실패시키는 테스트를 작성하자 B의 성공 상태도 사라졌다.
- 원인은 A 요청이 시작될 때의 오래된 전체 배열로 캐시를 덮어쓴 것이었다.
- 전체 snapshot rollback을 기각하고, `previousApplicant` 한 건만 context에 저장해 `replaceApplicant`로 복구하도록 수정했다.
- PATCH를 600ms 지연한 테스트에서 응답 전 목표 컬럼 이동을 확인했고, 503 응답 후 A만 원래 컬럼으로 돌아가며 B는 목표 컬럼에 남는 것을 확인했다.
- `npm run lint`, `npm run test`, `npm run build` 모두 통과했다.
````

## 피해야 할 리뷰 예시

```md
- AI가 잘 만들어 줘서 사용했다.
- 테스트해 보니 잘 된다.
- 코드를 검토했다.
```

위 문장은 무엇을 어떻게 검증했는지 재현할 수 없으므로 제출용 기록으로 부족하다.

## [seed-data-variety] 기본 seed의 한글·영문 이름 다양성

### 목표 / 수용 기준

- 연결 요구사항: FR-05 영문 대소문자 무시 검색의 수동 검증 보완
- 기본 240건 seed에 결정적인 한글·영문 이름을 포함한다.
- 유효한 기존 localStorage 배열은 유지하고, 저장 키 부재 또는 손상 시에만 혼합 seed를 생성·저장한다.
- 기존 ID, role, appliedAt, stage, email, phone 생성 규칙과 검색 selector/UI는 변경하지 않는다.

### 프롬프트 1 — 최초 지시

```text
AGENTS.md와 다음 자료를 지정된 순서로 읽어라.

1. docs/ASSIGNMENT.md
2. docs/PRD.md
3. docs/TECH\_SPEC.md
4. docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md
5. PROMPTS.md의 현재 seed-data-variety 섹션
6. 관련 최근 커밋과 현재 코드

이번 작업 scope는 seed-data-variety 하나뿐이다.
연결 요구사항은 FR-05의 영문 대소문자 무시 검색을 실제 seed 데이터로 시연·검증할 수 있게 보완하는 것이다.

변경 배경:

현재 createSeedApplicants()는 모든 이름을 `지원자 001` 형식으로 생성한다.
영문 대소문자 무시 검색은 자동 테스트 fixture로 검증됐지만,
실제 브라우저의 기본 seed 데이터에서는 수동으로 확인할 수 없다.

완료 기준:

- 기본 240건 seed에 결정적인 한글·영문 지원자 이름이 모두 포함된다.
- 같은 size를 전달하면 항상 같은 Applicant 배열을 생성한다.
- 기존 ID, 직무, 지원일, stage, 이메일, 전화번호 생성 규칙은 불필요하게 변경하지 않는다.
- 영문 이름은 실제 화면에서 소문자·대문자 검색을 비교할 수 있어야 한다.
- 기존 유효한 localStorage 데이터는 loadApplicants() 호출 시 그대로 유지한다.
- localStorage가 비어 있을 때만 새 혼합 seed가 생성·저장된다.
- 기존 저장 키를 변경하지 않는다.
- migration, seed versioning, 자동 reset, 데이터 초기화 UI를 추가하지 않는다.
- 손상된 저장 데이터에 대한 기존 복구 동작은 유지한다.
- 새 라이브러리를 추가하지 않는다.

최소 구현 원칙:

- src/mocks/seedApplicants.ts의 기존 index 기반 생성 방식을 유지한다.
- 작은 고정 이름 목록을 index로 순환해 한글·영문 이름을 결정적으로 배정한다.
- 이름 고유성을 위한 별도 ID 체계나 사람 이름 생성 라이브러리를 만들지 않는다.
- 지원자 ID는 기존처럼 유일하게 유지하되 이름 중복은 허용한다.
- 검색 selector와 UI는 이미 요구사항을 만족하므로 수정하지 않는다.
- mockDb 구현은 보존 테스트가 실패하지 않는 한 수정하지 않는다.

예상 변경 파일:

- src/mocks/seedApplicants.ts
  - 결정적인 한글·영문 이름 목록과 배정
- src/mocks/seedApplicants.test.ts
  - 혼합 이름, 결정성, size와 기존 핵심 필드 규칙 검증
- src/mocks/mockDb.test.ts
  - 기존 유효 localStorage 데이터가 새 seed로 교체되지 않는 회귀 테스트
- docs/TECH\_SPEC.md
  - 혼합 seed와 기존 저장 데이터 유지 규칙 명시
- docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md
  - seed-data-variety scope와 검증 항목 추가
- DECISIONS.md
  - migration·저장 키 변경 없이 신규 저장소에만 적용하는 결정 기록
- PROMPTS.md는 사용자 검증 gate 통과 전에는 수정하지 않는다.

수정하지 않을 파일:

- docs/ASSIGNMENT.md
- 기존 search-filter 코드와 PROMPTS.md의 이전 feature section
- localStorage 저장 키
- App UI와 검색 selector
- stage 전이·확인 dialog 코드

이번 작업에서 하지 않을 것:

- 기존 localStorage 자동 초기화
- migration 또는 seed version bump
- 데이터 초기화 button
- 검색 로직 변경
- 1,000건 성능·가상화
- 시각 리디자인·반응형
- 실제 개인정보나 외부 데이터 사용
- 관련 없는 리팩터링
- 커밋
- 사용자 검증 전 prompt-record 또는 staging

편집 전에 먼저 다음을 출력해라.

1. 연결 요구사항
2. 현재 코드에서 재사용할 부분
3. 생성·수정할 파일과 책임
4. 이름 배정 알고리즘
5. 빈 저장소와 기존 저장소의 데이터 흐름
6. 결정성·혼합 이름·기존 데이터 보존 검증 시나리오
7. 먼저 실패시킬 테스트
8. 범위를 넘는 제안과 제외 이유

테스트를 먼저 작성해 현재 seed에서 실패하는지 확인한 뒤 최소 구현해라.

필수 자동 검증:

- 기본 seed에 한글 이름이 존재함
- 기본 seed에 영문 이름이 존재함
- 같은 size의 두 결과가 완전히 같음
- 요청한 size와 ID 유일성이 유지됨
- 기존 stage·role 배정 규칙이 유지됨
- 유효한 기존 localStorage 데이터가 변경되지 않음
- 빈 localStorage에서는 새 혼합 seed가 저장됨
- 손상된 저장 데이터의 기존 복구 동작 유지
- 기존 검색·필터 테스트 통과
- npm run lint
- npm run test
- npm run build
- git diff --check

자동 검증 후 변경 파일, unstaged diff, 실제 명령 결과,
수용 기준 충족 여부, 알려진 한계와 사용자 수동 검증 시나리오를 보고하고 기다려라.

사용자가 검증 결과를 보고하거나 미검증 범위를 명시적으로 수용하기 전에는
prompt-record, staging, commit을 진행하지 마라.
```

### 프롬프트 2 — 사용자 검증 후 읽기 전용 리뷰

```text
확인 및 사용자 검증 완료.

현재 브랜치의 seed-data-variety 미커밋 diff를 읽기 전용으로 리뷰해라. 파일은 수정하지 마라.

연결 요구사항은 FR-05의 영문 대소문자 검색 시연 보완이다.

우선순위:

1. 기본 seed에 한글·영문 이름이 실제로 모두 포함되는가
2. 같은 size에서 결과가 결정적인가
3. 기존 ID, role, stage 등 무관한 생성 규칙을 불필요하게 바꾸지 않았는가
4. 기존 유효 localStorage가 새 seed로 덮어써지지 않는가
5. STORAGE\_KEY 변경이나 자동 migration이 추가되지 않았는가
6. 빈 저장소에서만 새 seed가 저장되는가
7. 손상 저장소의 기존 복구 동작이 유지되는가
8. 영문 이름으로 기존 대소문자 무시 검색을 수동 검증할 수 있는가
9. 검색 selector나 UI를 불필요하게 수정하지 않았는가
10. 이름 생성 라이브러리, 고유 이름 생성기, seed versioning 같은 과설계가 없는가
11. 문서와 실제 구현이 일치하는가
12. 다른 feature scope의 코드나 기록이 섞이지 않았는가

각 지적은 다음 형식으로 작성해라.

- 심각도: blocker / major / minor
- 파일과 코드 위치
- 재현 시나리오
- 문제 원인
- 최소 수정안

추측은 추측이라고 표시하고 스타일 취향만으로 지적하지 마라.
문제가 없다면 확인한 범위와 미검증 범위를 분리해 보고해라.
```

### AI 출력 요지

- 기존 index 기반 `createSeedApplicants()`에 고정 한글·영문 이름 목록을 추가하고 index modulo로 순환 배정했다.
- 이름 외 ID, role, appliedAt, stage, email, phone 생성 규칙은 보존했다.
- 유효 localStorage 보존, 빈 저장소 mixed seed 저장, 손상 저장소 복구를 회귀 테스트로 확인했다.
- 반복 이름으로 인해 기존 영속성 통합 테스트가 placeholder 이름을 식별자로 사용하던 부분을, 저장된 applicant ID와 컬럼 count를 검증하도록 보정했다.
- TECH_SPEC, 구현·커밋 계획, DECISIONS에 신규·손상 저장소에만 적용하는 범위를 기록했다.

### 리뷰 / 검증

#### 1. 테스트 우선과 구현 검토

- RED: `npm run test -- src/mocks/seedApplicants.test.ts src/mocks/mockDb.test.ts`에서 기본 seed의 `김민지`와 `Alex Kim` 부재로 2개 테스트가 실패했다.
- 채택: 이름 목록 4개를 index modulo로만 순환해 결정성을 유지했다. 별도 ID·사람 이름 생성기·migration·seed versioning은 추가하지 않았다.
- 회귀 수정: 전체 테스트에서 기존 `지원자 001` 이름을 form 식별자로 사용하던 영속성 테스트가 실패했다. 반복 이름을 고유화하지 않고, 이동된 `applicant-001`의 저장 stage와 면접 컬럼 count를 확인하도록 테스트만 바꿨다.

#### 2. 자동 검증

- focused: `npm run test -- src/mocks/seedApplicants.test.ts src/mocks/mockDb.test.ts` — 15개 테스트 통과.
- 검색 회귀: `npm run test -- src/features/recruitment-board/model/applicantSelectors.test.ts` — 3개 테스트 통과.
- 전체: `npm run lint` 통과, `npm run test` — 8개 파일·76개 테스트 통과, `npm run build` 통과.
- `git diff --check` 통과. build의 500kB 초과 chunk 경고는 기존 경고로 유지됐다.

#### 3. 사용자 검증과 읽기 전용 리뷰

- 사용자 확인: 사용자가 seed-data-variety 수동 검증 완료를 보고했다. 구체적인 브라우저 조작 결과는 별도로 제공되지 않았다.
- 읽기 전용 리뷰: 혼합 이름, 결정성, 기존 저장 데이터 보존, storage key·migration·자동 reset 부재, 손상 저장소 복구, 기존 검색 selector/UI 무변경, 문서 일치와 scope 혼입 여부를 점검했고 지적 사항은 없었다.
- 리뷰 중 관련 테스트 18개, lint, `git diff --check`를 다시 실행해 통과했다. 전체 테스트와 build는 이 읽기 전용 리뷰 단계에서는 재실행하지 않았다.

#### 4. 최종 판단

- 채택: 새 브라우저 저장소에서는 한글·영문 이름을 기본 seed에서 확인하고 `alex`·`ALEX` 검색을 비교할 수 있다.
- 제한: 기존 유효 localStorage 데이터는 의도적으로 자동 갱신하지 않으므로, 이미 저장된 기존 seed에서는 영문 이름이 추가되지 않는다. 사용자가 저장 키를 제거한 새 저장소에서만 이 수동 시연이 가능하다.

### 연결 커밋

- 메시지:

  ```text
  feat(seed-data-variety): 한글·영문 혼합 시드 데이터 제공

  - 기본 seed에서 한글·영문 이름을 결정적으로 생성
  - 기존 유효 localStorage를 유지하고 빈 저장소에만 새 seed 적용
  - 실제 seed 기반 영문 대소문자 검색 검증 지원
  ```

- 해시: `67c1f5e`

## [decision-record-consolidation] 핵심 결정 5개로 문서 정리

### 목표 / 수용 기준

- `DECISIONS.md`의 의사결정을 프로젝트 과제 기준인 3~5개로 정리한다.
- 핵심 사용자 흐름·데이터 안전성·접근성에 직접 영향을 주는 5개 판단만 남긴다.
- 구현 세부 판단은 `TECH_SPEC.md`의 해당 절로 옮긴다.
- 구현 계획의 결정 참조가 삭제된 번호를 가리키지 않게 한다.

### 프롬프트 1 — 결정 내용 우선순위 검토

```text
DECISIONS.md 내용이 5개 이하로 조정 필요한 것으로 이해함. 내용 확인 후 비개발자 및 사용자가 이해하기 쉽도록 풀어서 설명하여 내용 목록화한 후, 우선순위 높은 5개 꼽아줘
```

### 프롬프트 2 — 문서 정리와 커밋 요청

```text
위 5개로 남기고, 나머지 D-001, D-006, D-008, D-009, D-013은 `TECH_SPEC.md` 옮기도록 함.
파일 수정 후 커밋,푸시까지 진행
```

### AI 출력 요지

- 단계 이동 정책, Query cache 단일 소유, MSW·localStorage mock API, 엔티티 단위 롤백·중복 요청 차단, 카드별 live region을 핵심 5개로 제안했다.
- D-001, D-006, D-008, D-009, D-013의 구현 세부를 TECH_SPEC의 기술 기준·API 계약·검색/확장 범위·저장소 초기화 절로 옮겼다.
- 구현 계획의 삭제된 결정 번호 참조를 남은 결정 또는 TECH_SPEC 절 참조로 갱신했다.

### 리뷰 / 검증

- 사용자 확인: unstaged diff와 검증 결과를 확인한 뒤 커밋·푸시를 요청했다.
- 확인: `DECISIONS.md`에 D-002, D-003, D-004, D-005, D-010의 다섯 항목만 남았고, 구현 계획에는 삭제된 결정 번호 참조가 남지 않았다.
- 자동 검증: `npm run lint`, `npm run test`(8개 파일·76개 테스트), `npm run build`, `git diff --check`가 모두 통과했다.
- 알려진 제한: build는 기존 500kB 초과 chunk 경고를 계속 출력한다. 이번 문서 정리 범위에서는 번들 구조를 변경하지 않았다.

### 연결 커밋

- 예정 메시지:

  ```text
  docs(decision-record-consolidation): 핵심 결정 5개로 정리

  - 구현 세부 판단을 TECH_SPEC에 이전
  - 구현 계획의 삭제된 결정 참조를 갱신
  - 문서 검증과 전체 품질 명령을 재실행
  ```

- 해시: `ad2b2e2`


## [design-foundation] 리디자인 기반 토큰과 기본 컨트롤 상태

### 목표 / 수용 기준

- 연결 요구사항: FR-05, FR-11, TECH_SPEC D-009.
- 현재 화면에서 실제 사용하는 색상, 간격, 타이포, radius, border, shadow, focus 토큰만 정의한다.
- native `button`, `input`, `select`의 hover, focus-visible, disabled 상태를 개선한다.
- 기존 semantic HTML, 키보드 접근, pending·disabled 처리, dialog focus 복귀 계약을 유지한다.
- 외부 UI 라이브러리, CSS-in-JS, 전역 상태, toast, 범용 UI 컴포넌트 추상화는 추가하지 않는다.

### 프롬프트 1 — 리디자인 worktree와 scope 전략 확정

````text
리디자인 작업을 다음 전략으로 진행한다.

먼저 아래 문서를 순서대로 읽고 현재 Git 상태와 진행 중인 feature scope를 확인해라.

1. `docs/ASSIGNMENT.md`
2. `docs/PRD.md`
3. `docs/TECH_SPEC.md`
4. `docs/IMPLEMENTATION_AND_COMMIT_PLAN.md`
5. `PROMPTS.md`의 현재 feature section
6. `DECISIONS.md`
7. 최근 커밋과 현재 코드

## 확정된 기술 방향

이번 리디자인에서는 Ant Design, Carbon, SLDS 등 외부 UI 컴포넌트 라이브러리를 설치하지 않는다.

외부 UI 라이브러리가 과제에서 금지된 것은 아니지만, 현재 요구사항은 다음과 같다.

- 단계별 태그
- 컬럼 강조
- button, input, select 상태
- 카드 정보 위계
- 상세·피드백 화면의 시각 개선

이 요구사항은 기존 native HTML과 CSS Modules로 충족할 수 있다.

기존 `<select>`, `<button>`, `<dialog>`에는 다음 계약이 이미 존재한다.

- 키보드 접근
- focus 복귀
- disabled 및 pending 상태
- semantic HTML
- 관련 자동 테스트

리디자인 과정에서 이를 라이브러리 컴포넌트로 교체하지 말고 기존 동작과 semantic HTML을 유지해라.

Ant Design 도입은 다음 기능이 실제 PRD와 수용 기준으로 승인된 이후에만 재검토한다.

- 복합 데이터 테이블
- 대량 편집 폼
- 정렬과 페이지네이션
- 일괄 선택·일괄 작업
- 복잡한 관리자 워크플로우

다음을 추가하지 않는다.

- 새 UI 컴포넌트 라이브러리
- CSS-in-JS
- 전역 상태
- toast 시스템
- 범용 UI 컴포넌트 추상화

## 브랜치·워크트리 전략

현재 checkout의 미커밋 변경은 기존 작업 공간에 그대로 보존한다.

현재 checkout이 dirty라는 이유만으로 worktree 생성을 중단하지 마라. 리디자인 worktree는 working tree가 아니라 최신 committed `main`을 base로 생성한다.

따라서 기존 checkout의 staged, unstaged, untracked 변경은 새 worktree에 포함하지 않는다.

기존 checkout에서 다음을 하지 마라.

- stash
- restore
- 미커밋 파일 삭제 또는 수정
- 기존 변경 staging
- 기존 변경 commit
- 미커밋 변경을 새 worktree에 복사
- 기존 작업 scope와 리디자인 scope 혼합

현재 checkout에 진행 중인 별도 feature 변경이 있어도 이를 완료하거나 정리하지 마라. 해당 변경은 사용자 소유 작업으로 보존하고, committed `main` 기준의 별도 worktree에서 리디자인을 진행해라.

worktree 생성 전에 다음을 읽기 전용으로 확인한다.

- 현재 저장소와 branch 상태
- committed `main`의 HEAD
- `main`과 현재 로컬 `origin/main`의 일치 여부
- `ui-redesign` branch 존재 여부
- 대상 worktree 경로 존재 여부
- 현재 worktree 목록

현재 checkout의 dirty 상태는 blocker가 아니다.

다음 경우에만 blocker로 보고하고 생성하지 마라.

- committed `main`과 로컬 `origin/main`이 일치하지 않음
- `ui-redesign` branch가 이미 존재함
- 대상 worktree 경로가 이미 존재함
- 동일 branch가 다른 worktree에서 사용 중임
- worktree 생성 명령이 실패함

조건을 충족하면 다음 branch와 worktree를 생성한다.

- branch: `ui-redesign`
- worktree: `../recruitment-pipeline-board-fe-ui-redesign`
- base: 최신 committed `main`
- branch prefix: 없음

`codex/` 또는 다른 prefix를 붙이지 마라.

사용할 명령:

```bash
git worktree add ../recruitment-pipeline-board-fe-ui-redesign \
  -b ui-redesign main
```

생성 후에는 새 worktree에서만 작업한다. 기존 checkout과 그 미커밋 변경은 건드리지 않는다.

새 worktree에서 다음을 확인한다.

- 현재 branch가 `ui-redesign`인지
- HEAD가 생성 당시 committed `main`과 같은지
- `git status`가 clean인지
- 기존 미커밋 변경이 새 worktree에 포함되지 않았는지

의존성 설치가 필요하면 기존 lockfile을 사용하고 새 dependency를 추가하지 않는다. 설치 과정에서 추적 파일이 변경되면 진행하지 말고 blocker로 보고한다.

새 worktree의 baseline으로 다음을 실행한다.

- `npm run lint`
- `npm run test`
- `npm run build`
- `git diff --check`

baseline이 실패하면 리디자인 코드를 작성하지 말고 실제 실패 결과를 보고한다.

## 리디자인 branch 구성

`ui-redesign`은 리디자인 전체를 담는 하나의 branch다.

아래 항목은 별도 branch가 아니라 순차적으로 진행하는 feature commit scope다.

```text
main
└─ ui-redesign
   ├─ feat(design-foundation)
   ├─ feat(stage-visual-language)
   ├─ feat(board-density)
   └─ feat(detail-feedback-redesign)
```

한 scope를 구현·검증·기록·commit한 뒤에만 다음 scope로 이동한다.

각 scope에서 `PROMPTS.md` 제목과 commit message의 scope를 정확히 일치시켜라.

예:

- `[design-foundation]`
- `feat(design-foundation): ...`

## Scope별 목적

### 1. design-foundation

- 현재 화면에서 실제 사용하는 색상, 간격, 타이포, radius, border, shadow, focus 토큰만 정의
- button, input, select의 hover, focus-visible, disabled 상태 개선
- 사용되지 않는 토큰이나 범용 UI 컴포넌트 추상화 금지
- 기존 native control 동작 유지
- 연결 근거: FR-05, FR-11, TECH_SPEC의 CSS Modules 결정

### 2. stage-visual-language

- 서류검토, 면접, 처우협의, 최종합격, 불합격을 시각적으로 구분
- 컬럼 accent, 단계 태그, 인원수 badge에 일관된 단계 색상 적용
- 색상만으로 상태를 전달하지 않고 단계 텍스트 유지
- 기존 `STAGES` 메타데이터와 단계 전이 정책 재사용
- 연결 요구사항: FR-01, FR-02, FR-11

### 3. board-density

- 검색·필터 toolbar와 5개 컬럼의 정보 위계 개선
- 카드 정보를 이름·단계·직무·지원일·액션 순서로 정리
- 상세 액션과 단계 이동 form의 인터랙션 분리 유지
- 보드 가로 스크롤과 필터 결과 count 계약 유지
- 연결 요구사항: FR-01, FR-02, FR-05, FR-11

### 4. detail-feedback-redesign

- native dialog 기반 우측 상세 패널의 정보 구조 개선
- loading, error, empty, pending, success, failure 상태의 시각 표현 개선
- 기존 `role="status"`, `role="alert"`, focus 복귀 계약 유지
- toast, modal, focus-trap 라이브러리 추가 금지
- 연결 요구사항: FR-06, FR-07, FR-11

## 제외 범위

다음은 현재 리디자인 branch에서 구현하거나 별도 branch로 만들지 않는다.

- applicant table view
- 관리자 상태 정정
- 역할·권한 관리
- 채용 분석 dashboard
- 단계 변경 확인 dialog
- Undo
- 서버 pagination
- 일괄 작업
- drag and drop
- 새로운 제품 기능
- 현재 scope와 무관한 refactoring

위 항목은 향후 PRD와 수용 기준이 별도로 승인될 때만 다시 계획한다.

기존 checkout에 위 기능과 관련된 미커밋 변경이 있더라도 이를 수정·삭제·복사하지 않는다.

## Scope 작업 절차

각 scope를 시작하기 전에 반드시 다음을 먼저 보고해라.

1. 현재 scope 이름
2. 연결 요구사항 ID
3. 수정 예정 파일과 각 파일의 책임
4. 기존 코드에서 재사용할 구조
5. 최소 구현 방식
6. 자동 검증 시나리오
7. 수동 브라우저 검증 시나리오
8. 명시적으로 제외할 범위

이 보고와 사용자 승인을 받기 전에는 코드를 수정하지 마라.

구현 후에는 다음을 실제 실행하고 결과를 보고해라.

- `npm run lint`
- `npm run test`
- `npm run build`
- `git diff --check`

그다음 다음 항목을 보고하고 사용자 검증을 기다려라.

- unstaged diff
- 변경 파일
- 충족한 수용 기준
- 수동 확인 항목
- 알려진 제한
- 기각하거나 다시 작성한 AI 제안과 이유

사용자 검증 전에는 다음을 하지 마라.

- `PROMPTS.md` 기록
- staging
- commit

사용자 검증 이후에는 프로젝트 지침에 따라 다음 순서로 진행한다.

1. `prompt-record` 실행
2. 현재 scope의 `PROMPTS.md` section 포함
3. 기록 변경에 필요한 검증 실행
4. 현재 scope 파일만 stage
5. staged diff 보고
6. 명시적인 commit 지시 대기

## 이번 요청의 종료 지점

이번 요청에서는 다음까지만 진행한다.

1. 기존 checkout과 미커밋 변경을 읽기 전용으로 확인
2. dirty 변경을 건드리지 않고 committed `main` 기준으로 `ui-redesign` worktree와 branch 생성
3. 새 worktree의 branch, HEAD, clean 상태 확인
4. baseline lint, test, build, diff check 실행
5. 첫 scope인 `design-foundation`의 작업 전 보고

조건을 충족하더라도 리디자인 코드는 아직 작성하지 마라.

`design-foundation` 작업 전 보고를 제시한 뒤 사용자 승인을 기다려라.
````

### 프롬프트 2 — prompt-record 로그 조회 예외 승인

```text
`prompt-record` 로그 조회 예외를 승인한다. 현재 대화에 보이는 실제 사용자 프롬프트를 원문 그대로 사용해 `[design-foundation]` 기록을 작성해라.
```

### AI 출력 요지

- dirty 상태인 기존 checkout을 수정하지 않고 committed `main` 기준의 `ui-redesign` worktree를 생성·검증했다.
- `src/index.css`에는 현재 화면이 소비하는 토큰만 정의하고, `src/App.module.css`에서 해당 토큰으로 기존 스타일을 정리했다.
- native `button`, `input`, `select`에 공통 hover, focus-visible, disabled 표현을 적용하면서 JSX와 기존 동작 계약은 변경하지 않았다.
- 새 의존성이나 범용 컴포넌트 없이 자동 검증, 브라우저 검증, 읽기 전용 diff 리뷰를 수행했다.

### 리뷰 / 검증

#### 1. 구현 및 범위 검토

- 변경 파일은 `src/index.css`, `src/App.module.css` 두 개로 제한했고, 정의한 토큰은 모두 실제 스타일에서 사용했다.
- native control과 기존 CSS Modules 구조를 재사용해 semantic HTML, 키보드 접근, pending·disabled 처리, dialog focus 복귀 로직을 보존했다.
- 모든 버튼을 primary 색으로 만드는 제안은 이후 `board-density`에서 정의할 액션 위계와 충돌하므로 기각하고 neutral foundation 상태만 정리했다.
- 외부 UI 라이브러리, CSS-in-JS, 새 상태 저장소, toast, 범용 UI 컴포넌트 추상화는 추가하지 않았다.

#### 2. 자동 검증

- focused: `npm run test -- src/App.test.tsx` — 1개 파일, 21개 테스트 통과.
- `npm run lint`: 통과.
- `npm run test`: Vitest 8개 파일, 70개 테스트 통과.
- `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.
- `git diff --check`: 통과.

#### 3. 브라우저 및 사용자 검증

- 1440px, 1024px, 768px에서 body 수평 overflow가 없고 보드 내부 가로 스크롤이 유지되는지 확인했다.
- keyboard focus-visible, hover, disabled 표현과 native 상세 dialog 종료 후 트리거로 focus가 복귀하는 동작을 확인했다.
- 브라우저 console warning·error가 없음을 확인했다.
- 대비 계산 결과 본문/표면 16.27:1, 보조 텍스트/표면 6.43:1, 보조 텍스트/disabled 표면 5.46:1, focus/표면 5.17:1이었다.
- 사용자 확인: 키보드 focus, hover, disabled 표현, 768px 보드 스크롤, 상세 focus 복귀 항목을 확인 완료했다고 보고했다.
- 제한: forced-colors 전용 수동 검증은 수행하지 않았다.

#### 4. 읽기 전용 변경 리뷰

- committed `main`의 `507373052025e04cc8eecefe8b4b2bb373d611aa`와 현재 두 CSS 파일의 diff를 검토했고 blocker, major, minor 지적은 없었다.
- JSX, 동작 로직, dependency, lockfile, 다른 feature scope가 변경되지 않았음을 확인했다.

### 연결 커밋

- 메시지:

  ```text
  feat(design-foundation): 채용 보드의 시각 토큰과 기본 컨트롤 정리

  - 실제 사용하는 색상·간격·타이포·radius·border·shadow 토큰 정의
  - native button, input, select의 hover·focus-visible·disabled 상태 개선
  - 기존 semantic HTML과 focus·pending 계약 및 보드 내부 스크롤 유지
  ```

- 해시: `36aedb8`

## [stage-visual-language] 채용 단계별 시각 언어 적용

### 목표 / 수용 기준

- 연결 요구사항: FR-01, FR-02, FR-11.
- 서류검토, 면접, 처우협의, 최종합격, 불합격을 컬럼 accent, 인원수 badge, 카드 단계 tag에서 일관되게 구분한다.
- 단계명 텍스트를 유지하고 기존 `STAGES` 순서·라벨과 `getAllowedNextStages` 전이 정책을 재사용한다.
- design-foundation의 실제 사용 토큰과 native control 상태, 보드 가로 스크롤, 필터 count, 상세 열기, 단계 이동, pending·rollback 동작을 보존한다.
- 새 UI·색상 라이브러리, 범용 컴포넌트·theme 추상화, 동작 로직 및 TanStack Query cache 변경은 추가하지 않는다.

### 프롬프트 1 — scope와 최소 구현·검증 gate 지정

````text
ui-redesign 브랜치 최신화 및 main pull 받은 후, AGENTS.md와 다음 자료를 지정된 순서로 읽어라.

1. docs/ASSIGNMENT.md
2. docs/PRD.md
3. docs/TECH\_SPEC.md
4. docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md
5. PROMPTS.md의 현재 feature section
6. DECISIONS.md
7. feat(design-foundation) 커밋과 현재 App.tsx, App.module.css, index.css, 관련 테스트

현재 branch와 git status를 확인해라. 이번 작업 scope는 stage-visual-language 하나뿐이며 branch는 feat/stage-visual-language여야 한다.

연결 요구사항은 FR-01, FR-02, FR-11이다.

완료 기준:

- 서류검토, 면접, 처우협의, 최종합격, 불합격을 시각적으로 구분한다.
- 각 컬럼 accent, 컬럼 인원수 badge, 카드의 현재 단계 tag에 같은 단계 시각 언어를 적용한다.
- 색상만으로 상태를 전달하지 않고 기존 단계 텍스트를 유지한다.
- 기존 STAGES 순서·라벨과 getAllowedNextStages 전이 정책을 재사용한다.
- design-foundation에서 만든 실제 사용 토큰과 native control 상태를 보존한다.
- 기존 보드 가로 스크롤, 필터 count, 카드 상세 열기, 단계 이동, pending·rollback 동작을 유지한다.

최소 구현 원칙:

- 새 UI 라이브러리나 색상 라이브러리를 추가하지 않는다.
- 단계별 JavaScript 색상 객체를 새로 만들기보다 기존 stage code를 data attribute 또는 최소 class hook으로 노출하고 CSS Modules에서 표현하는 방식을 우선 검토한다.
- 단계 색은 이 화면에서 실제 사용하는 값만 둔다.
- 범용 Badge, Tag, Column 컴포넌트나 theme abstraction을 만들지 않는다.
- 동작 로직과 TanStack Query cache 흐름은 수정하지 않는다.

예상 변경 파일:

- src/App.tsx: 기존 단계 코드가 컬럼·count·현재 단계 tag의 CSS hook으로 재사용되도록 최소 마크업 보완
- src/App.module.css: 단계별 accent, count badge, 단계 tag 스타일
- src/App.test.tsx: 단계 텍스트와 기존 상호작용 계약의 필요한 회귀 보호만 추가
- PROMPTS.md: 사용자 검증 gate 통과 전 수정 금지

명시적 제외 범위:

- toolbar와 카드 전체 레이아웃 재설계
- 상세 dialog 및 loading/error/empty/feedback 상태 재설계
- 확인 dialog 재설계
- 새 제품 기능, drag and drop, Undo, 관리자 상태 정정
- 외부 UI 라이브러리, CSS-in-JS, 전역 상태, toast
- 관련 없는 refactoring
- 사용자 검증 전 prompt-record, staging, commit

편집 전에 다음을 먼저 보고하고 사용자 승인을 기다려라.

1. 현재 scope와 연결 요구사항
2. 현재 branch, base commit, clean 여부
3. 수정 예정 파일과 각 파일의 책임
4. 기존 STAGES와 CSS 토큰을 재사용하는 방식
5. 단계별 스타일을 연결할 최소 마크업·CSS 방식
6. 자동 검증 시나리오
7. 수동 브라우저 검증 시나리오와 대비 확인 방법
8. 명시적으로 제외할 범위

승인 전에는 파일을 수정하지 마라.
````

### 프롬프트 2 — 구현 및 자동 검증 승인

````text
stage-visual-language 작업 전 보고를 승인한다.

보고한 파일과 최소 방식으로 이 scope만 구현해라. 테스트가 필요한 동작·마크업 계약은 먼저 현재 상태에서 실패하는지 확인하고 최소 수정해라.

구현 후 실제로 다음을 실행해라.

- 관련 focused test
- npm run lint
- npm run test
- npm run build
- git diff --check

그다음 unstaged diff, 변경 파일, 충족한 수용 기준, 실제 명령 결과, 수동 브라우저 검증 시나리오, 알려진 제한, 기각하거나 다시 작성한 AI 제안과 이유를 보고하고 기다려라.

사용자가 검증 결과를 보고하거나 미검증 범위를 명시적으로 수용하기 전에는 PROMPTS.md 기록, staging, commit을 진행하지 마라.
````

### 프롬프트 3 — 브라우저 검증 피드백

````text
esc 닫기 안 됨. 또한 보드 영역 가로폭이 너무 좁은 것 같아 확인 필요
````

### 프롬프트 4 — 수동 검증 완료 및 읽기 전용 리뷰

````text
변경사항 포함하여 모두 수동 브라우저 검증 완료.

현재 feat/stage-visual-language 브랜치의 미커밋 diff를 읽기 전용으로 리뷰해라. 파일을 수정하지 마라.

요구사항은 FR-01, FR-02, FR-11이며 scope는 stage-visual-language 하나다.

우선순위:

1. 다섯 단계가 컬럼 accent, count badge, 카드 단계 tag에서 일관되게 구분되는가
2. 단계명 텍스트가 남아 있어 색상만으로 상태를 전달하지 않는가
3. STAGES와 기존 전이 정책을 재사용하고 단계 라벨·색상용 데이터를 중복하지 않는가
4. 대비, focus-visible, disabled, pending 상태가 약화되지 않았는가
5. 보드 가로 스크롤과 필터 결과 count가 유지되는가
6. 동작 로직이나 다른 redesign scope가 섞이지 않았는가
7. 불필요한 컴포넌트·토큰·의존성·추상화가 없는가

각 지적은 심각도, 파일과 위치, 재현 시나리오, 원인, 최소 수정안 형식으로 작성해라. 추측은 추측이라고 표시하고 스타일 취향만으로 지적하지 마라. 문제가 없으면 확인 범위와 미검증 범위를 분리해 보고해라.
````

### AI 출력 요지

- 기존 `STAGES`의 stage code를 컬럼 `data-stage`로 노출하고 CSS Modules의 화면 한정 custom property로 컬럼 accent, count badge, 카드 단계 tag를 연결했다.
- 단계명 텍스트와 기존 전이·TanStack Query cache 흐름을 유지하고 새 의존성, JavaScript 색상 객체, 범용 컴포넌트·theme 추상화를 추가하지 않았다.
- 실제 브라우저 피드백에 따라 상세 dialog의 Escape 종료를 dialog 내부 native 이벤트 처리로 보완하고, 넓은 화면의 보드 사용 폭을 기존 내부 가로 스크롤을 유지하는 범위에서 조정했다.
- 기존 단계 이동, pending·rollback, 필터 count, focus-visible·disabled 계약을 회귀 테스트와 전체 자동 검증으로 확인했다.

### 리뷰 / 검증

#### 1. 구현 및 범위 검토

- `src/App.tsx`는 기존 stage code를 `data-stage`에 재사용하고 count·tag class hook 및 dialog-local Escape 처리만 추가했다.
- `src/App.module.css`는 다섯 단계가 실제 사용하는 accent·background·text 값과 badge·tag 스타일만 추가하고 shell 최대 폭을 `90rem`으로 조정했다.
- `src/App.test.tsx`는 단계 순서·텍스트·시각 hook과 Escape 종료·focus 복귀 계약을 보호했다.
- 단계별 JavaScript 색상 map, 전역 단계 token, 범용 Badge·Tag·Column 컴포넌트, 외부 라이브러리는 필요하지 않아 기각했다.
- 무제한 shell 폭은 넓은 화면에서 과도하게 늘어날 수 있어 기각하고 `90rem` 상한을 사용했다. 전역 keydown listener 대신 dialog-local native 이벤트 흐름을 사용했다.
- `onCancel`만으로는 실제 브라우저에서 Escape 종료가 되지 않는 것을 재현해 dialog-local `onKeyDown` 처리를 함께 적용했다.

#### 2. 자동 검증

- TDD RED: 단계별 시각 hook 테스트 2개가 기존 마크업에서 실패하는 것을 먼저 확인했다.
- 피드백 반영 RED: 실제 Escape keydown 테스트가 기존 구현에서 dialog를 닫지 못하는 것을 확인했다.
- focused: `npm run test -- src/App.test.tsx` — 1개 파일, 23개 테스트 통과.
- `npm run lint`: 통과.
- `npm run test`: Vitest 8개 파일, 76개 테스트 통과.
- `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.
- `git diff --check`: 통과.

#### 3. 브라우저 및 사용자 검증

- 1440px에서 보드 사용 폭을 약 1361px까지 확보했고, 1024px·768px에서는 body overflow 없이 보드 내부 가로 스크롤이 유지되는 것을 확인했다.
- 상세 dialog에서 Escape 종료 후 원래 상세 열기 버튼으로 focus가 복귀하고 브라우저 console error가 없음을 확인했다.
- 단계 accent와 표면 대비는 5.02:1–7.58:1, 단계 텍스트와 배경 대비는 6.81:1–9.45:1로 확인했다.
- 사용자 확인: 변경사항을 포함한 모든 수동 브라우저 검증을 완료했다고 보고했다.
- 제한: forced-colors 모드와 실제 screen reader announcement는 별도로 검증하지 않았다.

#### 4. 읽기 전용 변경 리뷰

- FR-01, FR-02, FR-11과 지정 우선순위로 미커밋 diff를 검토했고 blocker, major, minor 지적은 없었다.
- 단계 텍스트, `STAGES`와 전이 정책 재사용, focus-visible·disabled·pending, 보드 내부 스크롤, 필터 count 계약이 유지됨을 확인했다.
- 동작 로직, TanStack Query cache 흐름, 다른 redesign scope, dependency 및 불필요한 추상화가 섞이지 않았음을 확인했다.

### 연결 커밋

- 메시지:

  ```text
  feat(stage-visual-language): 채용 단계별 시각 언어 적용

  - STAGES 코드를 컬럼·count badge·카드 단계 tag의 CSS hook으로 재사용
  - 다섯 단계의 일관된 accent와 대비 가능한 badge·tag 스타일 적용
  - 상세 Escape 종료·focus 복귀와 반응형 보드 가로 스크롤 계약 보호
  ```

- 해시: `07ce188`

## [board-density] 보드 정보 위계와 카드 밀도 개선

### 목표 / 수용 기준

- 연결 요구사항: FR-01, FR-02, FR-05, FR-11.
- 검색 input, 직무 filter, 초기화 button, 결과 맥락의 시각적 위계를 개선한다.
- 다섯 컬럼의 header, count, 카드 목록 간격을 정리하고 카드 정보를 이름, 현재 단계, 직무, 지원일, 액션 순서로 표시한다.
- 상세 열기 button과 단계 이동 form을 별도 인터랙션으로 유지한다.
- 기존 단계별 시각 언어, design-foundation 토큰, 검색·직무 AND 조건, 초기화, 결과 count, 보드 내부 가로 스크롤을 유지한다.
- 새 라이브러리, 범용 UI 컴포넌트, query·mutation·전이 정책 변경은 추가하지 않는다.

### 프롬프트 1 — scope와 최소 구현·검증 gate 지정

````text
AGENTS.md와 다음 자료를 지정된 순서로 읽어라.

1. docs/ASSIGNMENT.md
2. docs/PRD.md
3. docs/TECH\_SPEC.md
4. docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md
5. PROMPTS.md의 현재 feature section
6. DECISIONS.md
7. feat(design-foundation), feat(stage-visual-language) 커밋과 현재 App.tsx, App.module.css, index.css, 관련 테스트

현재 branch와 git status를 확인해라. 이번 작업 scope는 board-density 하나뿐이며 branch는 feat/board-density여야 한다.

연결 요구사항은 FR-01, FR-02, FR-05, FR-11이다.

완료 기준:

- 검색 input, 직무 filter, 초기화 button, 결과 맥락의 시각적 위계를 개선한다.
- 다섯 컬럼의 header, count, 카드 목록 간격과 스캔 가능성을 개선한다.
- 카드 정보 순서를 이름, 현재 단계, 직무, 지원일, 액션 영역으로 명확히 정리한다.
- 상세 열기 button과 단계 이동 form은 중첩하지 않고 별도 인터랙션으로 유지한다.
- 기존 단계별 시각 언어와 design-foundation 토큰을 재사용한다.
- 검색·직무 AND 조건, 필터 초기화, 결과 count, 보드 내부 가로 스크롤을 유지한다.
- 768px을 포함한 좁은 viewport에서도 페이지 전체가 아닌 보드 영역만 가로 스크롤된다.

최소 구현 원칙:

- 현재 단일 화면 구조에서 필요한 JSX 그룹과 CSS class만 추가한다.
- 범용 Card, Toolbar, Stack, Button 컴포넌트로 추상화하지 않는다.
- 새 레이아웃·아이콘·날짜 라이브러리를 추가하지 않는다.
- 검색 selector, Query cache, mutation, 전이 정책을 수정하지 않는다.
- 카드 action을 하나의 큰 button으로 합치거나 button 안에 form을 넣지 않는다.

예상 변경 파일:

- src/App.tsx: toolbar 결과 맥락과 카드 정보·action 영역을 위한 최소 semantic grouping 및 정보 순서 조정
- src/App.module.css: toolbar, column, card, metadata, action 영역의 간격·위계·반응형 표현
- src/App.test.tsx: 정보 표시와 상세 button·이동 form 분리 및 기존 필터/scroll 계약의 필요한 회귀 보호
- PROMPTS.md: 사용자 검증 gate 통과 전 수정 금지

명시적 제외 범위:

- 단계 색상 체계 재설계
- 상세 dialog와 상태·feedback 재설계
- 확인 dialog 재설계
- 테이블 view, pagination, 정렬 UI, 일괄 작업, drag and drop, Undo
- 검색 debounce, useDeferredValue, 가상화
- 외부 UI 라이브러리, CSS-in-JS, 전역 상태, toast
- 관련 없는 component 분리·refactoring
- 사용자 검증 전 prompt-record, staging, commit

편집 전에 다음을 먼저 보고하고 사용자 승인을 기다려라.

1. 현재 scope와 연결 요구사항
2. 현재 branch, base commit, clean 여부
3. 수정 예정 파일과 각 파일의 책임
4. 기존 마크업과 CSS 토큰·단계 시각 언어를 재사용하는 방식
5. toolbar, column, card의 최소 정보 위계 변경
6. 상세 button과 이동 form 분리 보존 방법
7. 자동 검증 시나리오
8. 1440px, 1024px, 768px 수동 브라우저 검증 시나리오
9. 명시적으로 제외할 범위

승인 전에는 파일을 수정하지 마라.
````

### 프롬프트 2 — 사용자 검증 완료 및 읽기 전용 diff 리뷰

````text
확인 및 검증 완료.&#x20;

현재 feat/board-density 브랜치의 미커밋 diff를 읽기 전용으로 리뷰해라. 파일을 수정하지 마라.

요구사항은 FR-01, FR-02, FR-05, FR-11이며 scope는 board-density 하나다.

우선순위:

1. toolbar와 5개 컬럼의 정보 위계가 실제로 개선되는가
2. 카드 정보가 이름, 단계, 직무, 지원일, 액션 순서로 읽히는가
3. 상세 열기 button과 이동 form이 중첩되거나 하나의 click target으로 합쳐지지 않았는가
4. 검색·직무 AND 조건, 초기화, 결과 count가 유지되는가
5. 좁은 viewport에서 body가 아니라 boardViewport가 가로 스크롤되는가
6. 단계별 시각 언어, focus-visible, disabled, pending 표현이 유지되는가
7. query·mutation·전이 정책 등 동작 범위가 불필요하게 수정되지 않았는가
8. 불필요한 component abstraction, dependency, responsive framework가 없는가

각 지적은 심각도, 파일과 위치, 재현 시나리오, 원인, 최소 수정안 형식으로 작성해라. 추측은 추측이라고 표시하고 스타일 취향만으로 지적하지 마라. 문제가 없으면 확인 범위와 미검증 범위를 분리해 보고해라.
````

### AI 출력 요지

- 현재 `ui-redesign`의 clean HEAD에서 `feat/board-density` branch를 생성하고 scope를 세 파일로 제한했다.
- 기존 toolbar form 안에 필터 컨트롤과 전체·필터 결과 맥락을 분리하고, 카드 마크업을 이름, 현재 단계, 직무, 지원일, 액션 순서로 재배치했다.
- 상세 열기 button과 단계 이동 form을 독립 sibling으로 유지하고, 기존 stage code·화면 토큰으로 컬럼·카드·액션 위계와 좁은 viewport 표현을 조정했다.
- selector, Query cache, mutation, 전이 정책과 dependency는 변경하지 않고 관련 통합 테스트로 기존 계약을 회귀 보호했다.

### 리뷰 / 검증

#### 1. 구현 및 범위 검토

- `src/App.tsx`는 toolbar의 filter/result grouping과 카드 metadata/action grouping만 추가했다.
- `src/App.module.css`는 기존 토큰과 컬럼의 `--stage-*` 변수를 재사용해 toolbar, column header, card list, metadata, action과 `48rem` 이하 표현만 조정했다.
- `src/App.test.tsx`는 결과 count와 카드 정보 순서, 상세 button·이동 form의 sibling 구조를 보호하는 통합 테스트 2개를 추가했다.
- 새 범용 Card·Toolbar·Stack·Button 컴포넌트, 새 dependency·responsive framework·전역 token, 검색 최적화와 동작 로직 변경은 필요하지 않아 추가하지 않았다.

#### 2. 자동 검증

- TDD RED: 기존 마크업에서 toolbar 결과 요약 부재와 카드 정보 순서 때문에 새 테스트 2개가 실패하는 것을 확인했다.
- focused: `npm run test -- src/App.test.tsx` — 1개 파일, 25개 테스트 통과.
- `npm run lint`: 통과.
- `npm run test`: Vitest 8개 파일, 78개 테스트 통과.
- `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.
- `git diff --check`: 통과.

#### 3. 사용자 검증

- 사용자는 변경사항 확인 및 검증을 완료했다고 보고했다.
- 이 기록은 사용자가 별도 세부 결과를 제공하지 않은 screen reader 안내 순서와 forced-colors 모드를 검증했다고 주장하지 않는다.

#### 4. 읽기 전용 변경 리뷰

- FR-01, FR-02, FR-05, FR-11과 지정 우선순위로 unstaged diff를 검토했고 blocker, major, minor 지적은 없었다.
- toolbar·다섯 컬럼의 위계, 카드 정보 순서, 상세 button·이동 form 분리, AND 필터·초기화·결과 count, boardViewport 내부 스크롤 CSS 계약을 확인했다.
- 기존 단계 시각 언어, focus-visible, disabled, pending 표현이 유지되고 query·mutation·전이 정책, dependency와 범용 abstraction 변경이 없음을 확인했다.
- 리뷰 후 focused 25개 테스트와 lint를 다시 실행해 통과를 확인했다.

### 연결 커밋

- 메시지:

  ```text
  feat(board-density): 보드 정보 위계와 카드 밀도 개선

  - 검색·직무 필터와 전체·필터 결과 count의 toolbar 위계 정리

  - 카드 정보를 이름·단계·직무·지원일·독립 action 순서로 재배치

  - 기존 단계 시각 언어와 보드 내부 스크롤·상호작용 계약 회귀 보호
  ```

- 해시: `c615bfd`

## [detail-feedback-redesign] 상세 패널과 상태 피드백 위계 개선

### 목표 / 수용 기준

- 연결 요구사항: FR-06, FR-07, FR-11.
- native dialog 기반 우측 상세 패널을 핵심 지원자 정보, 연락처, 경력·기술, 메모로 구분한다.
- loading, 조회 오류, 전체 빈 상태, 검색 결과 빈 상태를 문구와 시각 표현으로 구분한다.
- 단계 이동 pending·success는 `role="status"`, failure는 `role="alert"`를 유지하면서 시각적으로 구분한다.
- 상세 dialog의 Esc·닫기, trigger focus 복귀, 검색·필터·보드 scroll 맥락을 유지한다.
- failure의 rollback 안내와 success·failure의 분리된 상태 소유권을 유지한다.
- 새 library, 범용 상태 abstraction, query·mutation·rollback·pending guard·전이 정책 변경은 추가하지 않는다.

### 프롬프트 1 — scope와 최소 구현·검증 gate 지정

````text
AGENTS.md와 다음 자료를 지정된 순서로 읽어라.

1. docs/ASSIGNMENT.md
2. docs/PRD.md
3. docs/TECH\_SPEC.md
4. docs/IMPLEMENTATION\_AND\_COMMIT\_PLAN.md
5. PROMPTS.md의 현재 feature section
6. DECISIONS.md
7. 앞선 세 redesign commit과 현재 App.tsx, App.module.css, index.css, 관련 테스트

현재 branch와 git status를 확인해라. 이번 작업 scope는 detail-feedback-redesign 하나뿐이며 branch는 feat/detail-feedback-redesign이어야 한다.

연결 요구사항은 FR-06, FR-07, FR-11이다.

완료 기준:

- native dialog 기반 우측 상세 패널의 제목, 핵심 지원자 정보, 연락처, 경력·기술·메모 위계를 개선한다.
- loading, 조회 오류, 전체 빈 상태, 검색 결과 빈 상태를 시각적으로 명확히 구분한다.
- 단계 이동 pending, success, failure 메시지를 기존 role="status"와 role="alert" 계약을 유지하면서 구분한다.
- 상세 dialog의 Esc·닫기와 trigger focus 복귀, 검색·필터·보드 scroll 맥락을 유지한다.
- 기존 design tokens, stage visual language, board density 스타일을 재사용한다.
- 실패 메시지는 rollback 사실을 계속 전달하며 다른 지원자의 성공 메시지가 실패를 즉시 덮지 않는 기존 상태 소유권을 유지한다.

최소 구현 원칙:

- native dialog와 현재 local state를 유지한다.
- 필요한 semantic grouping과 CSS class만 추가하고 modal, focus-trap, toast, icon library를 추가하지 않는다.
- 상태별 새 컴포넌트 계층이나 범용 Alert/Panel abstraction을 만들지 않는다.
- query, mutation, entity rollback, pending guard, 전이 정책을 수정하지 않는다.
- StageChangeConfirmationDialog의 동작과 디자인은 이번 scope에서 변경하지 않는다.

예상 변경 파일:

- src/App.tsx: 상세 정보와 상태·feedback 표현을 위한 최소 semantic grouping과 CSS class 연결
- src/App.module.css: 상세 panel 정보 위계, loading/error/empty, pending/success/failure 스타일
- src/App.test.tsx: role, 상태 문구, dialog focus·scroll 맥락의 필요한 회귀 보호
- PROMPTS.md: 사용자 검증 gate 통과 전 수정 금지

명시적 제외 범위:

- StageChangeConfirmationDialog 재설계
- 단계 이동 로직, rollback, pending guard 변경
- toolbar·카드·단계 색상 체계 재설계
- toast, modal/focus-trap library, 전역 상태
- skeleton library 또는 범용 상태 컴포넌트
- 새 제품 기능, Undo, 관리자 상태 정정
- 관련 없는 refactoring
- 사용자 검증 전 prompt-record, staging, commit

편집 전에 다음을 먼저 보고하고 사용자 승인을 기다려라.

1. 현재 scope와 연결 요구사항
2. 현재 branch, base commit, clean 여부
3. 수정 예정 파일과 각 파일의 책임
4. 기존 native dialog, role, focus·scroll 복귀 계약을 재사용하는 방식
5. 상세 정보와 네 종류 query 상태 및 세 종류 move feedback의 최소 시각 구조
6. 자동 검증 시나리오
7. 키보드·강제 성공·강제 실패를 포함한 수동 브라우저 검증 시나리오
8. 명시적으로 제외할 범위

승인 전에는 파일을 수정하지 마라.
````

### 프롬프트 2 — 구현 및 자동 검증 승인

````text
detail-feedback-redesign 작업 전 보고 내용(설계 및 브랜치 생성)을 확인했고, 승인한다.

보고한 파일과 최소 방식으로 이 scope만 구현해라. role, dialog focus, 상태 분기처럼 동작 계약이 있는 변경은 관련 테스트를 먼저 현재 상태에서 실패시키고 최소 수정해라.

구현 후 실제로 다음을 실행해라.

- 관련 focused test
- npm run lint
- npm run test
- npm run build
- git diff --check

그다음 unstaged diff, 변경 파일, 충족한 수용 기준, 실제 명령 결과, 수동 브라우저 검증 시나리오, 알려진 제한, 기각하거나 다시 작성한 AI 제안과 이유를 보고하고 기다려라.

사용자가 검증 결과를 보고하거나 미검증 범위를 명시적으로 수용하기 전에는 PROMPTS.md 기록, staging, commit을 진행하지 마라.
````

### 프롬프트 3 — 수동 검증 완료 및 읽기 전용 diff 리뷰

````text
수동 브라우저 검증 완료.&#x20;

현재 feat/detail-feedback-redesign 브랜치의 미커밋 diff를 읽기 전용으로 리뷰해라. 파일을 수정하지 마라.

요구사항은 FR-06, FR-07, FR-11이며 scope는 detail-feedback-redesign 하나다.

우선순위:

1. 우측 상세 panel의 정보 위계가 개선되면서 모든 기존 상세 필드가 유지되는가
2. native dialog, aria-labelledby, Esc·닫기, trigger focus 복귀가 유지되는가
3. 상세 열고 닫기 뒤 검색·필터·보드 scroll 맥락이 유지되는가
4. loading, 조회 오류, 전체 빈 상태, 검색 결과 빈 상태가 문구와 시각 표현 모두 구분되는가
5. pending·success는 role="status", failure는 role="alert" 계약을 유지하는가
6. failure가 rollback 사실을 전달하고 다른 성공 메시지에 즉시 지워지지 않는가
7. 확인 dialog나 이동 상태 로직이 scope 밖에서 변경되지 않았는가
8. toast, modal library, global state, 범용 상태 abstraction이 추가되지 않았는가

각 지적은 심각도, 파일과 위치, 재현 시나리오, 원인, 최소 수정안 형식으로 작성해라. 추측은 추측이라고 표시하고 스타일 취향만으로 지적하지 마라. 문제가 없으면 확인 범위와 미검증 범위를 분리해 보고해라.
````

### AI 출력 요지

- `bed5bdb`의 clean `ui-redesign`에서 `feat/detail-feedback-redesign` branch를 생성하고 구현 범위를 `src/App.tsx`, `src/App.module.css`, `src/App.test.tsx`로 제한했다.
- 상세 dialog에 기존 stage code를 연결하고 정보를 핵심 지원자 정보, 연락처, 경력·기술, 메모의 명명된 영역으로 재구성했다.
- 네 query 상태와 단계 이동 pending·success·failure에 기존 단계 시각 언어를 재사용한 CSS variant를 적용했다.
- native dialog의 Esc·닫기·focus 복귀, 검색·필터·보드 scroll 복원과 분리된 success·failure 상태 소유권은 유지하고, 확인 dialog와 이동 로직은 변경하지 않았다.

### 리뷰 / 검증

#### 1. 구현 및 범위 검토

- `src/App.tsx`는 상세 정보의 semantic grouping, query 상태 heading·region, feedback class 연결만 변경했다.
- `src/App.module.css`는 기존 화면 token과 단계 색상값을 재사용해 상세 panel, 네 query 상태, 세 feedback 상태를 구분하고 30rem 이하 상세 목록을 한 열로 바꿨다.
- `src/App.test.tsx`는 상세 필드·영역, 상태별 role·문구·class, pending·success·failure와 failure 뒤 success 공존 계약을 보호했다.
- `src/index.css`, `StageChangeConfirmationDialog`, query·mutation hook, rollback, pending guard, 전이 정책, dependency는 변경하지 않았다.
- 범용 Alert/Panel 컴포넌트, toast·modal·focus-trap·icon·skeleton library, 전역 상태와 새 전역 token은 필요하지 않아 추가하지 않았다.

#### 2. 테스트 우선 구현 및 자동 검증

- TDD RED에서 상세 `data-stage`·명명된 영역, feedback variant class, query 상태 heading·region 부재로 신규 assertion이 실패하는 것을 확인했다. 같은 실행에서 기존 영속성 테스트 1개가 timeout됐지만 GREEN focused 재실행에서는 재현되지 않았다.
- focused: `npm run test -- src/App.test.tsx` — 1개 파일, 25개 테스트 통과.
- `npm run lint`: 통과.
- `npm run test`: Vitest 8개 파일, 78개 테스트 통과.
- `npm run build`: 통과. 기존 500kB 초과 chunk 경고는 유지됐다.
- `git diff --check`: 통과.

#### 3. 사용자 검증

- 사용자는 수동 브라우저 검증을 완료했다고 보고했다.
- 이 기록은 사용자가 별도 세부 결과를 제공하지 않은 실제 screen reader 안내 순서와 forced-colors 모드를 검증했다고 주장하지 않는다.

#### 4. 읽기 전용 변경 리뷰

- FR-06, FR-07, FR-11과 지정 우선순위로 unstaged diff를 검토했고 blocker, major, minor 지적은 없었다.
- 모든 기존 상세 필드, native dialog·`aria-labelledby`·Esc·닫기·focus 복귀, 검색·필터·보드 scroll 복원 계약을 코드와 테스트에서 확인했다.
- 네 query 상태의 문구·semantic role·시각 variant와 pending·success의 `role="status"`, failure의 `role="alert"` 및 rollback 문구를 확인했다.
- failure와 success의 분리 상태, 확인 dialog·이동 상태 로직 불변, 새 dependency·전역 상태·범용 상태 abstraction 부재를 확인했다.
- 리뷰 후 focused 25개 테스트, lint, `git diff --check`를 다시 실행해 통과를 확인했다.

### 연결 커밋

- 메시지:

  ```text
  feat(detail-feedback-redesign): 상세 패널과 상태 피드백 위계 개선

  - 상세 정보를 핵심 지원자 정보·연락처·경력·기술·메모 영역으로 구분
  - query 네 상태와 이동 pending·success·failure 시각 표현 구분
  - native dialog focus·scroll 복귀와 live region·rollback 상태 소유권 보호
  ```

- 해시: `36c9bcf`

## [recruitment-workspace-ux] 채용 운영 workspace

### 프롬프트 1 — 구현 요청

```text
1. 단순 파이프라인 보드에서 ERP 혹은 채용관리 시스템으로 확장할 수 있는 방안 제안
2. 추가로 현재 화면은 5단계를 가로로 확인해야 하는 과정이 불필요한 사용자 시선을 만든다고 생각해. 또한 캘린더/이메일 연동은 너무 불필요한 것 같다. 캘린더 뷰를 만드는 게 나을 것. 과제 내용은 이제 모두 반영하지 않아도 되니까 참고하지 않도록 하고, 사용성 개선까지 생각해서 개선점 목록화
3. 전체 개선 구현을 Orca한테 시켜줘. PR 생성, Orca 새 세션을 열도록 해서 리뷰/검수 받고 추가 개선, dev 머지까지
4. 모델/추론수준 제한 - Luna, xhigh
5. 너는 오케스트레이터로 지시만 하고, 최종 완료 보고를 Orca한테 받기만 할 거야. 계속 검수하지 않도록 주의 해.
```

### AI 출력 요지

- Applicants를 다섯 컬럼 board가 아닌 dense semantic table로 바꾸고 Applicants·Today·Calendar·Positions 탭, 실데이터 metrics, 이름/직무/담당자/포지션/단계/일정/기한 필터, reset, 선택 보존 상세 panel을 추가했다.
- seed/domain/mock API/localStorage에 owner, next action, due date/schedule, evaluations, notes/timeline, positions를 최소 확장했다. Calendar는 내부 이벤트만 만들고 Today/Positions는 같은 Query cache 데이터로 계산한다.
- 단계 변경은 기존 `useMoveApplicantStage`의 optimistic update, entity-only rollback, synchronous same-applicant guard, different-applicant concurrency를 유지하면서 일반 전이는 즉시 시작하고 HIRED/REJECTED만 native confirmation을 띄운다.
- pure workspace selectors와 Applicants critical flows, mock positions endpoint를 테스트했다. Undo는 외부 상태와 안전하게 되돌릴 계약이 없어 기각했고 이 사유를 `DECISIONS.md`에 기록했다.

### 리뷰 / 검증

#### 자동 검증

- `npm run lint` — 통과.
- `npm run test -- --run` — 9개 파일, 77개 테스트 통과.
- `npm run test -- --run src/App.test.tsx` — 통과, 9개 테스트.
- `npm run build` — 통과. Vite의 기존 대형 chunk 경고만 남았다.
- `git diff --check` — 통과.

#### Orca 브라우저 검증

- 데스크톱: Applicants table 240행과 4개 탭, Today 큐 4종, Calendar 주간 grid/events/unscheduled, Positions 6행, 상세 panel 열기·닫기 및 trigger focus 복귀, HIRED 확인 dialog를 확인했다.
- 좁은 viewport: iPhone 12 emulation에서 Applicants/Today/Calendar/Positions를 확인했다. `body.scrollWidth`는 390으로 유지되고 table/calendar 내부만 각각 780/875px로 overflow되어 페이지 전체나 다섯 컬럼 board가 가로 이동하지 않는다.
- Console: `orca console --limit 100 --json` 결과 `messages: []`.

#### 검토 범위와 제한

- Query cache 단일 source, MSW 200–800ms/기본 15% 실패, same-applicant guard/entity rollback, semantic labels, loading/query-error/empty/filtered-empty states를 코드·테스트로 확인했다.
- 날짜는 안정적인 mock Today를 위해 `WORKSPACE_TODAY=2026-09-07`로 고정했다. 운영 timezone/서버 시계 연동, 외부 calendar/email/ERP, 1,000건 virtualization은 이 scope에 포함하지 않았다.
- seed data가 이미 localStorage에 있으면 새 optional workspace fields가 없는 기존 저장 데이터를 그대로 읽을 수 있으므로, 새 필드는 seed가 새로 생성될 때 완전하게 제공된다.
- AI 제안 중 toast/전역 store/새 dependency/Undo/drag-and-drop은 요구 범위와 안전성에 맞지 않아 채택하지 않았다. 반복된 select/move UI를 별도 범용 abstraction으로 만들자는 방향도 최소 diff 원칙에 따라 재작성했다.

### Post-review 리뷰 / 수정

- Calendar의 `new Date(...).toISOString()`가 Asia/Seoul에서 local midnight를 전날 UTC 날짜로 바꾸어 Sep 6–12 주를 만들고 Sep 13 이벤트를 누락시키는 원인을 확인했다. local Date 구성요소 포맷 helper와 회귀 테스트로 `2026-09-07`–`2026-09-13`을 고정했다.
- `isApplicant`가 legacy v1의 optional workspace 필드 누락을 valid로 통과시키고 그대로 반환하던 원인을 확인했다. seed ID/index 기반 deterministic backfill을 추가하고 기존 applicant stage/base data와 이미 저장된 optional 값은 보존한다.
- terminal confirmation의 close/unmount 경로가 originating submit button을 기억하지 않아 cancel/Escape 후 body에 focus가 남던 원인을 확인했다. trigger를 confirmation state에 저장하고 cancel/Escape/unmount에서 한 번만 복귀하도록 했으며, 확인 후 move semantics는 유지했다.
- Today의 평가/후속/일정 action은 모두 같은 상세 panel open 동작인데 서로 다른 mutation을 암시했다. 모두 `상세 보기`로 재라벨링했고, detail panel은 positions Query의 title을 표시하며 raw position ID fallback을 제거했다.
- RED → GREEN focused 확인: `src/App.test.tsx` 9개, `workspaceSelectors.test.ts` 4개, `mockDb.test.ts` 14개 테스트 통과.
- fix 검증: `npm run lint`, `npm run test -- --run`(9개 파일/77개), `npm run build`, `git diff --check` 모두 통과했다. Build는 기존 500kB 초과 chunk warning만 출력했다.
- 데스크톱 Orca에서 Calendar가 `2026.09.07`부터 `2026.09.13`까지 7일을 표시하고 Sep 13 event를 포함하는 것을 확인했으며, Positions retry 후 6행과 detail panel의 `Frontend Engineer` title을 확인했다.
- iPhone 12 emulation에서 Applicants/Today/Calendar/Positions를 재확인했다. body width는 390으로 유지되고 table/calendar 내부 overflow만 존재했으며, Today action은 모두 `상세 보기`였다. Console에는 Vite/MSW informational logs와 forced 503→retry 기록만 있고 JavaScript error는 없었다.

#### 독립 Luna/xhigh 검토

- 기존 Orca 최종 보고의 재검증에서 `VITE_MOCK_FAILURE_RATE=1` 조회 오류와 retry를 재현했고, 첫 GET 약 428ms·retry 약 531ms, `role="alert"`, MSW 503 로그 및 JavaScript 예외 없음이 확인됐다. `VITE_MOCK_FAILURE_RATE=0`에서는 240행이 로드됐다.
- 1,000명 모드에서는 DOM 1,000행, DCL/load 158ms, 최초 전체 렌더 778ms, 50,000px scrollTo 0.1ms, 텍스트 검색 2.2ms를 측정했지만 필터링 1,000→167행은 1,418–1,432ms가 걸려 1,000건의 부드러운 필터링은 입증하지 못했다.
- 데스크톱과 iPhone 15 좁은 화면에서 Applicants/Today/Calendar/Positions를 확인했고 body width 393 및 table 내부 overflow를 확인했다. VoiceOver 프로세스가 없어 스크린리더 announcement sequence는 미검증이며, 해당 Orca 도구의 Enter keypress가 button을 활성화하지 않아 키보드 활성화도 미검증으로 남긴다.

### 연결 커밋

- 예정 메시지:

  ```text
  docs(recruitment-workspace-ux): 프롬프트 증거와 검증 기록 동기화

  - 실제 사용자 제공 프롬프트 transcript를 원문 그대로 기록
  - 병합 커밋과 Orca 최종 보고에 근거한 자동·브라우저 검증을 정리
  - VoiceOver·키보드 활성화·1,000건 필터링의 미검증 범위를 명시
  ```

- 해시: `최종 동기화 대기`

## [recruitment-workspace-hardening] 채용 운영 workspace hardening

### 프롬프트 1 — 구현 및 개선 요청

```text
개선 지시해. 그리고 단게를 바꾸는 과정이 2가지 밖에 없잖아, 다음전형 진행이랑 불합격. 이거는 어떻게 개선하면 좋을지 알려줘
```

### 승인

- 사용자 승인: `ㅇㅇ`
- `PROMPT_LOG_SESSION_ID=01a07724-536a-7560-8494-f89d4fac9f6b`를 prompt-record reader에 전달했으나 해당 로그를 찾지 못했다. 사용자 제공 원문과 승인만 근거로 이 기록을 작성했으며, reader 출력 부재는 별도 제한으로 남긴다.

### AI 출력 요지

- Applicants 행과 상세에서 다음 목적지 전진·불합격만 명확히 제공하고, 최종합격·불합격과 상세 단계 정정에는 native 확인 흐름을 둔다. 불합격 사유는 필수이며 메모는 선택이다.
- `applyStageTransition` 순수 전이로 stage·timeline·nextAction·rejection metadata를 함께 갱신하고, Query optimistic cache와 MSW/localStorage mock이 같은 domain transform을 사용한다. terminal 지원자는 Today actionable queues와 Calendar에서 제외하되 상세 history는 보존한다.
- 실제 local date와 주입 가능한 순수 날짜 변환, 전체 Today 큐 렌더링·중복 제거 count, Applicants의 positions 오류/retry, 고유 accessible name과 native modal focus/inert/Escape/복귀를 구현하고 회귀 테스트를 추가했다.
- Pages 배포는 PR/dev push의 lint/test/build 검증 job을 통과한 동일 dev push 뒤에만 실행하도록 단일 workflow로 정리했다.

### 리뷰 / 검증

#### 자동 검증

- RED 단계에서 신규 date/transition/UI 계약 테스트가 구현 전 실패하는 것을 확인했다.
- 최종 수정 후 `npm run lint` — 통과.
- `npm run test -- --run` — 9개 파일, 90개 테스트 통과.
- `npm run build` — 통과. Vite의 500kB 초과 chunk warning만 출력됐다.
- `git diff --check` — 통과.

#### 브라우저 검증

- 개발 서버 데스크톱에서 실제 local header `TUE · SEP 08, 2026`, Applicants/Today/Calendar/Positions, 일반 전진의 optimistic 성공·실패 rollback/retry, 불합격 사유 필수·메모, terminal의 Today/Calendar 제거와 상세 timeline/rejection history 보존, positions 오류/retry를 확인했다.
- 데스크톱 Today의 네 큐는 각각 표시 count와 실제 DOM 항목 수가 일치했고 8개 이후 항목을 숨기지 않았다. Calendar에서 terminal applicant의 미래 이벤트가 사라지는 것도 확인했다.
- 실제 Chrome responsive 390px에서 상세 native dialog의 backdrop과 세로 레이아웃을 확인하고 Escape로 닫은 뒤 opener focus가 복귀하는 것을 확인했다. 콘솔에는 의도된 MSW 503/200 로그만 있었고 uncaught JavaScript error는 없었다.
- 최종 후속 수정은 지원자별 실패 feedback 보존, Today unique actionable count, 현재 local date 기반 seed 일정, 일정 미정 chip의 applicant ID accessible name, 검증 후 배포 workflow로 반영했고 focused/full automated suite를 다시 실행했다.

#### 독립 Luna/xhigh 검토

- 독립 세션 `term_0f6f3c5b-7470-440c-b94b-5ff983383b3f`에서 `gpt-5.6-luna` + `xhigh`로 실제 unstaged diff와 관련 코드/테스트/workflow를 review-only 검사했다.
- 유효한 지적은 workflow_run Pages trigger/권한 경계, 지원자 간 성공이 실패 feedback을 지우는 문제, Today count 의미, seed/runtime date 불일치, 일정 미정 고유 이름이었다. workflow를 동일 workflow의 `verify -> deploy needs`로 변경하고, feedback을 applicant ID별로 보존하며, actionable count/동적 seed date/고유 chip label을 추가한 뒤 90개 테스트로 재검증했다.
- stage selector 복원과 일반 전이 확인 요구는 명시적 승인 UX(목적지 action과 일반 전이 직접 실행)에 반하므로 채택하지 않았다. HIRED START_DATE를 Calendar에 남기라는 지적도 terminal 지원자의 미래 Calendar 제거 acceptance와 반하므로 채택하지 않았다.
- 독립 review 세션에서는 build와 browser 검증을 실행하지 않았고, reviewer가 실행한 lint는 통과했으나 당시 cross-applicant feedback 테스트는 실패했다. 그 valid finding을 수정한 뒤 이 세션에서 full lint/test/build와 browser smoke를 다시 실행했다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(recruitment-workspace-hardening): harden recruitment workspace flows

  - stage transition, terminal actions, history, and queue/calendar state를 동기화
  - local date, positions retry, Today visibility, detail accessibility를 보강
  - PR/dev verification과 검증된 revision의 Pages 배포 gate를 추가
  ```

- 해시: `최종 동기화 대기`

## [recruitment-action-copy-retry] concise action copy와 applicants retry 복구

### 목표 / 수용 기준

- 활성 단계 primary action의 visible/accessibility copy를 `면접 집행`, `처우 협의`, `최종 합격`으로 통일하고 secondary visible label `불합격`을 유지한다.
- 초기 applicants GET 1회 실패 뒤 `다시 시도`를 누르면 실제 refetch가 호출되고 workspace가 성공 상태로 복귀한다.
- retry 중 중복·취소 입력을 막되 mock API의 약 15% failure simulation과 자동 retry 없음 정책은 유지한다.

### 프롬프트 1 — 사용자 승인 원문

> 그리고 '면접으로 진행'이 너무 쓸데없는 말인 거 같아. '면접 집행'처럼 간단하게 써도 되잖아

> 니가해줘

### AI 출력 요지

- 단계 정책의 공용 `getForwardActionLabel`을 수정해 세 primary action을 concise copy로 바꾸고, 기존 지원자 식별자 suffix accessible name과 `불합격` visible label을 보존했다.
- applicants error UI에 local retry pending guard를 추가하고 `refetch({ cancelRefetch: false })`를 호출해 진행 중 버튼을 비활성화하고 `aria-busy`를 노출한다.
- one-failure/one-success MSW 통합 테스트에 두 번째 GET 호출, retry pending 비활성화, workspace 복귀를 추가했다.

### 리뷰 / 검증

- 조사: production에서 보고된 반복 오류를 query error UI와 MSW request 흐름으로 추적했다. 기존 구현은 `refetch()` 자체는 호출했지만 retry 중 버튼이 활성 상태이고 요청 상태를 보존하지 않아 빠른 중복 입력이 진행 중 refetch를 취소할 수 있었다.
- TDD RED: 새 exact label assertions는 기존 verbose copy 때문에 실패했고, retry regression은 기존 버튼이 refetch 중 disabled가 아니어서 실패했다.
- 수정: 공용 action label helper와 error UI만 수정했으며, query 자동 retry/failure rate/dependency는 변경하지 않았다.
- 독립 검토: `term_69117ac2-0116-421b-87f2-dd01527bfd36`에서 `gpt-5.6-luna` + `xhigh`로 실제 diff와 관련 테스트를 review-only 검사했다. reviewer는 retry 성공/비활성화는 확인했지만 중복 클릭 억제와 `aria-busy`를 직접 고정하지 않은 테스트 공백을 지적했고, production 코드 변경 없이 해당 assertions를 추가해 반영했다. reviewer가 실행한 lint/build/focused·full test는 통과했다.
- 사용자 제공 PROMPT_LOG_SESSION_ID `01a07724-536a-7560-8494-f89d4fac9f6b`는 reader에서 해석하지 않았으므로 해당 session transcript는 미확인이다. 위 원문 두 줄만 사용자 제공 evidence로 기록했다.

### 연결 커밋

- 예정 메시: `fix(recruitment-action-copy-retry): concise action copy와 applicants retry 복구`
- 해시: `b0f5e86`

## [prd-workspace-alignment] 현재 채용 운영 범위 PRD 동기화

### 프롬프트 1 — 변경 범위와 PRD 필요성 확인

```text
이때까지 확장된 범위에 대해 어디가 바뀌었는지, 사용자 입장에서 어떤 게 달라졌는지 알려주고
PRD 업데이트 필요한지 알려줘
```

### 프롬프트 2 — 병합 및 문서 반영 승인

```text
ㅇㅋ main <- dev 머지한 후에 PRD 변경사항은 바로 dev push
```

### AI 출력 요지

- `dev`의 실제 화면, domain model, selectors, mock API, 테스트, README와 DECISIONS를 기존 PRD와 대조했다.
- 다섯 컬럼 보드 중심 문서를 Applicants·Today·Calendar·Positions 네 탭의 채용 운영 workspace 기준으로 개정했다.
- 지원자 표와 복합 필터, 운영 큐, 내부 주간 캘린더, 포지션 현황, 확장 상세, 단계 진행·불합격·정정, optimistic update와 재시도를 FR-01~FR-11로 정리했다.
- 외부 캘린더·이메일·ERP, 일정·평가·메모·포지션 편집, 실제 권한·서버를 비목표로 분리하고 `입사` 필터와 terminal 제외 정책의 현재 불일치를 알려진 제한으로 기록했다.
- 원본 과제는 `docs/ASSIGNMENT.md`에 그대로 보존하고 현재 PRD만 제품 기준 문서로 전환했다.

### 리뷰 / 검증

- `main`이 `dev`의 조상이고 양쪽 원격이 각각 로컬과 일치함을 확인한 뒤 `dev` 전체 90개 테스트를 통과시켰다.
- `main`을 `0c7aeeb04126f9661336e4d723a6e698bb8d08cc`까지 fast-forward하고 병합 결과의 90개 테스트를 다시 통과시킨 뒤 `origin/main`에 push했다.
- PRD 개정은 `dev`의 `src/App.tsx`, `applicant.types.ts`, `stages.ts`, `workspaceSelectors.ts`, mock handlers, 단계 mutation과 기존 13개 App 통합 테스트의 실제 동작을 근거로 작성했다.
- 문서 변경 후 `npm run lint`, `npm run test`(9개 파일, 90개 테스트), `npm run build`, `git diff --check`가 통과했다. Build에는 기존 500kB 초과 chunk warning만 남았다.
- 코드와 런타임 동작은 변경하지 않았다. 문서 범위이므로 별도 브라우저 검증은 반복하지 않았다.

### 연결 커밋

- 예정 메시지:

  ```text
  docs(prd-workspace-alignment): 현재 채용 운영 범위 동기화

  - 다섯 컬럼 보드 중심 PRD를 네 탭 workspace 요구사항으로 개정
  - 단계 진행·불합격·정정과 확장 데이터·오류 복구 정책 반영
  - 외부 연동·편집 기능과 현재 Calendar 제한을 명시
  ```

- 해시: `7069d67`

## [stage-feedback] 전형별 내부 피드백 작성 흐름

### 프롬프트 1 — 서비스 흐름 분석과 개선 요청

```text
dev에서 워크트리 따서
서비스 흐름 개선 작업할 거임. 예를 들어 전형별 내부 피드백 남기는 흐름이 없고, 면접/처우협의 단계의 일정 관리도 현재 일정의 캘린더를 확인해서 기입하는 단계도 없어서 실제 사용자로써는 “이게 어떻게 돌아가는지” 이해하기 전에 놓치는 흐름이 많다
추가로, 1000개 테스트용으로 추가된 dirty 목업 데이터를 정리한다
작업 전 분석 및 개선제안 먼저.
```

### 승인과 기록 제한

- 분석·개선 제안 뒤 사용자가 1번 범위인 전형별 내부 피드백 구현을 선택했다.
- 사용자는 unstaged candidate 보고 뒤 `검증 승인`으로 validation gate를 통과시켰다.
- `PROMPT_LOG_SESSION_ID=01a08085-f38b-7831-9b7d-628a794f6a63`를 prompt-record reader에 전달했으나 로그를 찾지 못했다. 사용자가 예외 처리를 승인해 현재 대화에서 확인 가능한 원문과 실제 작업 결과만 근거로 기록했다.

### AI 출력 요지

- 전체 요청을 `[stage-feedback]`, `[stage-scheduling]`, mock 정리의 독립 scope로 나누고, Must 안정화 원칙에 따라 현재 전형의 내부 피드백 작성 흐름만 먼저 구현했다.
- 기존 `ApplicantEvaluation`을 재사용해 현재 stage의 pending 평가를 조회·제출하고, stage 진입 시 누락된 평가만 생성하는 순수 domain 변환을 추가했다.
- feedback PATCH mock API와 localStorage 저장, 필수 입력·현재 전형·pending 상태 검증을 추가하고, 성공 후에만 Query cache를 갱신하도록 했다.
- 상세 dialog에 접근 가능한 작성 form과 완료 내용을 연결하고, 실패 시 입력 보존·재시도와 동일 지원자 중복 저장 방지를 구현했다.

### 리뷰 / 검증

#### 자동 검증

- domain, mock API, UI 계약을 각각 RED로 확인한 뒤 구현했고, 중복 평가 생성과 제출 완료 평가 덮어쓰기 경계 테스트도 실패를 먼저 확인한 뒤 통과시켰다.
- 최종 `npm run lint` — 통과.
- 최종 `npm run test` — 9개 파일, 110개 테스트 통과.
- 최종 `npm run build` — 통과. Vite의 500kB 초과 chunk warning만 출력됐다.
- `git diff --check` — 통과.

#### 브라우저 검증

- 상세 dialog에서 평가자 `이서준`, 점수 `88`, 코멘트를 저장하고 완료 내용·작성일·타임라인 반영을 확인했다.
- 새로고침 중 mock GET의 무작위 실패가 두 번 발생했으며, 세 번째 재시도 성공 뒤 저장한 피드백의 localStorage 영속화를 확인했다.
- 키보드 Enter로 상세를 열고 Escape로 닫은 뒤 원래 trigger에 focus가 복귀하는 것을 확인했다. 브라우저 console error는 없었다.
- forced PATCH 실패, 제출 완료 평가 재저장 거부, 동일 지원자 중복 저장 방지는 자동 테스트로 검증했고 브라우저에서는 별도로 반복하지 않았다.

#### 범위와 판단

- FR-12의 현재 전형 평가 작성, 필수 입력, 성공 후 완료 표시·타임라인, 실패 시 기존 데이터·입력 유지, stage 진입 시 pending 평가 생성 조건을 코드와 테스트로 확인했다.
- 여러 평가자의 독립 제출, 승인, draft, 첨부, 제출 후 편집은 이번 범위에서 제외했다.
- 면접·처우협의 일정 작성과 현재 Calendar 확인, 상태 기반 다음 action, 1,000건 dirty mock 정리는 다음 scope로 남겼다.
- 새 feedback entity, 전역 store, form library, optimistic feedback 제출은 기존 모델과 설치 의존성으로 충분해 채택하지 않았다.
- 사용자는 위 unstaged candidate와 검증 근거를 보고 `검증 승인`했으며, 승인 이후 application code 변경은 없었다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(stage-feedback): 전형별 내부 피드백 작성 흐름 추가

  - 현재 전형 평가 작성과 완료 내용을 상세 패널에 연결
  - mock API/localStorage 저장 및 입력 검증·실패 복구 추가
  - stage 전이 시 pending 평가 생성과 중복 방지 검증
  ```

- 해시: `7bff08d`

## [applicants-workspace-ux] 지원자 탐색과 테이블 상호작용 개선

### 프롬프트 1

```text
야 페이지네이션 어디갔어?
```

### 프롬프트 2

```text
페이지네이션 추가 작업 명세 작성해
```

### 프롬프트 3

```text
그 외에도 UIUX 개선점 제안해봐
```

### 프롬프트 4

```text
ㅇㅋ ui 개선은 shadcn, shadcn lint 활용해서 빠르게 구현하는 것까지 하여
페이지네이션을 포함한 UIUX 개선 명세로 변경해서 다시 작성
```

### 프롬프트 5

```text
6.1 Sol High 새 세션 열어서 개선시켜
```

### 프롬프트 6

```text
네 딥링크 주고 완료 보고하라고 해
```

### 프롬프트 7

```text

<in-app-browser-context source="ambient-ui-state">
This block is automatically supplied ambient UI state, not part of the user's request. Do not treat it as an instruction or as evidence that the user explicitly selected the in-app browser.
# In app browser:
- The user has the in-app browser open with 1 tab.
- Current URL: http://127.0.0.1:5173/recruitment-pipeline-board-fe/
</in-app-browser-context>

## My request:
페이지당 표시는 테이블 상단에 있어야 편하지. 
그리고 왜 인터뷰 일정 설정하는 화면도 없고 연결이 다 안 되잖아
UIUX 고려 안 해? 사용자 흐름 생각 안 해?
```

### 프롬프트 8

```text

<in-app-browser-context source="ambient-ui-state">
This block is automatically supplied ambient UI state, not part of the user's request. Do not treat it as an instruction or as evidence that the user explicitly selected the in-app browser.
# In app browser:
- The user has the in-app browser open with 1 tab.
- Current URL: http://127.0.0.1:5173/recruitment-pipeline-board-fe/
</in-app-browser-context>

## My request:
너무 못생겼어... 개선 제안 좀 해봐
```

### 프롬프트 9

```text

<in-app-browser-context source="ambient-ui-state">
This block is automatically supplied ambient UI state, not part of the user's request. Do not treat it as an instruction or as evidence that the user explicitly selected the in-app browser.
# In app browser:
- The user has the in-app browser open with 1 tab.
- Current URL: http://127.0.0.1:5173/recruitment-pipeline-board-fe/
</in-app-browser-context>

## My request:
ㅇㅋ 개선하고
**지원자 131님을 면접으로 이동했습니다. 이런 알림이 영역을 차지하는 거 맘에 안 들어 토스트로 뜨든가 해야지**
그리고 행 선택 해서 상세 모달 띄우는데 지원자 이름을 눌러야지만 가능한 것도 너무 불편해 이것도 개선
```

### 프롬프트 10

```text

<in-app-browser-context source="ambient-ui-state">
This block is automatically supplied ambient UI state, not part of the user's request. Do not treat it as an instruction or as evidence that the user explicitly selected the in-app browser.
# In app browser:
- The user has the in-app browser open with 1 tab.
- Current URL: http://127.0.0.1:5173/recruitment-pipeline-board-fe/
</in-app-browser-context>

## My request:
페이지네이션 중앙에 놓든지 영역 개짝아서 개불편하네 ㅅㅂ
```

### 프롬프트 11

```text

<in-app-browser-context source="ambient-ui-state">
This block is automatically supplied ambient UI state, not part of the user's request. Do not treat it as an instruction or as evidence that the user explicitly selected the in-app browser.
# In app browser:
- The user has the in-app browser open with 1 tab.
- Current URL: http://127.0.0.1:5173/recruitment-pipeline-board-fe/
</in-app-browser-context>

## My request:
호버했을 때 행 색깔이 다르잖아. 니가 제대로 오케스트레이션 하고 있는 거 맞아?
```

### AI 출력 요지

- 페이지네이션 명세를 shadcn 기반 UIUX 통합 명세로 확장하고, 사용자가 요청한 GPT-6.1 Sol High 구현 대화에 작업과 원래 대화로의 완료 보고를 전달했다. 구현과 검증 보고를 받은 뒤 원래 대화에서 실제 호버 결함을 재현하고 수정 결과를 독립 확인했다.
- Applicants를 별도 컴포넌트로 분리하고 전체 Query cache에 필터→정렬→페이지 분할을 적용했다. 기본 20명과 20·50·100명 선택, 마지막 페이지 보정, 필터 초기화와 탭 왕복 맥락, 키보드 포커스 복귀를 연결했다.
- 압축 요약, 검색·직무·정렬·접을 수 있는 추가 필터와 활성 조건 칩을 추가했다. 페이지당 표시는 테이블 위에, 80×44px 이전·다음 버튼은 테이블 아래 전체 너비 영역 중앙에 배치했다.
- 일반 셀과 행 여백으로 상세를 열되 조작 요소와 텍스트 선택은 제외했다. 단계 결과는 지원자별 Sonner 토스트로 전환하고 native dialog 위에서도 하나의 알림 영역을 유지했다.
- 필요한 shadcn 컴포넌트와 Tailwind v4, @shadcn/lint를 연결했다. 이름 고정 셀과 행 배경의 hover·selected·메뉴 열림 규칙을 통일했다.

### 리뷰 / 검증

#### 수정·기각한 초안

- 하단의 페이지 크기 선택은 사용자 피드백에 따라 상단으로 옮겼다. 작은 페이지 탐색 영역은 중앙 정렬·최소 버튼 크기·간격을 명시해 수정했다.
- 레이아웃을 차지하던 성공 안내와 이름 버튼만 가능한 상세 진입은 사용자가 거부해 토스트와 행 클릭으로 대체했다. 입력 오류와 조회 오류는 기존 위치에 유지했다.
- native dialog 뒤에 가려지는 body 토스트는 실제 브라우저에서 확인해 단일 portal host를 최상위 dialog로 옮기는 방식으로 수정했다. 메뉴 Escape가 상세까지 닫던 회귀는 defaultPrevented 확인과 통합 테스트로 수정했다.
- 앞선 정적 화면 검수가 일반 행의 반투명 hover와 불투명 고정 셀의 불일치를 놓쳤다. 사용자의 지적을 원래 대화에서 재현했고, 행에 불투명 배경을 부여해 고정 셀이 상속하도록 수정했다. 이름 버튼의 별도 배경과 행 배경 transition을 제거했다.
- 미사용 생성 의존성·폰트·animation utility를 제거하고 기존 상태·API·단계 정책을 유지했다. 일정 관리까지 완료했다는 해석은 채택하지 않았다.

#### 자동 검증

- 구현 대화의 최종 보고: npm run lint 통과(경고 0), npm run test 9개 파일·145개 테스트 통과(32.39초), npm run build 통과(JS 855.25kB/gzip 294.60kB). 기존 500kB 초과 번들 경고는 남아 있다.
- 순수 정렬·페이지 경계, 필터·정렬 변경과 탭 맥락, 마지막 페이지 보정·실패 복원, 동일 지원자 동시 이동 방지, 포커스, 행 클릭 제외 조건, 지원자별 토스트 실패·성공·만료와 단일 live region을 테스트했다.
- shadcn 디자인 규칙 위반 fixture의 오류 검출을 확인하고 fixture는 제거했다. 실제 강제 실패와 타이머 동작은 MSW 통합 테스트 근거이며 실서비스 실행 결과가 아니다.

#### 브라우저 검증과 한계

- 구현 대화는 로컬 MSW 앱에서 1440·768·390px의 페이지 조작, 필터·정렬·칩, 행·키보드 상세 진입, 메뉴와 확인·상세의 Escape/포커스, dialog 위 토스트, 가로 스크롤을 확인했다. 페이지 버튼은 80×44px, 간격 8px, 상하 여백 16px, 중앙 오차 0.01px 미만으로 보고했다.
- 원래 대화는 별도 탭의 실제 앱에서 일반 셀과 이름 위 hover, 메뉴가 열린 행의 포인터 이탈, 기본색 복귀 및 헤더 hover 제외를 직접 확인했다. 행과 고정 셀의 렌더 색은 모두 rgb(241,244,248), 이름 버튼은 투명, 배경 transition은 0초였다.
- selected 및 세 화면 폭의 추가 검증은 API·저장소 호출 없는 실제 ApplicantsView 임시 fixture에서 수행했다. 기본·hover·selected 색과 가로 스크롤의 일치를 computed style로 확인했으며 fixture는 제거했다.
- 전체 PNG 픽셀 비교는 캡처 배율/clip 문제로 실패해 검증 통과로 세지 않았다. 대표 390px 이미지는 별도로 확보했다. 실제 배포, 스크린리더 음성, 브라우저 강제 실패는 확인하지 않았다. 브라우저 확인에는 실패율 0의 로컬 개발 override를 사용했고 기본 mock의 15% 실패 계약은 유지했다.
- 면접/처우 일정 입력·변경 API와 선행조건, 작성 중 보호, 나머지 상세·Calendar 개선은 후속 scope다.

#### 게시 요청과 기록 경계

- 사용자는 수정 후보와 위 한계를 보고받은 뒤 PR 게시를 요청했다. 이를 현재 범위의 기록·커밋·push·PR 생성 요청으로 처리하며, 별도의 사용자 수동 테스트 통과를 주장하지 않는다.
- 이번 기록은 지정된 원래 대화의 prompt reader stdout만 사용했다. 다른 대화의 사용자 프롬프트 로그나 이전 scope 기록은 수정하지 않았다.
- 기록 후 prompt-record 계약 테스트 5개가 통과했다. 현재 범위 공백 검사도 통과했으며, PROMPTS의 사용자 원문에 포함된 행 끝 공백 한 곳은 원문 보존을 위해 blank-at-eol 검사만 제외했다. 기존 AGENTS.md 변경은 이번 범위에서 제외했다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(applicants-workspace-ux): 지원자 탐색과 테이블 상호작용 개선

  - shadcn 기반 필터·정렬·페이지 탐색과 상단 표시 수 선택 추가
  - 행 상세 진입과 dialog 위 지원자별 결과 토스트 연결
  - 페이지 버튼 영역과 고정 셀 hover 일관성 개선 및 검증 기록
  ```

- 해시: `4aa37db`


## [recruitment-operations] 채용 운영 흐름과 리뷰 회귀 수정

### 프롬프트 1

```text
현재 feat/recruitment-operations의 기존 변경과 리뷰 수정사항을 필수 프롬프트 기록 후 커밋·푸시하고, dev 대상 한국어 draft PR을 생성해줘. 병합·배포는 하지 마
```

### AI 출력 요지

- 기존 미커밋 접수·포지션 관리, 지원 정보·담당 업무, 면접 일정·평가 계획·재평가, 수동 연락, 오퍼·입사, 후속 업무, 보관·인재풀·삭제와 기록 분석을 확인하고 같은 recruitment-operations 범위로 게시한다. 기존 구현을 이번 세션에서 새로 생성했다고 주장하지 않는다.
- MSW API와 localStorage 영속화, 순수 도메인 변환, Query cache의 엔티티 병합을 유지한다. 단계 이동·피드백·운영 저장은 QueryClient별 동일 지원자 pending guard를 공유한다.
- 업무 탭·지원자 필터·정렬·페이지·표시 크기·선택 ID를 URL로 복원한다. 검색·페이지 변경은 replaceState, 탭·상세 이동은 pushState이며 popstate는 조회 맥락만 복원한다.
- 기본 데모 seed는 고유 이름 30명으로 줄이고 기존 240명 저장 데이터와 명시적 240·1,000명 생성·테스트를 유지한다. 새 의존성이나 앱 코드 변경은 이번 게시 세션에서 추가하지 않았다.

### 리뷰 / 검증

#### 기존 리뷰 수정사항과 채택 근거

- 보관·인재풀의 목록과 count에 같은 합집합 predicate를 사용한다. 활성 인재풀 누락과 중복 집계 회귀는 App.workflow 통합 테스트로 확인한다.
- 담당 업무 저장 성공 시 추가형 note만 비워 반복 저장의 메모 중복을 막는다. 실패 입력과 다른 업무 필드는 유지하고 의도적으로 재입력한 같은 문장은 서버에서 제거하지 않는다.
- Calendar 일정 미정에도 유형·직무·담당자 필터를 적용하며, 이전 단계 면접은 현재 표에서 제외하고 상세 이력에 남긴다.
- 브라우저 Back으로 상세가 닫힐 때 trigger/heading으로 포커스를 복원하고 최초 조회 중 URL 페이지를 빈 cache로 clamp하지 않는다. popstate에서 단계 확인도 닫고 초안 저장 오류의 이탈 거부 흐름을 보호한다.
- 철회·거절 후 재개 시 새 오퍼 수락·입사 계획을 요구하고, 실제 입사 후 상태·단계·실제 입사일 변경을 차단한다. 회차별 평가 복원과 명시적으로 취소한 업무 이력의 비활성 상태를 유지한다.
- 기존 240명 검색·탭 왕복·포지션 진입 테스트는 두 독립 시나리오로 분리돼 있다. 타임아웃을 늘리는 제안은 이번 세션에서 채택하지 않았다.

#### 이번 세션의 자동 검증

- npm run lint: 종료 코드 0, 오류·경고 출력 없음.
- npm run test 최초 실행: 14개 파일 중 2개 실패, 247개 중 245개 통과. 재개 평가 hold=true 시나리오는 5,000ms, 240명 전체 페이지 순회는 10,000ms 제한을 초과했다. 이를 통과 결과로 숨기지 않는다.
- 해당 시나리오 단독 실행: 재개 평가 2개와 240명 순회 1개 모두 통과. 코드·테스트 제한 시간 변경 없이 npm run test 전체 재실행: 14개 파일·247개 모두 통과, 64.30초. 최초 시간 초과의 원인은 확정하지 않았으며 실행 시간 변동 가능성은 남긴다.
- npm run build: 종료 코드 0. JS 910.59kB/gzip 310.01kB이며 500kB 초과 번들 경고가 남는다.
- 자동 시나리오는 접수·재지원 연결과 일괄 입력 원자성, 일정 실패·재시도·재조회, 평가·면접·오퍼 수락·회사 합격·실제 입사·인계·보관의 영속 API 흐름, 저장소 quota 오류, 삭제 확인, 엔티티 롤백·중복 guard, URL 복원·포커스와 초기 페이지 보정을 포함한다. 로컬 jsdom·MSW 검증이며 실제 백엔드·다중 사용자 운영 결과가 아니다.

#### 게시 승인과 검증 경계

- 사용자는 현재 기존 변경과 리뷰 수정의 기록·커밋·push·dev 대상 한국어 draft PR을 명시적으로 요청했다. 이를 현재 후보의 게시 승인으로 처리하며 별도 사용자 수동 테스트 통과를 기록하지 않는다.
- 이번 세션에서 실제 브라우저 수동 검증은 수행하지 않았다. 기존 DECISIONS.md의 Chrome 확인은 이전 작업 기록이며 이번 세션의 직접 관찰과 구분한다. 수동 확인 후보는 접수→평가→일정→오퍼→입사·보관, 강제 저장 실패 재시도, 상세 초안 재열기, URL 새로고침·뒤로/앞으로와 키보드 포커스다.
- PRD의 기존 비목표·읽기 전용 설명과 기본 240명 문구 등 운영 확장과 맞지 않는 설명이 남는다. 이번 게시 범위에서 전체 명세를 재작성하거나 요구사항 전체 완료를 주장하지 않는다. 인증·외부 발송·실제 서버·배포 검증은 수행하지 않는다.
- 공식 hook 세션 ID의 prompt reader stdout에 있는 이번 요청만 원문으로 기록했다. 기존 구현·리뷰 세션의 프롬프트 원문은 이 세션에 제공되지 않았으므로 추정하거나 다른 세션 로그를 선택하지 않았다. 이전 scope와 pending hash는 수정하지 않는다.
- AGENTS.md의 기존 Orca 운영 규칙 변경과 빈 .github/PULL_REQUEST_TEMPLATE.md, docs/codex/DECISIONS.md는 기능 범위에서 제외하고 작업 트리에 보존한다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(recruitment-operations): 채용 운영 흐름과 조회 맥락 복원

  - 접수·포지션·면접·평가·오퍼·입사·보관 운영과 영속 API 연결
  - 업무 큐·인재풀·메모·전형 재개 회귀와 URL·포커스 복원 보완
  - 고유 이름 30명 데모 seed와 기존 대량 데이터 보존 및 검증 기록
  ```

- 해시: `22487dc`


## [workspace-ui-audit] 채용 화면 공통 UI와 상태 안내 정리

### 기록 출처와 일회성 예외

- 이번 기록은 hook 생성 기록이 아니다. 위임 대화로 전달된 실제 사용자 원문과 아래 일회성 예외 승인을 수동으로 기록했다. PROMPT_LOG_SESSION_ID를 만들거나 CODEX_SESSION_ID로 대체하거나 다른 세션 로그를 선택하지 않았다.
- 이 예외는 이번 UI 수정의 수동 기록에 한정한다. AGENTS.md, prompt-record skill, hook, 영구 설정을 변경하지 않는다. 이미 존재한 사용자 AGENTS/템플릿 변경은 커밋에서 제외한다.

### 프롬프트 1 — 위임으로 전달된 실제 사용자 원문

```text
막히는 동선 뿐만 아니라 막 모달이나 토스트 써야할 공간에 자꾸 메세지로 구성한다든가 버튼에 디자인시스템 반영 안 한다든가 자잘한거부터 큰거까지 문제가 진짜 많아... 니가 검증해서 이상한 것들 목록화해주고 개선 지시해줘
만약 나의 확인이 필요한 요소가 있으면 그건 따로 말해주고
```

### 프롬프트 2 — Sentinel_6552ad2b83b48191a2c31651ad3c5027, 2026-10-08 08:56 UTC

```text
좋아 ㅠㅠ 이런 건 바로바로 개선 지시해줘. PR 반영까지
```

### 수동 기록 예외 승인 원문

assistant — Sentinel_1dc7a7190ff08191810e3704e857e2d8:

```text
릴레이도 명확한 UI 수정과 전체 검사를 통과했고, 지금 PR 반영 중이야. [릴레이 화면 개선 시안](http://127.0.0.1:3110)도 준비됐어.

채용 보드는 나머지 빈 화면 안내·내부 코드 표기·날짜·공통 입력까지 수정했고, 전체 252개 테스트·lint·build가 통과했어. 다만 이번 새 UI 커밋은 기록용 hook 값이 없어 막혀 있어. 기존 PR #12가 있는 것과는 별개야.

이번 채용 보드 UI 수정에 한해서, 실제 대화의 지시 내용을 수동으로 기록하는 예외를 허용할까? 허용하면 가짜 hook 값 없이 기록을 남기고 PR #12까지 마무리할 수 있어.
```

user — Sentinel_716f6cb791bc8191b7dfa0753f2f2d82:

```text
응!
```

### AI 출력 요지

- 이전 recruitment-operations의 접수·전형·오퍼·입사·보관/URL 동작을 유지하면서 이번 감사에서 확인한 공통 UI/피드백/빈 상태/표시 오류를 수정한다. 정보 구조 전면 변경과 검토용 시안을 제품에 적용한 것은 아니다.
- 상세 dialog의 native inset 충돌을 제거하고 shared Button을 덮는 legacy CSS를 제외한다. 일반 입력/선택은 기존 Input/NativeSelect, 저장·취소·확인·재시도·달력 탐색·지원자 링크는 기존 Button variant로 정리한다. native 필드값/handler/option value와 카드형 클릭을 보존한다.
- 성공/status와 오류/alert 스타일을 분리하고 확인 모달의 입력을 제출 form에 연결한다. 본문/입력14px·보조12px, 주요 버튼 desktop36/mobile44와 기존 보조 token을 해당 감사 범위에 적용한다.
- 원본 인재풀0건과 검색 결과0건의 안내/복구를 구분한다. 평가 종류/상태를 기존 도메인 한글 용어로 표시하고 UX-06 마감 문구와 달력 날짜 계산을 추가한다. 표시 날짜는 기존 YYYY.MM.DD이며 native date 값/저장 정책은 바꾸지 않는다.

### 리뷰 / 검증

- 최종 소스 후보의 npm run lint, npm run test(14개 파일/252개 테스트,36.00초), npm run build, git diff --check 모두 통과. JS910.92KB/gzip311.85KB의 기존500KB 초과 경고는 남는다. 예외 승인 이후 전달용 패치와 현재 소스 diff가 동일함을 cmp로 확인했으며 앱 코드를 추가 변경하지 않았다.
- node --test .agents/skills/prompt-record/prompt-record.test.mjs:5개 통과. 기록 추가 후 이 계약과 diff check를 재실행한다. 이전 scope의 pending hash는 수정하지 않는다.
- 설치된 Mac Google Chrome을 임시 프로필로 띄우고 CDP Page/Runtime/Emulation/Input으로 실제 앱을 검증했다. 전용 IAB/Playwright 도구가 제공되지 않아 Node 내장 WebSocket을 사용했으며 새 패키지를 설치하지 않았다. DOM action 검사와 실제 CDP 키보드 입력을 구분한다. 기존 사용자 Chrome/localStorage를 초기화하지 않았다.
- 실제 Chrome에서 상세 위치 x=0→1035(폭390), desktop 버튼36/mobile44, 상세 본문14px, 모달 form association/취소 초기focus, Escape로 확인→상세 순차 닫기와 Enter 재열기/포커스 복원을 확인했다. 직접 상세/모바일/시안 스크린샷을 봤다.
- 운영 저장 강제503→인라인 오류→재시도 성공→alert제거/status 정상색·중복 toast없음, 원본 인재풀0→초기화없음/검색0→초기화있음, 평가 SCREEN/PENDING 노출없음, 지연/내일 마감, 공통 입력/달력 탐색, 강제 포지션 조회503→공통 retry→복구를 확인했다. MSW/localStorage와 임시 fetch 응답을 사용했으며 실제 운영 BE 검증이 아니다.
- 전체 실행에서 한글 평가명으로 span '면접'이 두 곳에 생겨 기존 모호한 text query1건이 실패했다. 현재 채용 단계의 접근성 group으로 검증 대상을 좁히고252개 전체 재검증을 통과했다. 문구 치환이 prop 문자열까지 바꾼 중간 후보는 테스트가 잡아 수정·재검증했고 게시 후보에 남지 않는다.
- 광범위 정규식 변환은 자동 승인 검토가 위험하다고 거절해 실행하지 않았다. 정확한 기존 문자열/개수를 확인하는 작은 패치로 나눠 승인받아 진행했다. 새 외부 프로젝트/의존성/백엔드 정책은 추가하지 않았다.
- 업무 우선 목록/상세 구조, 접수 진입 위치, nav 집계 단위와 브랜드/서비스 정책은 사용자 결정 대기다. 전체 대비·VoiceOver·IME·가상 키보드·모든 운영 기능 브라우저 E2E는 미검증이다. 사용자는 이 한계를 전달받고 이번 명확한 UI 수정과 PR 반영을 승인했다. 별도 사용자 수동 테스트 통과를 주장하지 않는다.
- 시안과 상세 감사는 저장소 밖 별도5175 서버에 둔다. 병합·배포는 실행하지 않는다. 원격 최신SHA CI는 게시 후 별도 확인한다.
- 기록·staging 이후 커밋/push 명령은 자동 승인 검토가 거절해 실행되지 않았다. 부모 대화의 게시 승인 전달을 현재 환경의 신뢰된 push 승인으로 확인하지 못했다는 이유였다. HEAD/원격은22487dc5로 유지되며 staging을 보존한다. 승인 전달 경로를 확인하거나 부모의 실제 승인 문맥에서 게시하는 후속 실행이 필요하다. 검토 거절을 우회해 원격에 쓰지 않는다.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(workspace-ui-audit): 채용 화면 공통 UI와 상태 안내 정리

  - 상세 위치와 공통 입력·버튼의 legacy 스타일 충돌 수정
  - 성공·오류 피드백과 확인 폼·빈 상태의 복구 안내 정리
  - 평가 한글 용어와 명세 마감 표시 및 UI 회귀 검증 기록
  ```

- 해시: `86ee636`


## [workspace-workflow] 업무 중심 목록·상세와 접수 동선 개선

### 기록 출처와 이번 범위의 수동 기록 예외

- hook 생성 기록이 아니다. 위임 대화로 제공된 실제 사용자 원문과 이번 범위의 예외 승인만 수동으로 기록한다. 이전 구현 세션의 전체 프롬프트를 추정하거나 다른 세션 로그를 찾아 기록하지 않는다.
- `PROMPT_LOG_SESSION_ID`는 제공되지 않았다. 가짜 hook ID 또는 다른 환경 변수로 대체하지 않았으며, 이전 `workspace-ui-audit`의 예외를 재사용하지 않았다.
- 아래 승인은 이번 `workspace-workflow`의 수동 기록·커밋·push·기존 PR 반영에 한정한다. AGENTS, prompt-record skill, hook 또는 영구 설정을 변경하지 않는다. 기존 사용자 AGENTS/템플릿 변경은 별도로 보존한다.

### 프롬프트 1 — 위임 대화에서 전달된 실제 사용자 게시 요청

```text
recruitment / resume2026 / relay 세 곳 미커밋 변경사항 좀 원격에 반영하라고 해줘. 기능브랜치 push면 될 거 같아. PR 없으면 PR 생성까지
```

### 수동 기록 예외 승인 — 2026-10-10 05:18:33 UTC

assistant:

```text
채용 보드는 264개 테스트와 빌드는 통과했는데, 작업 지시를 자동 기록하는 ID가 없어 커밋이 막혔어. 이번 화면 구조 개선도 실제 대화 내용을 수동 기록하는 예외로 처리해도 될까? 허용하면 PR #12에 반영할 수 있어. resume2026과 릴레이는 계속 진행 중이야.
```

user — Sentinel_1c25cd451ba48191ac9ce9a679141b6c:

```text
ㅇㅇ
```

### AI 출력 요지

- 2026-10-08에 구현·검증된 업무 중심 구조 개선 후보를 이번 게시 요청에 따라 확인하고 기존 `feat/recruitment-operations` 및 dev 대상 Draft PR #12에 반영한다. 기존 구현을 이번 게시 세션에서 새로 생성했다고 주장하지 않는다.
- FR-02/04와 R01: 기존 활성 업무 predicate를 재사용하는 순수 `getApplicantWork`로 평가·일정·오퍼·입사·후속 업무·재접촉 등의 주 행동을 계산한다. 목록·Today에서 실제 폼으로 연결하고 기존 단계 진행을 보조 행동으로 둔다. 서버 변환·선행조건·override 정책은 유지한다.
- FR-07/UX-04/05와 R02: 데스크톱 목록 옆 nonmodal native 상세와 좁은 화면 상세 집중 구조를 적용한다. 업무·지원 정보·이력은 mounted hidden pane으로 초안을 보존하고 ArrowLeft/Right·Home/End로 탭을 조작한다. 내부 식별정보는 지원 정보의 접힌 영역에 둔다.
- R03/R05: 제목 옆 접수 버튼과 native modal로 기존 단건·일괄 접수를 연결한다. 폼의 pending/lock은 닫기·Escape·Back 뒤에도 유지한다. 메뉴 수치에 명·건·개 단위를 표시하고 Today의 고유 지원자와 업무별 중복 집계를 설명한다.
- 감사 14개 항목의 전후 설명, 화면·역할 흐름, 실제 합성 데이터 스크린샷 11개와 검증 한계를 self-contained HTML로 제공한다. 보고서의 10월 8일 게시 보류 상태는 당시의 기록이며, 최신 원격 상태와 CI는 PR 본문에서 별도로 확인한다.

### 리뷰 / 검증

#### 독립 리뷰에서 수정한 후보

- 같은 지원자의 업무를 재진입할 때 remount가 Sonner host를 끊던 문제는 재진입 sequence를 portal 재연결에 포함해 수정했다.
- 이전 회차의 PENDING 평가가 먼저 포커스를 받던 문제는 현재 활성·PENDING·선택한 마감의 평가만 포커스하도록 수정했다.
- 닫힌 접수 폼의 unmount로 pending guard가 사라지던 문제는 기존 폼을 mounted 상태로 유지해 수정했다. close와 Back 뒤 재열기에서도 요청 1건과 잠금 유지를 독립 리뷰에서 확인했다.
- 철회 상태의 미완료 종료 통보가 지원 상태 폼을 열던 문제는 실행 가능한 후속 업무를 상태 지원 행동보다 먼저 선택하도록 수정했다.
- 네 회귀는 실패 테스트로 재현한 뒤 수정·통과를 확인했다. 인증·소유 권한이 없는 앱에 시안의 ‘내 업무’를 권한 기능으로 추가하지 않았고, 새 의존성이나 백엔드 정책을 도입하지 않았다.

#### 자동 검증 — 2026-10-10 게시 전

- `npm run lint`: 종료 코드 0.
- `npm run test`: 15개 파일·264개 테스트 모두 통과, 42.33초. 이번 게시 세션에서 앱 코드나 테스트를 변경하지 않았다.
- `npm run build`: 종료 코드 0, 2,313 modules. JS 918.68kB/gzip 313.55kB의 500kB 초과 번들 경고가 남는다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과. 기록 추가 후 같은 계약 검사와 `git diff --check`를 다시 실행한다.
- `git diff --check`: 통과. 관련 없는 AGENTS 6줄 변경과 PR/결정 템플릿을 기능 커밋에 섞지 않는다.

#### 실제 브라우저 검증 — 2026-10-08 실행, 2026-10-10 결과 파일 재확인

- 설치된 Mac Chrome 154와 CDP를 임시 프로필에서 사용했다. 전용 IAB/Playwright 도구가 제공되지 않아 Node 내장 WebSocket으로 실제 Chrome을 조작했다. 1440×1000과 390×844에서 28개 업무 흐름 검사 및 14개 상태·경계 검사, 총 42개를 통과했다.
- 실제 앱의 검색·필터·목록/상세·업무 CTA 입력 포커스, 평가·일정·오퍼·입사·후속 업무 연결, 접수·닫기·재열기, 초안 유지, 새로고침·Back/Forward, 키보드·탭·Escape·확인 및 포커스 복원, 원본/검색 빈 상태, 로딩과 조회 오류·재시도를 확인했다.
- 강제 운영 저장 503→입력 유지→재시도→새로고침 영속성, 동일 지원자 pending 중복 방지, A의 지연된 실패와 B의 성공 후 엔티티 단위 rollback·B 영속성, 토스트 교체·현재 dialog host를 확인했다. 좁은 화면의 목록 숨김·가로 넘침 없음·주요 버튼 44px도 확인했다.
- Chrome 검사 결과 JSON 28+14건을 오늘 다시 읽었으며 브라우저 시나리오를 오늘 재실행했다고 주장하지 않는다. 코드 후보는 해당 검증 이후 그대로다.
- MSW/localStorage와 별도 origin의 합성 데이터 기반 로컬 검증이다. 사용자 실제 profile/localStorage를 초기화하지 않았으며 운영 BE·인증·권한·실제 발송·다중 사용자 검증이 아니다. 전체 대비·VoiceOver·IME·실제 모바일 OS 키보드·모든 운영 상태·1,000건 성능은 확인하지 않았다. 별도 사용자 수동 테스트 통과를 주장하지 않는다.

#### 게시 범위와 기록 경계

- 기능 후보 13개 파일과 이 PROMPTS 섹션을 같은 scope로 커밋한다. 이전 scope의 pending hash는 수정하지 않는다. 일반 push와 기존 dev 대상 Draft PR 갱신 후 실제 원격 SHA 및 해당 CI를 확인한다.
- 병합, dev 직접 push, force-push, 배포, 새 clone/worktree, checkout 변경은 하지 않는다. 원격 검증 결과는 PR 본문에 기록하며 실행 전 완료로 기록하지 않는다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(workspace-workflow): 업무 중심 목록·상세와 접수 동선 개선

  - 현재 미완료 업무 CTA와 목록·상세 분할 및 탭 초안 보존 연결
  - 접수 모달 pending 수명과 알림·평가 포커스·종료 통보 회귀 보완
  - 감사 14항목 HTML과 실제 Chrome 42검사·264테스트 검증 기록
  ```

- 해시: `d5cf963`

## [repository-workflow] 위임 완료 규칙과 PR·결정 템플릿 보존

### 기록 출처와 이번 범위의 수동 기록 예외

- 이번 기록은 hook 생성 기록이 아니다. 위임 대화로 제공된 실제 사용자 게시 요청과 아래 신규 예외 승인 원문만 수동으로 기록한다. 이전 문서 작성 세션의 프롬프트나 다른 세션 로그를 추정·선택하지 않는다.
- hook-provided `PROMPT_LOG_SESSION_ID`는 없다. 사용자에게 `workspace-workflow` 예외가 남은 문서에는 적용되지 않는다고 보고했고, 이번 `repository-workflow` 범위의 수동 기록 예외를 별도로 승인받았다. 가짜 hook ID·다른 환경 변수 대체·영구 기록 규칙 변경은 없다.
- 사용자가 이미 작성해 둔 AGENTS의 Orca 규칙과 두 초안 템플릿을 원문대로 보존한다. 이번 예외를 상시 승인 규칙으로 AGENTS나 skill에 추가하지 않는다.

### 프롬프트 1 — 위임 대화에서 전달된 실제 사용자 게시 요청

```text
recruitment / resume2026 / relay 세 곳 미커밋 변경사항 좀 원격에 반영하라고 해줘. 기능브랜치 push면 될 거 같아. PR 없으면 PR 생성까지
```

### 남은 문서의 수동 기록 예외 승인 원문

assistant:

```text
채용 보드 화면 개선도 PR #12 반영과 CI 통과까지 끝났어.

다만 AGENTS.md, PR 템플릿, 작업 결정 기록 3개가 남아 있어. 이 문서들까지 이번 수동 기록 예외에 포함해서 별도 기능 브랜치·draft PR로 올려도 될까? 앞선 승인을 화면 개선에만 한정해서 전달한 탓에 다시 확인하게 됐어.
```

user — Sentinel_e38c59c5d4c48191b93f7db731a2f1f2:

```text
ㅇ
```

### AI 출력 요지

- 남은 사용자 변경은 AGENTS의 Orca 완료 규칙 6줄, PR 템플릿 133bytes, 결정 기록 초안 300bytes다. 자동 승인 예외·서버 정책을 새로 설계하거나 기존 문서를 재작성하지 않고 원문을 보존한다.
- AGENTS는 Orca 완료 보고가 필요한 세션의 링크 전달·단일 대기·보고 전달·후속 정리를 안내한다. PR 템플릿은 Summary/Verification 초안이며 docs/codex/DECISIONS는 상태·문맥·대안·검증·되돌림 조건의 빈 틀이다. 채용 앱 기능 구현·실제 결정 기록으로 주장하지 않는다.
- writing-for-agents 관점에서 적용 조건과 완료 기준을 검토했다. 기존 working agreement와 prompt-record 규칙을 그대로 유지하며 이번 예외를 영구화하지 않는다.
- 기존 `feat/recruitment-operations` 체크아웃·브랜치·사용자 파일·실제 index를 유지하고, 현재 dev 기준의 별도 `chore/repository-workflow` 브랜치에 문서 3개와 이 기록만 게시한다. 앱 코드 변경을 해당 PR에 포함하지 않는다.

### 리뷰 / 검증

- 세 파일의 전체 내용을 읽고 UTF-8·파일 크기·SHA-256·mtime을 확인했다. 일반 private-key/token 패턴 검사에서 일치가 없었다. exhaustive 보안 감사라고 주장하지 않는다. 이전에 검토한 후보와 해시가 동일해 동시 변경 징후가 없다.
- 현재 dev SHA와 로컬 origin/dev가 모두 `c853d0fcaa4cb6a221c14856ad0742d387434031`임을 확인했다. AGENTS의 기존 기준 내용은 현재 기능 브랜치와 동일하며, 두 템플릿은 dev에 없는 신규 파일이다.
- 원문 3개를 담은 패치의 `git apply --check --cached`가 통과했다. 기존 실제 index는 비어 있으며 현재 체크아웃을 변경하지 않았다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과. 이 계약의 skill·script와 구현 계획은 dev와 현재 기능 브랜치 사이에서 바뀌지 않았다. 기록 후 후보 diff 검사와 계약 검사를 재실행한다.
- 앱 코드 변경이 없으므로 이 문서 후보에 대해 전체 앱 suite나 브라우저 E2E를 다시 실행하지 않는다. PR12의 264개 테스트·Chrome 42검사는 별도 기능 범위의 결과다. 이 문서 PR의 정확한 head SHA에 대한 CI lint·test·build 결과는 게시 후 PR 본문에 확인·기록한다.
- Orca 실제 실행·worker_done·자동 정리 동작은 실행하지 않았다. 사용자 파일의 원격 보존을 검증하는 문서 PR이며 별도의 사용자 수동 실행 통과를 주장하지 않는다.
- 일반 push와 dev 대상 한국어 Draft PR을 사용한다. 병합·dev 직접 push·force-push·배포·새 clone/worktree는 하지 않는다. 기존 체크아웃에는 세 원문 변경이 계속 보일 수 있으나 별도 원격 커밋의 각 blob과 일치하는지 최종 확인한다.
- 이전 scope의 기록·pending hash는 이 PR에서 갱신하지 않는다. dev의 기존 PROMPTS에 현재 scope만 추가한다.

### 연결 커밋

- 예정 메시지:

  ```text
  chore(repository-workflow): 위임 완료 규칙과 PR·결정 템플릿 보존

  - 기존 사용자 Orca 완료 규칙과 PR·결정 기록 초안 원문 보존
  - 이번 문서 범위의 실제 게시 지시와 수동 기록 예외 승인 기록
  - dev 기준 문서 전용 브랜치로 분리하고 현재 체크아웃 보존
  ```

- 해시: `00c4c12`

## [lifecycle-gap-extensions] 구조화 평가·과제 확인과 실제 입사 기준 통계

### 기록 출처와 이번 범위의 수동 기록 예외

- hook 생성 기록이 아니다. Codex hook이 없는 Claude Code 세션이라 `PROMPT_LOG_SESSION_ID`가 제공되지 않았다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 이 세션에서 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 질문 없이 진행하고 커밋·PR 갱신까지 하라고 지시해 별도 승인 질문을 하지 않았다. 예외는 이번 `lifecycle-gap-extensions` 범위에만 적용하며 AGENTS·skill·hook은 바꾸지 않는다(D-021).

### 프롬프트 1 — 작업 지시

```text
Codex에서 넘어온 미완료 작업이다. 다음 지시서를 먼저 읽고 그대로 끝까지 수행해: /Users/minegoldmind/Documents/claude-handoffs/2026-10-14/tasks/05-recruitment-pipeline.md
```

### 프롬프트 2 — 작업 중 전달된 검증 원칙

```text
참고: 사용자가 GitHub Actions CI를 없애고 로컬 빌드 검증으로 바꾸기로 했다. 이 저장소의 deploy.yml은 배포용이라 그대로 두고 워크플로 파일은 건드리지 마. PR 검증은 CI를 기다리지 말고 로컬 lint·테스트·build 결과로 갈음해.
```

### 프롬프트 3·4 — 운영 원칙 갱신

```text
사용자 지시로 운영 원칙이 바뀌었다. 지금 작업의 흐름을 유지하되 다음 파일을 읽고 이후 모든 단계에 적용해(지시서보다 우선): /Users/minegoldmind/Documents/claude-handoffs/2026-10-14/tasks/_update-1.md
```

```text
사용자 지시로 운영 원칙 갱신 2가 나왔다. 다음 파일을 읽고 지금부터 적용해(이전 지시보다 우선, 사용자에게 묻지 말 것): /Users/minegoldmind/Documents/claude-handoffs/2026-10-14/tasks/_update-2.md
```

### AI 출력 요지

- 인계 공백 G13·G17·G18을 저장소 코드·DECISIONS와 대조해 FE mock 경계 안에서 구현 가능한 부분만 테스트 우선으로 추가했다.
- G17 구조화 평가: 포지션 평가 기준을 줄 단위로 해석하고, 기준이 있으면 평가 제출·정정마다 기준별 1–5점을 요구한다. 화면 폼·초안·mock API 400 검증·정정 이력에 같은 규칙을 적용했다.
- G17 과제: 포지션 과제가 있으면 상세에서 기한·제출 여부를 기록하고 `assignment-` 후속 업무로 Today·기한 초과에 노출한다. 서류→면접 진행 시 미확인이면 경고하며, 철회·불합격 시 미완료 과제 확인은 비활성화한다.
- G18: 철회·오퍼 거절 이벤트에 구조화된 상태·사유를 남겨 재개 전 종료 사유까지 집계하고, 실제 입사일 기준 소요 기간과 포지션별 실제 입사 수를 회사 최종 합격과 분리해 표시한다.
- G13 실제 인증·공유와 G17 동시 면접은 서버 또는 일정 모델 전면 변경이 필요해 남은 범위로 D-021에 기록했다.
- 갱신 2에 따라 Codex `gpt-6-astra`(reasoning high, 읽기 전용) 채점과 수정을 반복했다. 지적마다 실패 테스트를 먼저 추가했다: 다른 포지션·문구의 과제 완료 인정, 종료 지원자 과제 재활성화, 기존 종료·오퍼 거절 사유 유실, 폼 간 완료 상태 덮어쓰기, 지연 중 바뀐 과제 완료, 보류 상태 추천, 입사 후 배정 변경에 따른 실적 이동, 접수일 이전 입사일. 4회차에 넣은 포지션 저장 시 지원자 동시 저장은 부분 저장·롤백 경합 지적을 받아 읽기 시점 파생으로 되돌렸다.

### 리뷰 / 검증

- Astra 채점: 1회차 82 → 86 → 88 → 89 → 88 → 91 → 93 → 92 → 9회차 94점(P1·P2 0건). 9회차 P3(과제 진입 포커스)도 수정했다. 회차별 점수와 지적·조치는 PR #12 코멘트에 남긴다.
- 새 테스트 7개를 먼저 추가해 6개 실패(기능 없음)를 확인한 뒤 구현했다. 구현 중 미제출 과제 업무가 철회 후 Today·보관 차단에 남는 경계를 실패 테스트로 재현해 수정했다.
- 도메인·mock 테스트: `npx vitest run src/features/recruitment-board/model src/mocks` 통과.
- 머신 부하(load average 100–220, 8코어)에서 UI 통합 테스트가 기본 5초 timeout으로 실패했다. 같은 조건의 변경 전 HEAD도 시간 초과가 났고, 진단용 `--testTimeout=90000` 실행에서는 assertion 실패 없이 테스트 고유 timeout(10–15초)을 가진 4건만 시간 초과했다. 설정은 바꾸지 않았다. 최종 `harness verify run` 결과는 PR 본문에 기록한다.
- 실제 Chrome headless + CDP(새 임시 프로필, MSW/localStorage)로 10개 검사 통과: 새 저장소 기본 30명·이름 중복 없음, 이름 검색 1명·초기화, Today·Calendar 렌더, 포지션 기준·과제 저장, 포지션 표 실제 입사 수, 기준별 점수 입력 2개·저장, 과제 제출 후속 업무 저장, 기록 분석의 실제 입사 소요 기간 행. 운영 BE·인증·다중 사용자 검증이 아니다.

#### 통합 PR 리뷰 후속 수정

- 커밋 후 PR #12에서 `codex review --base origin/dev`(gpt-6-astra, high)를 실행했다. 이전 scope 코드에서 P1 1건(후속 업무 ID 중복으로 다른 업무 덮어쓰기)과 P2 2건(단계 정정 시 취소 회차 평가 재활성화, 포지션 첫 조회 실패 후 부분 캐시)이 나왔다. 세 건 모두 실패 테스트로 재현한 뒤 수정했고, 도메인·mock·UI 대상 220개 테스트가 통과했다. 재리뷰에서 이전 scope 코드의 P2 3건(평가 계획으로 바뀐 평가자가 열린 피드백 폼에 반영되지 않음, 포지션 폼 초안 이탈 보호 누락, 빈 보관 탭 방문이 지원자 페이지를 1로 보정)이 추가로 나와 같은 방식으로 App 통합 테스트 3개를 먼저 실패시킨 뒤 수정했다. 3회차 재리뷰의 P2 3건(포지션 초안 복원 시 편집 대상 유실, 재배정 이전 초안의 평가자 복원, 늦은 삭제 응답이 다른 지원자 상세를 닫음)도 실패 테스트 3개로 재현 후 수정했다. 4회차 재리뷰의 P2 3건(탭 재진입 시 포지션 저장 잠금 초기화, 취소 회차의 앞선 재평가가 활성으로 남음, 취소 회차 평가가 완료 회차로 집계)도 같은 방식으로 수정했다. 5회차 재리뷰의 P2 2건(로딩 중 다른 입력 변경 시 초안의 편집 대상 유실, 연락 연동 업무 기한이 다음 연락 저장에서 복귀)도 실패 테스트 후 수정했다. 통합 PR 전체 Astra 채점은 88점이었고, 남은 P2(평가 계획 변경이 취소 회차를 다시 활성화)와 P3(면접 회차 표시 부족)를 고쳤다. 6회차 재리뷰는 5회차의 업무 기한→연락 동기화가 만든 교차 편집 경계 P2 2건을 지적해, 동기화를 되돌리고 연락 연동 업무의 날짜 편집을 연락 기록으로 한정했다. 7회차 재리뷰와 통합 채점 2회차(89점)의 P2 2건(열린 연락 폼이 완료된 연락을 예정으로 되돌림, 새 포지션 재저장 시 중복 생성)과 P3(연락 업무 날짜 입력)도 실패 테스트 후 수정했다. 8회차 재리뷰·통합 채점 3회차(88점)의 P2 2건(연락에 저장된 기준값이 이후 완료를 막음, 저장 중 탭 왕복 시 생성 ID 전달 끊김)과 P3(평가 오류가 다른 회차 폼에도 표시)도 고쳤다.

#### 프롬프트 5 — 운영 폼 동기화 결정 (조율 세션 전달)

```text
사용자 지시 인용(조율 세션 전달): '90점 될 때까지 하라구'. 결정: 남은 P2 3건은 사용자 데이터 손실·오염 결함이라 이번 PR #12에서 고친다. 증상 패치 대신 공통 원인(운영 폼이 화면 요소·세션 저장소를 직접 다뤄 저장 데이터와 어긋남)을 최소 범위로 고쳐라: 폼 값을 저장된 데이터에서 파생하고, 저장 중 응답은 요청을 보낸 지원자·폼에만 반영하고, 저장 성공 후 폼을 새 ID 기준으로 갱신해 중복 생성을 막는다. 각 결함마다 먼저 실패하는 테스트를 쓰고 고친다. 로컬 lint·테스트·build·헤드리스 브라우저 검사를 돌린 뒤 PR 전체 Astra 채점을 다시 받아 90점 이상·P1/P2 0건이 될 때까지 반복한다. 병합하지 않는다.
```

- 결함 3건(배경 저장 후 복귀 시 빈 필드, 늦은 연락 응답의 다른 지원자 폼 오염, 새 연락 재저장 중복)과 P3(복원 시 날짜 잠금 해제)를 실패 테스트 4개로 먼저 재현했다. `OperationForm`에 편집 대상 선택을 넣어 필드를 저장된 데이터에서 채우고, 저장 결과 ID는 그 폼의 초안 키로만 전달하도록 고쳤다. 브라우저 검사에서 기존 포지션 편집 시 저장값에 없는 선택 필드(필요 면접 회차)가 빈 값이 되는 회귀를 찾아 jsdom 테스트로 재현한 뒤 기본값을 합치도록 고쳤다. 헤드리스 Chrome 검사에 '새 연락 저장 후 재저장' 흐름을 추가해 11개 모두 통과했다. 이어진 통합 채점(88점)과 리뷰가 같은 P2 2건(완료로 삭제된 연락 연동 업무를 폼이 계속 기다려 새 업무 저장이 막힘, 목록 로딩 중 입력이 목록 도착 후 덮어써짐)을 지적해 실패 테스트 후 수정했다. 다음 통합 채점(88점)·리뷰는 다른 폼에서 삭제된 대상이 초안에 남아 영구 대기하는 경로와 완료한 연락 연동 업무의 재개 시 업무 유실을 지적해, '로딩 중'과 '삭제됨'을 구분하고 연락 연동 업무 재개는 연락 기록에서만 하도록 고쳤다. 그다음 통합 채점(89점)·리뷰는 열린 폼의 편집 대상이 다른 폼 저장으로 사라지는 경로, 저장 중 다시 연 폼의 메모 중복, 단계 정정 시 취소 일정 재활성화를 지적해 같은 방식으로 수정했다. 이후 통합 채점은 92점(P1·P2 0건)이었지만 같은 Astra PR 리뷰가 단일 레코드 폼(담당 업무 등)이 다른 저장 뒤에도 옛 기본값을 다시 보내는 P2를 지적해, 사용자가 고치지 않은 필드는 저장값을 따르도록 고쳤다. 다음 통합 채점(88점)·리뷰가 초안이 폼 전체를 저장해 다시 열 때 옛 값이 복원되는 경로와 평가 계획 폼이 저장된 평가자 대신 로컬 처리자로 시작하는 문제를 지적해, 초안에는 고친 필드만 저장하고 평가 계획 폼도 선택한 평가에서 값을 채우도록 고쳤다. 다음 통합 채점(89점)·리뷰는 선택형 폼이 현재 선택한 레코드의 변경(다른 폼 저장)을 반영하지 않는 P2와 연락 이력의 상태 코드 노출(P3)을 지적해, 선택형 폼도 고치지 않은 필드는 최신값을 따르게 하고(편집 중에는 충돌 기준값 유지) 이력 문구를 바꿨다. 그다음 통합 채점(92점)·리뷰는 연락 초안에 충돌 기준값이 빠져 다시 연 뒤 충돌 검사를 우회하는 P2와 지원 정보 수정으로 다른 사람의 이메일을 쓸 수 있는 P2(리뷰), 분석 화면 집계 대상 안내 불일치(P3)를 지적해, 편집 중 초안에 기준값을 함께 저장하고 정보 수정에도 동일 이메일 검사를 적용하며 안내 문구를 고쳤다. 이후 PR 리뷰는 지적이 없었고, 통합 채점(91점)은 이전 업무 폼의 완료 초안이 다른 저장으로 생긴 새 재연락 업무까지 완료하는 P2와 Today 큐별 행동 불일치(P3)를 지적해, 연락 연동 업무 완료에도 연락 기준값을 검사하고 큐마다 해당 업무 폼을 열도록 고쳤다. 다음 통합 채점(91점)·리뷰는 보관된 인재풀의 재연락 업무 누락, 목록보다 먼저 복원된 접수 초안의 선택값 유실, Today 평가 바로가기 포커스 실패를 지적해 같은 방식으로 수정했다. 그다음 통합 채점(92점)·리뷰는 인재풀 재접촉 완료 후 재접촉 날짜 잔류, 저장 중 다시 연 폼의 실패 안내 누락, 포지션 조회 실패 시 평가 기준 누락 제출, 평가 큐의 다른 업무 기한 표시를 지적해, 재접촉 완료로 날짜를 닫고, 저장 결과를 같은 초안 키 구독으로 전달하며, 기준을 확인하기 전에는 피드백 저장을 막고 큐 날짜를 평가 기준으로 맞췄다. 최종 전체 검증 결과는 PR 본문에 기록한다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(lifecycle-gap-extensions): 구조화 평가·과제 확인과 실제 입사 기준 통계 추가

  - 포지션 기준별 1–5점 평가를 폼·mock API·정정 이력에 적용
  - 과제 제출 확인을 후속 업무로 기록하고 면접 진행 전 경고
  - 재개 전 종료 사유와 실제 입사 기준 소요 기간·포지션 집계 분리
  ```

- 해시: `b744b35`
- 예정 메시지(후속):

  ```text
  fix(lifecycle-gap-extensions): 통합 PR 리뷰의 후속 업무 ID·취소 회차·포지션 캐시 결함 수정

  - 후속 업무 ID를 타임라인 기준으로 만들어 삭제 후 중복 방지
  - 단계 정정 시 최신 일정이 취소·연기·노쇼인 회차 평가 비활성 유지
  - 포지션 목록 조회 전 저장 시 부분 캐시 대신 재조회
  ```

- 해시: `cf3d802`
- 예정 메시지(재리뷰 후속):

  ```text
  fix(lifecycle-gap-extensions): 재리뷰의 평가자 동기화·포지션 초안 보호·보관 탭 페이지 결함 수정

  - 평가 계획으로 바뀐 평가자를 열린 피드백 폼에 반영
  - 초안 저장 실패 시 포지션 폼 이탈도 확인
  - 보관 탭 방문이 지원자 페이지를 덮어쓰지 않도록 보정 범위 제한
  ```

- 해시: `7256ed5`
- 예정 메시지(3회차 재리뷰 후속):

  ```text
  fix(lifecycle-gap-extensions): 3회차 재리뷰의 초안 복원·평가자 초안·삭제 응답 결함 수정

  - 목록 도착 전 복원한 편집 대상을 도착 후 맞추고 그 전 저장 차단
  - 재배정 이전 피드백 초안의 평가자를 복원하지 않음
  - 늦은 삭제 응답은 삭제한 지원 건 상세만 닫음
  ```

- 해시: `01c86ff`
- 예정 메시지(4회차 재리뷰 후속):

  ```text
  fix(lifecycle-gap-extensions): 4회차 재리뷰의 포지션 저장 잠금·취소 회차 평가 결함 수정

  - 포지션 저장 잠금을 컴포넌트 밖으로 옮겨 탭 재진입 후에도 유지
  - 취소·연기·노쇼 회차의 모든 평가를 비활성화
  - 필요 면접 회차 충족 계산에서 비활성 평가 제외
  ```

- 해시: `c7c6368`
- 예정 메시지(5회차 재리뷰 후속):

  ```text
  fix(lifecycle-gap-extensions): 5회차 재리뷰의 초안 편집 대상·연락 업무 기한 결함 수정

  - 목록 로딩 중 다른 입력을 바꿔도 초안의 편집 대상 보존
  - 연락에서 만든 후속 업무의 날짜 변경은 연락 기록에서만 허용
  ```

- 해시: `5f2ab49`
- 예정 메시지(7회차 재리뷰 후속):

  ```text
  fix(lifecycle-gap-extensions): 오래된 연락 폼 덮어쓰기·포지션 중복 생성 방지

  - 연락 기록 저장 시 선택 시점 기준값과 다르면 거부
  - 새 포지션 저장 후 편집 대상을 생성된 포지션으로 전환
  - 연락 연동 업무의 날짜 입력을 읽기 전용으로 표시
  ```

- 해시: `87dd9e7`
- 예정 메시지(8회차 재리뷰 후속):

  ```text
  fix(lifecycle-gap-extensions): 연락 기준값 저장·포지션 생성 ID 전달·평가 오류 표시 범위 수정

  - 요청용 기준값을 연락 기록에 저장하지 않음
  - 저장 중 폼이 다시 마운트돼도 생성된 포지션을 편집 대상으로 전환
  - 평가 저장 오류를 해당 평가 폼에만 표시
  ```

- 해시: `f3dd2e3`
- 예정 메시지(운영 폼 동기화):

  ```text
  fix(lifecycle-gap-extensions): 운영 폼 값을 저장 데이터에서 파생하고 저장 결과를 해당 폼에만 반영

  - 포지션·연락·후속 업무 폼의 편집 대상 필드를 Query cache 레코드에서 채움
  - 저장 결과 ID를 해당 지원 건·폼 초안 키로만 전달해 중복 생성과 다른 폼 오염 방지
  - 복원된 연락 연동 업무의 날짜 잠금 유지
  ```

- 해시: `8da19b7`
- 예정 메시지(운영 폼 동기화 후속):

  ```text
  fix(lifecycle-gap-extensions): 삭제된 편집 대상 해제와 목록 로딩 중 입력 보존

  - 저장으로 사라진 후속 업무는 새 업무 상태로 되돌림
  - 편집 대상 로딩 중 입력을 복원 대기 초안에 합쳐 목록 도착 후에도 유지
  ```

- 해시: `14dc0a7`
- 예정 메시지(운영 폼 동기화 2차 후속):

  ```text
  fix(lifecycle-gap-extensions): 삭제된 초안 대상 복구와 연락 연동 업무 재개 제한

  - 데이터가 로드됐는데 초안의 편집 대상이 없으면 새 레코드 상태로 복귀
  - 완료한 연락 연동 업무의 재개는 연락 기록에서만 허용
  ```

- 해시: `68c1455`
- 예정 메시지(운영 폼 동기화 3차 후속):

  ```text
  fix(lifecycle-gap-extensions): 열린 폼의 삭제된 대상·재마운트 메모·정정 일정 활성 처리

  - 다른 폼 저장으로 편집 대상이 사라지면 새 레코드 상태로 전환
  - 저장 결과(편집 대상·비울 필드)를 재마운트된 같은 폼에도 반영해 메모 중복 방지
  - 단계 정정으로 면접에 돌아와도 끝난 일정은 다시 활성화하지 않음
  ```

- 해시: `e5a4958`
- 예정 메시지(단일 레코드 폼 동기화):

  ```text
  fix(lifecycle-gap-extensions): 단일 레코드 운영 폼을 저장값과 동기화

  - 사용자가 고치지 않은 필드는 최신 저장값을 따르게 해 옛 값 재전송 방지
  - 담당 업무·지원 정보·일정·오퍼·지원 상태·입사·과제·보관 폼에 적용
  ```

- 해시: `55289d8`
- 예정 메시지(초안 범위·평가 계획 폼):

  ```text
  fix(lifecycle-gap-extensions): 초안에는 고친 필드만 저장하고 평가 계획 폼을 선택 평가에서 파생

  - 다시 연 폼이 고치지 않은 필드를 옛 초안 값으로 되돌리지 않음
  - 평가 계획 폼의 평가자·기한을 선택한 평가의 저장값에서 채움
  ```

- 해시: `9b78898`
- 예정 메시지(선택형 폼 동기화):

  ```text
  fix(lifecycle-gap-extensions): 선택한 레코드의 변경을 선택형 폼에 반영

  - 다른 폼 저장으로 바뀐 선택 레코드를 고치지 않은 필드에 반영
  - 편집 중인 연락 폼의 충돌 기준값은 유지하고 연락 이력 문구를 예정·완료로 표시
  ```

- 해시: `898d1da`
- 예정 메시지(초안 기준값·이메일 충돌):

  ```text
  fix(lifecycle-gap-extensions): 초안에 충돌 기준값을 보존하고 정보 수정의 이메일 충돌 차단

  - 편집 중 초안에 숨은 기준값을 함께 저장해 다시 연 뒤에도 충돌 검사
  - 다른 사람이 쓰는 이메일로 지원 정보를 바꾸지 못하게 함
  - 기록 분석의 집계 대상 안내를 단계 전환과 실제 입사로 구분
  ```

- 해시: `de3537c`
- 예정 메시지(업무 기준값·Today 큐):

  ```text
  fix(lifecycle-gap-extensions): 연락 연동 업무 완료에 기준값 검사와 Today 큐별 업무 연결

  - 선택 당시와 연락이 달라졌으면 연락 연동 업무 완료를 거부
  - Today의 인터뷰·평가·일정·오퍼·입사 큐가 각자의 업무 폼을 엶
  ```

- 해시: `4b58f9e`
- 예정 메시지(인재풀 재연락·초안 선택값·평가 바로가기):

  ```text
  fix(lifecycle-gap-extensions): 인재풀 재연락 업무 노출과 초안 선택값·평가 바로가기 보완

  - 보관된 인재풀의 연락 연동 업무를 Today·Calendar·업무 추천에 포함
  - 선택지가 늦게 오는 초안의 select 값을 도착 후 복원하고 그 전 저장 차단
  - 평가 바로가기가 가장 이른 활성 미작성 평가로 포커스
  ```

- 해시: `1c495e8`
- 예정 메시지(재접촉 완료·실패 전달·기준 확인):

  ```text
  fix(lifecycle-gap-extensions): 재접촉 완료 처리와 저장 실패 전달·평가 기준 확인 보완

  - 인재풀 재접촉 연락을 완료하면 재접촉 날짜를 닫고 다음 날짜는 후속 업무로 이어감
  - 저장 결과(성공·실패)를 같은 초안 키의 다시 연 폼에도 알림
  - 포지션 조회 전에는 피드백 저장을 막고 평가 큐 날짜를 평가 기한으로 표시
  ```

- 해시: `3fff989`
- 예정 메시지(통합 채점 후속):

  ```text
  fix(lifecycle-gap-extensions): 평가 계획 변경의 취소 회차 재활성화 방지와 면접 회차 표시

  - 평가 계획 변경·재평가 등록이 취소·연기·노쇼 회차를 다시 열지 않음
  - 면접 평가 제목과 피드백 폼 이름에 회차 표시
  ```

- 해시: `28472a3`

## [ci-node-version] CI Node 버전 고정과 배포 실행 취소 방지

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #15에 적힌 사용자 원문을 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·명시적 커밋 요청 게이트는 이 에픽에서 건너뛴다.

### 프롬프트 1 — 사용자 원문

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다. 
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 사용자 원문 (분석과 개선 제안, 진행 순서를 보고받은 뒤)

```text
응 쭉쭉 진행해. 완료까지.
```

### 프롬프트 3 — 작업 지시

작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/16

- `deploy.yml`의 `node-version: lts/*`가 Node 26으로 풀려 `npm run test`가 실패했다(`localStorage.clear` 오류).
- 워크플로 전체가 `pages` concurrency 하나를 써서 PR 실행이 `dev` push의 배포 실행을 취소한다.
- `.nvmrc`(`24`)를 추가하고 `node-version-file`로 읽는다. concurrency는 같은 ref끼리만 취소하고 deploy job만 `pages` 그룹을 쓴다.
- 테스트·앱 코드, 의존성, `DECISIONS.md`는 바꾸지 않는다.

### AI 출력 요지

- `.nvmrc`에 `24`를 추가했다.
- `deploy.yml`: setup-node를 `node-version-file: .nvmrc`로 바꾸고 임시 조치와 올릴 조건을 `# shortcut:` 주석 한 줄로 남겼다. 워크플로 concurrency를 `${{ github.workflow }}-${{ github.ref }}`로 바꿔 같은 ref의 이전 실행만 취소하게 했고, deploy job에 `pages` 그룹(`cancel-in-progress: false`)을 따로 두었다. 액션 SHA 고정은 그대로다.

### 리뷰 / 검증

- 처음 받은 `node_modules`에 rolldown 네이티브 바인딩이 없어 test·build가 시작되지 않았다. `node_modules`를 지우고 `npm ci`로 다시 설치했다(성공, `package-lock.json` 변경 없음).
- `node -v`: v24.18.0. `npm run lint`: 통과. `npm run build`: 통과.
- `npm run test`: 관찰은 다음과 같다. 실행 중 load average가 90~230이었고, 전체 실행에서 `src/App.test.tsx`의 5초 timeout 테스트 1건이 실패했다(16개 파일 통과). 그 파일만 다시 돌리자 3건이 timeout으로 실패했고, `--testTimeout=120000`으로 같은 파일을 돌리자 41개가 모두 통과했다. 원인은 머신 부하로 추정하지만 확인하지 않았다(추정). 설정은 바꾸지 않았다. 부하 없는 조건의 전체 통과는 미검증이며 PR의 GitHub `verify` 결과로 확인한다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과.
- YAML 확인: PR 실행은 `Verify and deploy to GitHub Pages-refs/pull/N/merge`, `dev` push 실행은 `...-refs/heads/dev` 그룹이라 서로 취소하지 않는다. deploy job만 `pages` 그룹을 쓴다.
- Node 26에서의 실패 원인(내장 `localStorage`가 jsdom 것을 가림)은 고치지 않았다.
- 독립 리뷰(1회차, Codex): 리뷰어가 head 2d6898b, Node v24.18.0에서 직접 실행한 결과다(내가 실행한 것이 아니다). `npm run lint` exit 0, `npm run test` exit 0(17개 파일, 341개 테스트, 74.04s), `npm run build` exit 0. 지적은 2건이었다. (a) 이슈 본문 전체를 PROMPTS.md에 싣자는 제안은 링크와 요약이 의도한 형태라는 조율 세션의 판단으로 반영하지 않았다. (b) 위 테스트 timeout 원인(부하)을 사실처럼 쓴 문구는 후속 커밋에서 고쳤다.
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(ci-node-version): CI Node 버전 고정과 PR의 배포 실행 취소 방지

  - .nvmrc로 Node 24를 고정해 Node 26에서 깨지는 테스트를 피함
  - 워크플로 concurrency를 ref별로 나눠 PR 실행이 dev 배포를 취소하지 않게 함
  - deploy job만 pages 그룹을 사용
  ```

- 해시: `2d6898b`
- 후속 커밋: `a60875b`, `4fc4055`

## [code-format] 소스 코드 포맷 적용

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·커밋 요청 대기 게이트는 이번 에픽에서 건너뛴다.

### 프롬프트 1 — 최초 요청

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 진행 지시

```text
응 쭉쭉 진행해. 완료까지.
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/17 (에픽 #15)
- `src/App.tsx`와 `src/ApplicantOperations.tsx`가 한 줄에 여러 문장·JSX가 이어져 읽고 리뷰할 수 없어 먼저 포맷을 맞춘다.
- `.prettierrc`(세미콜론 없음, 작은따옴표, printWidth 100, trailing comma all)를 추가하고 `npx prettier@3`을 `src`에 한 번 실행한다.
- 의존성을 추가하지 않으며 `package.json`·`package-lock.json`은 바뀌면 안 된다. 포맷 결과 외 수정은 하지 않는다.

### AI 출력 요지

- `.prettierrc` 1개를 추가하고 `npx prettier@3 --write "src/**/*.{ts,tsx,css}"`를 한 번 실행했다. 소스·테스트·CSS 49개 파일이 다시 줄바꿈·들여쓰기되었다.
- 로직, 문구, 테스트 단언은 수정하지 않았다. lint가 포맷 때문에 깨지지 않아 추가로 고친 줄은 없다.

### 리뷰 / 검증

- `npm run lint`: 통과(출력 없음).
- `npm run build`: 통과, JS 934.20kB(base `origin/dev` 934.05kB).
- `npx prettier@3 --check "src/**/*.{ts,tsx,css}"`: `All matched files use Prettier code style!`.
- 서식만 바뀌었다는 증거: `origin/dev`(a77657d)의 `src`를 임시 폴더에 `git archive a77657d src | tar -x`로 풀고 이 PR의 `.prettierrc`를 복사해 `npx prettier@3 --write "src/**/*.{ts,tsx,css}"`를 실행한 뒤, 커밋 7fc056e의 `src`(`git archive 7fc056e src`)와 `diff -qr`로 비교했다. 출력 없음(차이 없음, 종료 코드 0). 이 비교가 커밋 1이 포맷 결과뿐임을 보이는 근거다.
- 위 한글 단어 개수 비교만으로는 문자열이 같다는 것이 증명되지 않는다. 단어 순서나 구두점이 바뀌어도 개수는 같게 나오므로 보조 확인으로만 쓴다.
- 보조 확인(한글 단어 개수 비교): 줄바꿈이 바뀌어 줄 단위 비교는 맞지 않아, 테스트를 뺀 `src`의 한글 단어(`[가-힣]+`)를 개수와 함께 base(`git archive origin/dev`)와 head에서 `grep -rhoE '[가-힣]+' ... | sort | uniq -c`로 뽑아 `diff`했다. 차이 없음(619종).
- `npm run test`: 이 머신 부하(load average 90–230)에서 기본 5초 timeout으로 3개, 이어서 20개가 실패했다(모두 `Test timed out`, assertion 실패 없음). 설정은 바꾸지 않고 `npx vitest run --maxWorkers=2`로 다시 실행해 17파일 341개 통과했다. 기본 설정의 `npm run test` 통과는 이 환경에서 확인하지 못했다(미검증).
- 작업 시작 시 워크트리에서 `package-lock.json`이 이미 수정되어 있어(`libc` 필드 삭제) `git checkout`으로 되돌렸고, `npm ci`로 설치해 이후 변경되지 않음을 확인했다.
- 독립 리뷰(리뷰어의 실행이며 내가 실행한 것이 아니다): 자세한 내용은 아래 `[view-split]` 섹션의 같은 항목을 따른다. 리뷰어는 7fc056e를 따로 체크아웃해 `npm run lint`·`npm run test`·`npm run build`가 통과함을 확인했다.
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

### 연결 커밋

- 예정 메시지:

  ```text
  style(code-format): src 전체에 Prettier 포맷 적용

  - 기존 스타일(세미콜론 없음, 작은따옴표, 100자, trailing comma all)로 .prettierrc 추가
  - npx prettier@3 한 번 실행으로 한 줄에 이어진 문장·JSX를 줄바꿈
  - 의존성·로직·문구 변경 없음
  ```

- 해시: `7fc056e`

## [view-split] App.tsx 화면별 파일 분리와 최상위 컴포넌트 이동

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·커밋 요청 대기 게이트는 이번 에픽에서 건너뛴다.

### 프롬프트 1 — 최초 요청

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 진행 지시

```text
응 쭉쭉 진행해. 완료까지.
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/17 (에픽 #15)
- 포맷 적용 뒤에도 `src/App.tsx`가 1,900줄에 컴포넌트 11개가 들어 있고, 일부 컴포넌트 파일이 `src/` 최상위에 있어 `features/recruitment-board/` 구조와 어긋난다.
- `App.tsx`의 컴포넌트 10개를 `features/recruitment-board/components/` 파일로 옮기고 `App.tsx`에는 `App` 셸만 남긴다. 공용 라벨 헬퍼는 작은 파일 하나로 옮긴다.
- `ApplicantOperations`·`RecruitmentManagement`·`RecruitmentInsights`와 그 테스트를 `git mv`로 같은 폴더로 옮긴다.
- 순수 이동이다. 로직, JSX, 문구, `className`, 접근성 속성, 컴포넌트 이름과 props를 바꾸지 않고 테스트는 import 경로만 고친다.

### AI 출력 요지

- `StatusPill`, `StageConfirmationDialog`, `FeedbackForm`, `ApplicantDetail`, `TodayView`, `CalendarView`, `PositionsView`, `IntakeDialog`, `MutationToaster`, `Metric`을 `features/recruitment-board/components/<이름>.tsx`로 옮기고 `export`만 붙였다.
- 여러 컴포넌트가 함께 쓰는 `dateLabel`·`fullDateLabel`·`stageLabel`·`stageLabelForEvaluation`·`typeLabel`·`accessibleApplicantName`과 `MoveDetails`·`PendingConfirmation` 타입을 새 파일 `model/viewLabels.ts`로 옮겼다. `canLeaveWorkspaceDraft`는 `App`만 써서 `App.tsx`에 남겼다.
- `ApplicantOperations`, `RecruitmentManagement`, `RecruitmentInsights`와 테스트 2개를 `git mv`로 `components/`에 옮기고 상대 import 경로만 고쳤다.
- 이동은 줄 범위를 잘라 붙이는 스크립트로 했고(스크립트는 저장소에 넣지 않았다), 사용하는 import만 남긴 뒤 `prettier`로 정리했다. `App.tsx`는 556줄이다.

### 리뷰 / 검증

- `npx tsc -b`: 오류 없음. 스크립트 첫 결과에서 나온 import 경로 오류, `...EMPTY_FILTERS` 사용 누락, 헬퍼 파일의 자기 참조 import는 스크립트를 고쳐 다시 생성했다.
- `npm run lint`: 통과(출력 없음).
- `npm run build`: 통과, JS 934.21kB(base `origin/dev` 934.05kB, +0.02%).
- `npx prettier@3 --check "src/**/*.{ts,tsx,css}"`: `All matched files use Prettier code style!`.
- 본문 보존 확인(이동만 했다는 근거): 줄 단위 비교라 원래 `App.tsx`(7fc056e)와 새 파일들을 같은 필터로 걸러 비교한다. 명령: `strip(){ grep -Ev '^import |^\} from |^  (type )?[A-Za-z_]+,?$' | sed 's/^export //' | grep -v '^$' | sort; }` 를 두 쪽에 적용한 뒤 `diff`. 왼쪽은 `git show 7fc056e:src/App.tsx`, 오른쪽은 `src/App.tsx`, 컴포넌트 10개 파일, `model/viewLabels.ts`를 이어 붙인 것이다. 결과: 출력 없음(차이 없음). 필터가 import 줄, `export` 키워드, 빈 줄, 들여쓰기 2칸의 식별자 한 개짜리 줄(import 지정자)을 제외하고 정렬하므로 줄 순서와 import는 비교하지 않는다. 처음 쓴 필터는 `APPLICANT_OWNERS` 같은 밑줄 이름을 거르지 못해 지정자 줄 2개가 남았고, 필터를 고쳐 다시 실행해 없어졌다.
- 위 한글 단어 개수 비교(`grep -rhoE '[가-힣]+' ... | sort | uniq -c`를 base와 head에서 실행해 `diff`, 차이 없음)만으로는 문자열이 같다는 것이 증명되지 않는다. 단어 순서나 구두점이 바뀌어도 개수는 같으므로 보조 확인으로만 쓴다. 문구가 같다는 근거는 위 본문 보존 확인과 `[code-format]`의 `diff -qr` 결과다.
- `src/` 최상위는 `App.module.css`, `App.test.tsx`, `App.tsx`, `App.workflow.test.tsx`, `index.css`, `main.tsx`와 기존 폴더(`components`, `features`, `mocks`, `test`)뿐이다(`ls src`). `App.tsx`의 `function`은 `canLeaveWorkspaceDraft`와 `App`이다(`grep -n "^function" src/App.tsx`).
- `npm run test`: 이 머신 부하(load average 70–230)에서 기본 5초 timeout으로 일부 테스트가 실패해(모두 `Test timed out`, assertion 실패 없음) 설정은 바꾸지 않고 `npx vitest run --maxWorkers=1`로 다시 실행해 17파일 341개 통과했다. 기본 설정의 `npm run test` 통과는 이 환경에서 확인하지 못했다(미검증).
- 브라우저에서 화면을 직접 열어 보지 않았다(미검증). 화면 동작은 기존 테스트 341개에 의존한다.
- 독립 리뷰(1회차, 리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 00c136a, Node v24.18.0):
  - `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(17파일 341개, 48.36초), `npm run build` 종료 코드 0(JS 934.21kB, base 934.05kB).
  - 7fc056e와 be34f2f를 각각 따로 체크아웃해도 lint·test·build가 통과했다.
  - JSX를 `createElement` 호출로 정규화해 비교했다. 양쪽 모두 723개 노드이고, 차이는 `ApplicantDetail.tsx:454` 연락 문단 뒤 공백만 있는 텍스트 노드(공백 4칸 → 1칸) 하나뿐이며 눈에 보이는 단어·구두점 변화는 없다.
  - 1280px과 375px에서 모든 탭, 접수 창, 단계 확인 창을 브라우저로 확인했고 콘솔 오류는 없었다.
  - 저장 후 새로고침과 base와의 픽셀 비교는 미검증.
  - 리뷰어의 지적은 1건이었고(한글 단어 개수 비교만으로는 문구 동일성의 증거가 약함), 이 기록 수정 커밋에서 위 비교로 고쳤다.
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

### 연결 커밋

- 예정 메시지:

  ```text
  refactor(view-split): App.tsx 컴포넌트를 화면별 파일로 분리

  - StatusPill 등 컴포넌트 10개를 features/recruitment-board/components로 이동
  - 공용 라벨 헬퍼와 타입을 model/viewLabels.ts로 이동, App.tsx에는 App 셸만 유지
  - ApplicantOperations·RecruitmentManagement·RecruitmentInsights와 테스트를 git mv로 이동
  ```

- 해시: `be34f2f`
- 후속 커밋: `e0b11c7`

## [board-view] 지원자 탭에 단계별 컬럼 보드 보기 복원

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·커밋 요청 대기 게이트는 이번 에픽에서 건너뛴다.

### 프롬프트 1 — 최초 요청

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 진행 지시

```text
응 쭉쭉 진행해. 완료까지.
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/21 (에픽 #15)
- 과제 필수 1번(단계별 컬럼에 이름·직무·지원일·현재 단계가 있는 카드)이 표로 대체되어 충족되지 않는다. 표는 두고 보드 보기를 되살린다.
- 지원자 탭 필터 영역에 `표` / `보드` 전환을 두고 `?layout=board` URL로 유지한다. 기본은 표다.
- 보드는 다섯 단계 컬럼이며 검색·필터·정렬·상세·단계 이동(낙관적 업데이트와 실패 롤백)이 표와 같게 동작한다. 컬럼은 처음 50장만 그리고 `더 보기`로 50장씩 더 그린다.
- 새 문구는 `표`, `보드`, `보기 방식`, `지원자 없음`, `더 보기`, `<단계> <N>명`뿐이고, 의존성·store·드래그앤드롭은 추가하지 않는다.

### AI 출력 요지

- `model/applicantBoard.ts`에 단계별 그룹화 순수 함수 `groupApplicantsByStage`와 컬럼당 처음 그리는 수 `BOARD_PAGE_SIZE`(50)를 추가했다.
- `components/ApplicantBoard.tsx`를 새로 만들었다. 컬럼은 제목이 있는 영역(`section` + `h3`, 이름 `<단계> <N>명`), 카드 목록은 `ul`이고, 카드는 상세 열기 버튼·단계 배지·기존 `StageActionButtons`(render prop으로 전달)로 이루어진다. 처리 중 카드는 `aria-busy`가 붙는다.
- `useWorkspaceNavigation.ts`에 `layout`(`table`/`board`)을 URL 상태로 추가했다. 기본값 `table`은 URL에 쓰지 않는다.
- `ApplicantsView.tsx`에 `보기 방식` 전환 그룹을 넣고, 보드일 때는 단계 칩 줄·단계 필터 칩·페이지 수 선택·페이지네이션을 숨겼다. `App.tsx`는 보드용 목록(단계 필터 제외, 검색·필터·정렬 적용, 페이지 미적용)을 같은 query 데이터에서 계산해 넘긴다.
- 보관·인재풀 탭에는 전환을 두지 않았다. 보드 상태용 store나 별도 캐시는 만들지 않았다.

### 리뷰 / 검증

- 처음 만든 이동 테스트가 실패했다. 이동 대상 픽스처에 제출된 평가가 없어 단계 확인 창이 떠서 이동이 일어나지 않았기 때문이다. 기존 `App.test.tsx`처럼 제출된 평가를 넣어 고쳤다.
- 첫 `npm run lint`는 `max-h-[70vh]`(임의 값 금지 규칙)로 실패했고, 스케일 값 `max-h-176`으로 바꿔 통과했다.
- 브라우저에서 보니 컬럼 폭이 고정이라 1280px에서 5번째 컬럼이 잘렸고 카드의 직무·지원일이 말줄임으로 잘렸다. 컬럼을 5등분(최소 폭 `min-w-280`)하고 해당 줄을 줄바꿈 가능하게 바꿨다.
- `npm run lint`: 종료 코드 0, 출력 오류 없음.
- `npm run test`: 종료 코드 0, 19파일 349개 통과(변경 전 17파일 341개; 새 테스트 8개). 이번에는 timeout이 없었다.
- `npm run build`: 종료 코드 0.
- `npx prettier --check "src/**/*.{ts,tsx,css}"`: `All matched files use Prettier code style!`.
- 새 테스트: 그룹화 단위 2개(`applicantBoard.test.ts`), 화면 6개(`ApplicantBoard.test.tsx`: 전환 시 다섯 컬럼과 카드 내용, `?layout=board`로 시작하고 상세 열기, 이동 성공 시 컬럼 이동과 인원 수, 강제 실패 시 원래 컬럼 복귀와 실패 알림, 이름 검색, 50장 제한과 `더 보기`).
- 브라우저(Chrome, 개발 서버)에서 `?layout=board`를 1280px 폭으로 열어 다섯 컬럼과 카드를 확인했다(`board-view-1280.png`). 375px 폭은 창 최소 폭 제한으로 실제 뷰포트가 500px(문서 폭 485px)이었고, 그 폭에서 페이지 전체는 가로로 밀리지 않고 보드 영역만 가로로 스크롤됐다(스크롤 폭 1120px, 보이는 폭 461px; `board-view-375.png`). 진짜 375px 폭은 미검증.
- 브라우저에서 보드의 단계 이동·키보드 조작을 직접 해 보지 않았다(미검증). 이 동작은 위 테스트에 의존한다.
- 카드에 다음 할 일·기한 줄은 넣지 않았다(이슈가 선택 사항으로 둠).
- 독립 리뷰 1회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head d40e3d3, Node v24.18.0):
  - `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(19파일 349개), `npm run build` 종료 코드 0, `npx prettier --check` 종료 코드 0.
  - 브라우저 1280px(문서 1280, 보드 1216/1216)과 375px(문서 375, 보드 보이는 폭 351, 내용 1120): 다섯 컬럼이 보이고 가로 넘침은 보드 안에서만 생겼다.
  - 보기 전환, 카드 상세 열기, 단계 변경 확인을 키보드 Enter로 조작했고 콘솔 오류는 없었다.
  - 브라우저에서 강제 실패 이동과 1,000건 성능은 미검증.
  - 지적 3건: (1) 키보드로 이동을 확정하면 카드가 새 컬럼에 다시 그려지며 포커스가 `BODY`로 빠진다. (2) 이동 테스트가 낙관적 업데이트를 증명하지 못한다. (3) `뒤로 가기에서 유지` 검증이 없고, 보기 전환마다 히스토리 항목을 쌓자는 제안이 있었다.
  - 처리: (1) 보드 영역에도 포커스 추적을 붙여 이동·롤백 뒤 같은 카드의 이름 버튼으로 포커스를 돌려주게 고쳤다. 수정 없이는 새 테스트 2개가 실패하는 것을 확인했다. (2) PATCH 응답을 붙잡아 두는 방식으로 성공·실패 테스트를 다시 썼다. 대기 중 카드가 이미 대상 컬럼에서 처리 중 표시(`aria-busy`, 버튼 비활성)인지 확인한 뒤 응답을 풀어 결과를 확인한다. (3) 상세를 연 뒤 뒤로 가도 보드가 유지되는 테스트를 추가했다. 히스토리 항목을 쌓는 제안은 받아들이지 않았다. 이슈가 기존 URL 상태 규칙(필터와 같이 `replace`)을 따르라고 했기 때문이다.
- 독립 리뷰 2회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 3ba153a, 375px, 키보드만 사용):
  - Robin Choi를 서류검토에서 면접으로 이동한 뒤 `document.activeElement`가 면접 컬럼 그 카드의 이름 버튼이었고 인원 수는 6→5, 6→7로 바뀌었다.
  - 표 보기에서 필터를 건 채 이동하면 이전처럼 포커스가 `지원자` 제목으로 돌아갔다.
  - 상세를 열고 뒤로 가도 `?layout=board`와 보드가 유지됐다.
  - 지적: (1) 375px에서 면접→처우협의로 옮긴 카드의 포커스 버튼이 보드의 보이는 영역 밖에 있었다(버튼 왼쪽 끝 490px, 보드 오른쪽 끝 363px, `scrollLeft` 0). (2) 뒤로 가기 테스트가 뒤로 가기 전에 상세 패널이 실제로 보이는지 확인하지 않았다. 둘 다 이 커밋에서 고쳤다: 포커스를 복원할 때 보드 카드에 `scrollIntoView({ block: 'nearest', inline: 'nearest' })`를 호출하고(표는 그대로), 호출을 모의해 이동한 카드에 대해 불리는지 확인하는 단언을 추가했다. 뒤로 가기 테스트는 이전에 상세 대화상자가 보이는지, 이후에 사라졌는지 확인한다.
  - 리뷰어는 PR에 커밋이 여러 개라는 점도 짚었다. 리뷰 수정은 amend 없이 추가한다는 저장소 규칙에 따라 바꾸지 않았다.
- 수정 뒤 검증(내가 실행): `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(19파일 350개), `npm run build` 종료 코드 0, `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과, `git diff --check` 통과.
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(board-view): 지원자 탭에 단계별 컬럼 보드 보기 복원

  - 지원자 탭에 표/보드 전환을 추가하고 ?layout=board로 URL에 유지
  - 다섯 단계 컬럼에 이름·직무·지원일·단계 카드를 보여 주고 기존 단계 이동 버튼과 낙관적 업데이트를 그대로 사용
  - 단계별 그룹화를 순수 함수로 분리하고 컬럼당 50장씩 그려 더 보기로 확장
  ```

- 해시: `d40e3d3`
- 후속 커밋: `3ba153a`, `d39ec55`

## [seed-relative-dates] 시드 데이터를 오늘 기준으로 생성

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·커밋 요청 대기 게이트는 이번 에픽에서 건너뛴다.

### 프롬프트 1 — 최초 요청

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 진행 지시

```text
응 쭉쭉 진행해. 완료까지.
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/20 (에픽 #15)
- 기본 시드의 지원일·포지션 마감일·메모 날짜가 2026-08~10으로 고정돼 있고, 타임라인에 단계 변경 이벤트가 없어 리포트 탭이 비어 있다.
- 지원일, 마감일, 단계 변경 이력, 메모 날짜를 `today` 기준 상대 날짜로 만들고 `createSeedApplicants(size, today)`의 결정성을 유지한다.
- 메모를 자리 채움 문장에서 짧은 메모 몇 개로 바꾸고, 시드 문구의 `인터뷰`·`처우안`을 `면접`·`오퍼`로 맞춘다.
- 저장된 데이터와 저장소 키는 건드리지 않고 화면 컴포넌트·selector는 바꾸지 않는다.

### AI 출력 요지

- `createSeedApplicants`: 지원일을 오늘 7~56일 전으로 정하고(`7 + (index * 7) % 50`), 현재 단계까지의 경로를 `지원서 접수`(`toStage: DOCUMENT_REVIEW`)와 `fromStage`/`toStage`가 있는 단계 이벤트로 넣었다. 이벤트 형식은 `applyStageTransition`이 남기는 것과 같게(id, at, actor, fromStage, toStage, rejectionReason, label) 직접 만들었고, 날짜는 지원일과 오늘 사이에서 순서대로 늘어난다. 불합격은 서류검토·면접·처우협의 중 한 곳에서 탈락하도록 섞었고 사유와 `rejectionReason`을 함께 채웠다.
- `createSeedPositions(today)`를 추가하고 `SEED_POSITIONS`는 `createSeedPositions()` 결과로 유지해 기존 import는 그대로 둔다. `OPEN`·`PAUSED`는 오늘 +10~45일, `CLOSED`는 오늘 −10일이다.
- `note`·`notes`를 메모 5개 중에서 고르고 메모 날짜를 마지막 이벤트 날짜로 바꿨다. 시드 문구를 `면접 준비`, `면접 일정 등록`, `오퍼 발송`, `다음 면접에서 …`로 바꿨다.
- 시드 문구를 비교·판별에 쓰는 코드는 없었다(`grep`). `stages.ts`·`operations.ts`가 같은 옛 문구(`인터뷰 준비` 등)를 직접 만들지만 이 이슈 범위 밖이라 두었다. 그래서 시드와 실제 단계 이동이 남기는 `nextAction` 문구가 당분간 다르다.
- 테스트: `seedApplicants.test.ts`의 지원일 기대값을 고정 `today`로 바꾸고 새 테스트 3개(날짜 순서·범위, 포지션 마감일, 리포트 전환·소요 기간)를 더했다. `recruitmentInsights.test.ts`의 "단계 수로 이력을 추정하지 않는다" 테스트는 시드에 이벤트가 생겨, 시드 타임라인을 접수 이벤트 하나로 바꿔 같은 의도를 유지했다.

### 리뷰 / 검증

- `npx tsc --noEmit -p tsconfig.app.json`: 오류 없음(첫 작성에서 나온 `rejectionReason` 타입 오류는 타임라인을 `ApplicantTimelineEvent[]`로 선언해 고쳤다).
- `npm run lint`: 통과(출력 없음).
- `npm run test`: 17파일 344개 통과(base 341개, 새 테스트 3개). 수정 도중 한 번 실행에서 37개가 실패했으나(`stages.test.ts` 등 시드와 무관한 기대값 포함), 이후 같은 코드로 다시 실행하면 통과했고 그 원인은 확인하지 못했다(추정: 시드 수정 중간 상태에서 실행됨).
- `npm run build`: 통과.
- 같은 변경 전 base에서 `npx vitest run --maxWorkers=2`: 17파일 341개 통과(비교용).
- 프롬프트 계약 테스트: 처음에는 `grep -rl PROMPTS`로만 찾아 보지 못해 실행하지 않았다. 리뷰 뒤 `node --test .agents/skills/prompt-record/prompt-record.test.mjs`를 실행해 5개 통과, 0개 실패했다.
- 브라우저에서 저장 데이터 없이 지원자·오늘 할 일·캘린더·포지션·리포트 탭을 열어 `2026.08`·`2026.09`가 없는지 확인하는 일은 하지 못했다(미검증). chrome-devtools 브라우저가 이미 다른 프로필로 실행 중이라 열 수 없었다.
- 1,000건 생성 비용 측정은 하지 않았다(미검증). 기존 `createSeedApplicants(1000)` 테스트는 통과했다.
- `origin/dev`(d617fee, PR #26 보드 보기 포함)를 병합한 뒤 다시 실행: `npm run lint` 통과, `npm run test` 19파일 354개 통과, `npm run build` 통과, `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `git diff --check` 통과. 병합 충돌은 `PROMPTS.md`뿐이었고 보드 테스트는 시드 때문에 실패하지 않았다.
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.
- 독립 리뷰 1회차 (리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 2eb33ab, Node v24.18.0):
  - `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(17파일 344개), `npm run build` 종료 코드 0, `npx tsc --noEmit -p tsconfig.app.json` 종료 코드 0.
  - 새 브라우저 프로필에서 1280px과 375px로 지원자·오늘 할 일·캘린더·포지션·기록 분석을 확인했다: 지원자 30명, 포지션 6개, 리포트는 24명 기준, 고정된 2026-08/09 문구 없음, 콘솔 오류 없음.
  - `node --test .agents/skills/prompt-record/prompt-record.test.mjs .codex/hooks/capture-prompt.test.mjs` 종료 코드 0, 7개 통과.
  - 1,000건 생성 비용은 미검증.
  - 지적 2건: (1) `migrateWorkspaceFields`가 타임라인 없는 저장 지원자에게 시드의 단계 이력을 복사해, 서류검토 단계의 저장 데이터가 "서류검토 → 불합격" 이력을 얻고 리포트에 집계됨(재현됨). (2) 기록이 계약 테스트를 찾을 수 없다고 잘못 적고 있었음. (1)은 커밋 e1c5f35에서 고쳤고, 그 커밋에는 내가 실행한 계약 테스트 5개 통과 기록도 넣었다. (2)의 정확한 문구와 리뷰어의 7개 통과 결과는 커밋 1afdd38에서 기록했다.
- 독립 리뷰 2회차 (리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head e1c5f35):
  - 타임라인 수정을 확인했다(회귀 테스트는 base와 2eb33ab에서 실패하고 e1c5f35에서 통과).
  - 지적 2건: (1) `migrateWorkspaceFields`가 `notes` 없는 저장 지원자에게 시드 메모를 복사해, 저장된 `applicant-001`이 실제 담당자 이름으로 일주일 전 날짜의 `희망 연봉 범위 확인함` 메모를 얻음(재현됨). (2) 위 기록 누락. 둘 다 이 커밋에서 고쳤다.
  - 바꾸지 않은 것: 사용자의 수동 검증 또는 명시적 수락은 아직 대기 중이다(사용자 결정). 리뷰 수정을 amend 없이 추가하는 저장소 규칙 때문에 PR 커밋이 둘 이상이다.
  - 알려진 한계: `owner`·`positionId`·`nextAction`·`dueDate`·`schedule`·`evaluations`는 저장 데이터에 없으면 여전히 시드 값으로 채워진다(base 동작, 이 범위 밖).
- 독립 리뷰 3회차 (리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 1afdd38):
  - `notes` 수정을 확인했다. 같은 단언을 e1c5f35에서 재현하면 실패(시드 메모가 복사됨)하고 head에서는 `notes: []`로 통과한다. lint·test·build 통과.
  - 브라우저 확인과 1,000건 생성 비용은 미검증.
  - 지적 1건: 위 1회차 지적이 모두 e1c5f35에서 고쳐졌다고 적은 기록이 실제 커밋 이력과 달랐다. 이 커밋에서 바로잡았다.
- 수정(리뷰 지적 1): `mockDb.ts`가 타임라인 없는 저장 지원자에게 `[]`를 주도록 바꾸고 `mockDb.test.ts`에 회귀 테스트를 더했다. 복사된 시드 타임라인에 기대던 기존 테스트가 있는지 확인하려고 전체 테스트를 돌렸고, 한 곳이 실패해 보였으나 새 시드 생성분(1,000건 모드는 새 저장소)이라 원래 단언(길이 2)이 맞아 그대로 두었다. 다른 단언은 바꾸지 않았다.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(seed-relative-dates): 시드 데이터를 오늘 기준 날짜로 생성

  - 지원일·포지션 마감일·메모 날짜를 today 기준 상대 날짜로 변경
  - 현재 단계까지의 단계 변경 이벤트를 타임라인에 넣어 리포트 탭에 데이터 제공
  - 메모를 짧은 문장으로 바꾸고 시드 문구의 인터뷰·처우안을 면접·오퍼로 통일
  ```

- 해시: `2eb33ab`
- 후속 커밋: `e1c5f35`, `1afdd38`, `6f5cf88`

## [ui-copy] 화면 문구 정리: 구현 설명 삭제, 어색한 한글화 교체, 용어 통일

### 기록 출처

- 수동 기록이다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 hook 생성 기록이 아니다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #15에 적힌 사용자 원문을 그대로 옮긴다.

### 프롬프트

프롬프트 1:

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

프롬프트 2 (분석과 개선 제안, 진행 순서를 보고받은 뒤):

```text
응 쭉쭉 진행해. 완료까지.
```

작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/19

- 구현 사정을 설명하는 문구(로컬 데이터 안내, 영어 머리글, 보조 문구 등)를 화면에서 삭제한다.
- 어색한 한글화와 영어 잔재를 정해진 대응표대로 교체한다(날짜 `12월 22일 (화)`, `리포트`, `단계 수정` 등).
- 면접·오퍼·지원자·다음 할 일로 용어를 통일한다.
- 문구와 그 문구를 단언하는 테스트 기대값만 바꾼다. 시드 데이터·`DECISIONS.md`·`docs/`는 건드리지 않는다.

### AI 출력 요지

- 리뷰 반영: 리포트 머리말 `단계별 전환율과 단계별 소요 기간은 단계 변경 이력이 있는 지원자 N명 기준입니다.`, 전환율 설명 `한 단계에서 나간 이동 중 각 경로가 차지한 비율입니다. 전체 지원자 합격률과는 다릅니다.`, 초안 정리 실패 알림 `저장은 됐지만 작성 중이던 초안을 지우지 못했습니다.`는 이슈 표와 다르다(표의 문구가 분모·상태 표시와 어긋남).
- 이슈 표의 삭제·교체 항목을 `App.tsx`, 화면 컴포넌트, 모델 라벨, `index.html` `<title>`에 적용했다. 삭제는 요소 단위로 하고, 지표 카드 `detail`과 탭 개수 배지는 선택 값으로 바꿔 없을 때 그리지 않게 했다.
- 헤더 날짜는 `Intl.DateTimeFormat('ko-KR')`로 만든다. 표에 없던 `지원 건` 일부와 `정정` 계열 문구도 같은 원칙으로 고쳤다.
- 타임라인에 저장된 이벤트 라벨을 읽어 판별하는 `recruitmentInsights.ts`의 `지원 상태 (철회|오퍼 거절) · `, `오퍼 지원자 거절 · ` 패턴과 그 라벨을 만드는 `OFFER_STATUS_LABELS`·`LIFECYCLE_LABELS`는 바꾸지 않았다.
- 테스트는 기대 문자열만 바꿨다. 지우거나 약화한 단언은 없다.

### 리뷰 / 검증

- `npm run lint`: 통과(오류 0).
- `npm run test`: 17 파일, 341개 통과. 변경 전에도 341개였다(수 감소 없음). 첫 실행에서 옛 문구를 기대하던 37개가 실패해 기대 문자열만 고쳤다.
- `npm run build`: 통과(번들 500kB 초과 경고만 있음).
- 수용 기준 grep, 리뷰 반영 후 다시 실행: `grep -rnE "로컬 처리자|로컬 데이터|인증/공유|인터뷰|다음 액션|다음 행동|면접 집행|기술 식별정보|관측된|측정 기록|기록 기반|재접촉|신규 사람|linkedApplicationId로|처우안|수동 기록입니다|APPLICANT DETAIL|DAILY OPERATIONS|HEADCOUNT" src --include='*.ts' --include='*.tsx' --exclude='*.test.*' --exclude=seedApplicants.ts` → 출력 없음(exit 1).
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과. `git diff --check`: 통과(프롬프트 1 원문 끝의 공백 한 칸만 제거했고 문구는 그대로다).
- 삭제한 요소가 쓰던 CSS(`.liveDot`, `.eyebrow`)는 범위 밖이라 남겼다. 실제 브라우저 확인은 하지 않았다(`미검증`).
- 독립 리뷰(1회차, 리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 2cbfc08, Node v24.18.0): `npm run lint` exit 0, `npm run test` exit 0(17 파일 341개, 52.02s), `npm run build` exit 0, 수용 기준 grep 일치 없음. 브라우저에서 1280x900·375x900으로 지원자 목록, 접수 대화상자, 오늘 할 일, 캘린더, 포지션, 리포트, 지원자 상세, 피드백 폼을 확인했고 콘솔 오류는 없었다. 실제 저장, 저장소 실패 재현, 단계 수정 확인은 브라우저에서 미검증이다. 1회차 지적은 6건이었고 모두 반영했다. 커밋 6561fea에 들어간 것: 리포트 머리말·전환율 설명 문구, 초안 정리 실패 알림 문구, 이 기록(수동 검증 줄·독립 리뷰·grep 전체 명령). 커밋이 아니라 PR 본문에서 `gh pr edit`로 바꾼 것: 누락된 이전→이후 표 행, 초안 이탈 확인 4곳 정정, 이슈 표와 다른 문구의 사유, grep 전체 명령. 수용 기준 grep 재실행과 독립 리뷰 항목 추가는 조율 세션의 추가 요청이었고 리뷰어의 지적이 아니다.
- 독립 리뷰(2회차, 리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 6561fea): 리포트 머리말의 적용 범위가 아직 모호하다, 1회차 지적 건수 기록 오류, PR 본문에 남은 낡은 문장, 이 3건을 지적했고 모두 반영했다. 커밋 3fd2bb6에 들어간 것: 머리말 문구(`단계별 전환율과 단계별 소요 기간은 …`)와 1회차 지적 건수 기록 정정. 커밋이 아니라 PR 본문에서 바꾼 것: 낡은 Summary 문장 삭제와 표의 머리말 행 갱신. 바꾸지 않은 두 가지도 같이 적는다: 사용자 수동 검증 또는 명시적 수락은 아직 대기 중이며 이는 사용자가 정할 일이다. PR 커밋이 여러 개인 것은 리뷰 반영을 amend 없이 추가하는 저장소 규칙 때문이다.
- 독립 리뷰(3회차, 리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 3fd2bb6, Node v24.18.0): 2회차 반영을 확인했고 `npm run lint` 종료 0, `npm run test` 종료 0(17개 파일 341개, 42.64초), `npm run build` 종료 0(Vite 빌드 392ms, 500kB 초과 번들 경고), `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 종료 0(5개 통과), `git diff --check origin/dev...HEAD` 종료 0, 수용 기준 grep 종료 1·출력 없음. 브라우저·하네스·배포는 미검증이다. 지적은 1건(1·2회차 수정 위치를 커밋과 PR 본문으로 구분하지 않은 이 기록 문구)이며 이 커밋에서 고쳤다.
- 리뷰 반영 후 내가 다시 실행: `npm run lint` exit 0, `npm run test` exit 0(17 파일 341개), `npm run build` exit 0.
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

- dev 병합(리뷰 후): `origin/dev` 7766944(PR #26 보드 보기, PR #27 시드 날짜 포함)를 병합 커밋 98752f8로 합쳤다. 충돌은 `PROMPTS.md` 하나였고 dev의 파일을 그대로 두고 `[ui-copy]` 섹션만 끝에 붙여 풀었다(`git diff origin/dev -- PROMPTS.md`에서 삭제 줄 0).
- 병합으로 들어온 코드의 문구: 보드(`ApplicantBoard.tsx`, `applicantBoard.ts`, `useWorkspaceNavigation.ts`)와 시드 코드(`seedApplicants.ts`)에 바꿀 화면 문구는 없었다. 시드의 `면접 준비`·`면접 일정 등록`·`오퍼 발송`·`서류 검토`는 `stages.ts`가 만드는 문구와 같아 시드는 수정하지 않았다. 바꾼 것은 보드 테스트 기대값 `면접 집행 · 이름 · ID` → `면접 진행 · 이름 · ID`(`ApplicantBoard.test.tsx`, 2개 테스트) 하나이며 병합 커밋과 분리한 커밋 7402ab0에 있다.
- 병합 후 내가 7402ab0에서 다시 실행: `npm run lint` exit 0, `npm run test` exit 0(19 파일 354개; 병합 직후 98752f8에서는 보드 테스트 2개가 옛 문구 때문에 실패했다), `npm run build` exit 0, `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `git diff --check` 통과, 수용 기준 grep(전체 명령 동일) 종료 1·출력 없음.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(ui-copy): 화면 문구에서 구현 설명을 빼고 용어를 통일

  - 로컬 데이터 안내, 영어 머리글, 지표 보조 문구 등 구현 설명 삭제
  - 어색한 한글화와 영어 날짜를 사내 도구 어투로 교체
  - 인터뷰→면접, 처우안→오퍼, 다음 액션→다음 할 일 등 용어 통일
  - 테스트는 기대 문자열만 갱신
  ```

- 해시: `2cbfc08`
- 후속 커밋: `6561fea`, `3fd2bb6`, `de6deb9`, `7402ab0`, `225f29a`

## [applicant-actions-detail] 지원자 행 액션과 상세 패널 정리

### 기록 출처

- 수동 기록이다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 hook 생성 기록이 아니다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #15에 적힌 사용자 원문을 그대로 옮긴다.

### 프롬프트

프롬프트 1:

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

프롬프트 2 (분석과 개선 제안, 진행 순서를 보고받은 뒤):

```text
응 쭉쭉 진행해. 완료까지.
```

작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/23

- 표의 진행 중인 행을 `[다음 할 일(primary)] [단계 이동(outline)] [⋯]` 한 줄로 만들고, `⋯` 메뉴에 `불합격 처리`와 `상세 보기`를 둔다. 종료된 행은 버튼 없이 `종료`만 보인다.
- 상세 헤더는 이름·단계 배지, 그 아래 `직무 · 담당 이름` 한 줄로 직무를 한 번만 보인다.
- 업무 탭의 운영 폼을 단계별로 바로 보이는 묶음과 `다른 작업` 아래 묶음으로 나누고, 모든 폼은 계속 마운트한다. 매핑은 순수 함수와 단위 테스트로 둔다.
- 폼 제목 행을 14px, 행 전체 클릭, chevron, hover·focus 스타일로 키운다. 지원 정보 탭의 `다음 할 일`은 표와 같은 `applicantWork` 라벨을 쓴다.

### AI 출력 요지

- `model/applicantWork.ts`에 단계별 바로 보일 폼 제목 매핑과 `getPrimaryOperationTitles`(대표 업무의 폼은 항상 포함)를 추가했다.
- `StageActionButtons`에서 `secondary` 속성을 없애 단계 이동 버튼을 항상 outline으로 두고, `onOpenDetail`이 있을 때만 `⋯` 메뉴에 `상세 보기`를 넣는다(보드 카드는 넘기지 않아 모양이 그대로다). 종료 글자는 `종료됨`에서 `종료`로 바꿨다. 표의 작업 칸은 한 줄 flex이고 종료된 행은 파란 버튼을 그리지 않는다.
- `ApplicantOperations`는 폼 래퍼를 한 배열에 key와 함께 모아 바로 보일 폼, `다른 작업` 토글, 나머지 폼 순서로 그린다. 같은 부모의 key라 단계가 바뀌어도 폼이 다시 마운트되지 않고, 접힌 폼은 `hidden`일 뿐 계속 마운트되어 있다. `ApplicantDetail`의 바로가기는 대상 폼이 접힌 묶음에 있으면 토글을 눌러 펼친 뒤 포커스를 옮긴다.
- 상세 헤더에 단계 배지를 올리고 두 번 나오던 직무 줄을 하나로 합쳤다. 업무 탭 하단의 단계 배지는 헤더로 옮겼다. 지원 정보 탭 `다음 할 일`은 `getApplicantWork` 라벨을 보인다.
- `App.module.css` 끝에 `.operationSummary`(14px, 최소 높이 44px, chevron, hover·focus-visible)를 추가했다. 새 문구는 `종료`, `다른 작업`뿐이고 `상세 보기`는 기존 문구다.
- 테스트: 숨겨진 폼을 찾던 기존 테스트 3곳과 `openForm` 헬퍼는 `다른 작업`을 먼저 펼치도록 고치고, `현재 채용 단계` 묶음에서 단계 글자를 찾던 단언은 헤더 기준으로 옮겼다. 약화하거나 지운 단언은 없다.

### 리뷰 / 검증

실행 시점은 모두 커밋 전, `c7b2ab4`(origin/dev) 위의 작업 트리이며 Node v24.18.0이다.

- `npm run lint`: 종료 0, 오류 없음.
- `npm run test`: 20 파일 359개 통과(변경 전 354개). 새 테스트 5개: 단계별 매핑 단위 테스트, 행 버튼 구성·`⋯` 메뉴 두 항목·종료된 행 버튼 없음(`App.test.tsx`), 지원 정보 탭 다음 할 일이 표와 같음(`App.test.tsx`), 바로 보일 폼과 `다른 작업` 접힘, 접힌 폼으로의 바로가기가 묶음을 펼치고 포커스를 옮김(`ApplicantDetail.test.tsx`). 첫 실행에서 숨겨진 폼 때문에 8개가 실패했고 위 테스트 수정 뒤 모두 통과했다. `ApplicantBoard.test.tsx`는 고치지 않고 통과했다.
- `npm run build`: 종료 0(번들 500kB 초과 경고만 있음).
- 이 변경에는 지연된 응답을 잡고 중간 상태를 단언해야 하는 낙관적 업데이트·pending·포커스 로직을 새로 만들지 않았다. 기존 단계 이동·롤백·확인 dialog·보드 포커스 복원 테스트가 그대로 통과했다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과. `git diff --check`: 종료 0.
- 독립 리뷰(1회차, 리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 70982d4, Node v24.18.0): `npm run lint` exit 0, `npm run test` exit 0(20 파일 359개), `npm run build` exit 0. 브라우저 1280px·375px에서 확인된 것: 진행 중인 행의 세 조작이 한 줄(행 높이 67px), Tab 순서 다음 할 일 → 단계 이동 → 더 보기, 메뉴 항목, 종료된 행, 헤더의 직무 한 번 표시, 단계 이동 중에도 같은 DOM 노드로 남는 초안, 보드 카드 이동과 pending 표시. 리뷰어가 확인하지 않은 것: 단계·탭·너비 조합별 키보드 순회 전체, 제목 행 양 끝 클릭, hover·focus 시각 효과. 지적 5건(모두 수정 커밋 `fix(applicant-actions-detail)`에 반영, 이 기록과 같은 커밋이며 SHA는 PR 본문에 적는다):
  1. 접힌 `다른 작업`의 폼으로 바로가기하면 `hidden`이 빠지기 전에 `focus()`가 실행돼 포커스가 닫기 버튼에 남음(jsdom은 잡지 못함). 토글을 누른 뒤 다음 프레임에 다시 포커스하게 고쳤다. 새 테스트는 `focus()` 호출 시점에 `[hidden]` 조상이 없는지 단언하며, 다음 프레임 재호출을 빼면 실패하는 것을 내가 확인했다.
  2. `보관·복원`이 항상 지원 정보 탭으로 가서 불합격 지원자의 업무 탭에 연락 기록만 보임. `getOperationPane`을 두어 불합격 단계에서는 `보관·복원`을 업무 탭에 두고, 상세의 탭 선택도 같은 함수를 쓴다. 테스트 추가.
  3. 기존 `.detailSection summary`가 더 구체적이어서 제목 행이 12px로 그려짐. 셀렉터를 `.detailSection .operationSummary`로 올려 `!important` 없이 이기게 했다. 브라우저의 계산된 글자 크기는 확인하지 못했다(`미검증`, 크롬 도구 프로필 충돌).
  4. 상세가 자기 날짜로 `getApplicantWork`를 계산해 표와 다른 라벨이 나옴. 화면의 `today`를 `ApplicantDetail`과 `ApplicantOperations`에 넘겨 하나로 맞췄고, 날짜를 명시한 테스트(재연락 기한 전날과 당일)를 추가했다.
  5. `종료됨` → `종료`가 공유 컴포넌트라 보드의 종료된 카드와 상세 패널의 현재 단계 영역에도 바뀜. 조율 세션 결정으로 세 곳 모두 `종료`를 유지한다. 코드 변경은 없고 PR 본문에서 이전 → 이후와 이슈가 표만 지정했다는 점을 적고 "보드 모양 그대로" 문장을 고쳤다(PR 본문만 변경).
- (커밋 70982d4, 리뷰 전 시점의 기록) 실제 브라우저(1280px, 375px)에서 행 높이, 상세 헤더, 폼 묶음, 키보드 조작은 확인하지 못했다. 크롬 도구가 이미 실행 중인 브라우저 프로필 충돌로 열리지 않았다. 스크린샷 없음, `미검증`.
- (커밋 70982d4, 리뷰 전 시점의 기록) 상세 패널의 `다음 할 일`과 표는 둘 다 `getApplicantWork`를 쓰지만 상세는 오늘 날짜 기본값을 쓰고 표는 화면의 `today`를 받는다. 이 날짜 차이로 라벨이 갈리는 경우는 확인하지 않았다(`미검증`).
- 현재 상태: 날짜 출처는 5862036에서 화면의 `today`로 하나로 합쳤다. 실제 브라우저 확인은 내가 하지 않았고 리뷰어가 1·2회차에 했다(아래·위 독립 리뷰 항목).
- 리뷰 반영 후 내가 `70982d4` 위 작업 트리(커밋 전)에서 다시 실행: `npm run lint` exit 0, `npm run test` exit 0(20 파일 361개), `npm run build` exit 0, `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `git diff --check` exit 0. `origin/dev`는 c7b2ab4에서 움직이지 않아 병합은 없었다.
- 독립 리뷰(2회차, 리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 5862036, Node v24.18.0): `npm run lint` 종료 0, `npm run test` 종료 0(20개 파일 361개 통과, 시간 초과 없음), `npm run build` 종료 0(500kB 초과 청크 경고), `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 종료 0(5개 통과), `git diff --check` 종료 0. Chrome에서 확인된 것 네 가지: `다른 작업` 안의 폼으로 포커스가 이동함(직접 마운트와 표에서 진입), 불합격 지원자의 업무 탭에 연락 기록과 보관·복원이 보임, 제목 행이 1280px·375px에서 14px/44px, 자정을 넘겨도 표와 상세의 다음 할 일 라벨이 같음. 행 높이는 1280px에서 66.5px. 이번 회차에 확인하지 않은 것: 키보드 순회 전체, 제목 행 양 끝 클릭, hover·focus 시각 효과. 지적 2건(낮음)은 이 커밋에서 고쳤다: ① 보관된 불합격 지원자의 안내 문구가 지원 정보 탭을 가리킴 → `보관된 지원자입니다. 복원 여부를 확인하세요.`로 위치를 뺐다(코드 변경, 이 커밋). ② 이 기록의 리뷰 전 시점 문장이 현재 상태처럼 읽힘 → 시점을 표시하고 현재 상태 줄을 추가했다(PROMPTS.md만 변경, 이 커밋). PR 본문에는 ①의 이전 → 이후 행을 추가했다(PR 본문만 변경).
- 독립 리뷰(3회차, 리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 5384536, Node v24.18.0): 2회차 수정 두 건 확인. `npm run lint` 종료 0, `npm run test` 종료 0(20개 파일 361개 통과, 52.10초, 시간 초과 없음), `npm run build` 종료 0(500kB 초과 청크 경고), `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 종료 0(5개 통과), `git diff --check` 종료 0. 브라우저 1280px에서 확인된 것: 행의 세 조작이 순서대로 도달됨, 메뉴가 Space·방향키로 동작, 두 탭의 모든 폼 제목과 입력에 도달, 제목 행 양 끝 클릭으로 열고 닫힘, hover(연한 회색)와 focus(3px 파란 링)가 구분됨. 375px에서 표와 상세를 열었고 제목 행 너비 317px에 focus가 보임. 이번 회차에 확인하지 않은 것: 단계 이동의 실제 저장과 폼 제출, 모든 단계·너비 조합. 지적 1건(중간): 키보드로 `⋯ → 상세 보기`를 고르면 패널은 열리지만 포커스가 행의 `더 보기`에 남아 다음 Tab이 다음 행으로 감 → 메뉴 content의 `onCloseAutoFocus`에서 이 항목을 고른 경우에만 포커스 복귀를 막아 패널 안에 남게 했다(`불합격 처리` 취소 시 트리거로 돌아가는 동작은 그대로). 이 커밋에서 고쳤다. 새 테스트(`App.test.tsx`)는 키보드로 메뉴를 열어 `상세 보기`를 고른 뒤 100ms를 기다려 `document.activeElement`가 패널 안인지 단언하며, 수정을 빼고 내가 한 번 실행하니 실패했다(jsdom에서 재현됨). 실제 브라우저에서의 해소는 리뷰어 재확인 전까지 미검증이다.
- 3회차 반영 후 내가 `5384536` 위 작업 트리(커밋 전)에서 다시 실행: `npm run lint` exit 0, `npm run test` exit 0(20 파일 362개), `npm run build` exit 0, `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `git diff --check` exit 0. `origin/dev`는 c7b2ab4 그대로라 병합은 없었다.
- 독립 리뷰(4회차, 읽기 전용 Sonnet 리뷰어의 실행이며 내가 실행한 것이 아니다. Codex 3회차를 모두 쓴 뒤라 Sonnet이 맡았다. head c7ac90a): 실제 Chrome 1280px·375px에서 `⋯ → 상세 보기` + Enter 후 포커스가 패널의 닫기 버튼에 있고 다음 Tab이 `업무` 탭으로 감, 메뉴를 Esc로 닫거나 `불합격 처리`를 취소하면 포커스가 `더 보기`로 돌아옴을 확인했다. `npm run lint`, `npm run test`(362개), `npm run build`, prompt-record 테스트, `git diff --check origin/dev...HEAD`는 모두 종료 0. 리뷰어가 확인하지 않은 것: 저장하지 않은 초안 확인을 취소하는 경로의 브라우저 동작. 지적 1건(중간): 패널이 이미 열린 같은 행에서 `⋯ → 상세 보기`를 고르면 패널이 닫히는데(`App.tsx`의 같은 id 토글) 메뉴의 포커스 복귀가 이미 막혀 포커스가 BODY로 떨어짐(5384536에서는 `더 보기`로 돌아갔다). 초안 확인 취소 때도 코드상 같다. → `onCloseAutoFocus`에서 포커스가 이미 패널(`dialog`) 안에 있을 때만 복귀를 막고 그 외에는 메뉴가 트리거로 돌려주게 했다(`selectApplicant` 토글은 그대로). 이 커밋에서 고쳤다. 새 테스트(`App.test.tsx`: 같은 행 `상세 보기` → 패널 닫힘, 포커스가 그 행의 `더 보기`)는 c7ac90a의 `ApplicantsView.tsx`로 되돌려 내가 실행하면 실패하고 수정하면 통과한다. 3회차의 열기 경로 테스트는 둘 다 통과한다. 초안 확인 취소 경로는 테스트도 브라우저도 없어 `미검증`이다.
- 4회차 반영 후 내가 `c7ac90a` 위 작업 트리(커밋 전)에서 다시 실행: `npm run lint` exit 0, `npm run test` exit 0(20 파일 363개), `npm run build` exit 0, `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `git diff --check` exit 0. `origin/dev`는 c7b2ab4 그대로라 병합은 없었다.
- 2회차 반영 후 내가 `5862036` 위 작업 트리(커밋 전)에서 다시 실행: `npm run lint` exit 0, `npm run test` exit 0(20 파일 361개), `npm run build` exit 0, `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `git diff --check` exit 0. `origin/dev`는 c7b2ab4 그대로라 병합은 없었다.
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.
- 사용자 수동 검증: 미검증 (사용자가 완료까지 진행을 지시)

### 연결 커밋

- 예정 메시지:

  ```text
  feat(applicant-actions-detail): 지원자 행 액션과 상세 패널 폼 배치 정리

  - 표의 행 액션을 다음 할 일·단계 이동·더 보기 한 줄로 정리하고 종료된 행은 종료만 표시
  - 상세 헤더의 직무 중복 제거, 지원 정보의 다음 할 일을 표와 같은 계산값으로 통일
  - 업무 탭 폼을 현재 단계 폼과 다른 작업으로 나누고 폼 제목 행을 키움
  ```

- 해시: `70982d4`
- 후속 커밋: `5862036`, `5384536`, `c7ac90a`, `d73f279`

## [workspace-shell] 워크스페이스 셸: 로딩 중 헤더 유지, 모바일 탭, 지표 카드, 캘린더 툴바

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·커밋 요청 대기 게이트는 이번 에픽에서 건너뛴다.

### 프롬프트 1 — 최초 요청

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 진행 지시

```text
응 쭉쭉 진행해. 완료까지.
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/22 (에픽 #15)
- 지원자 조회 중·실패 때도 헤더(제목, 날짜, 처리자 선택)와 탭을 그리고 본문 자리에만 기존 로딩 문구나 오류·재시도 UI를 둔다. 조회 중 탭 배지는 비운다.
- 탭 줄은 한 줄을 유지하고 넘치면 탭 줄만 가로로 스크롤한다. 라벨·배지는 줄바꿈하지 않고, 현재 탭이 화면 밖이면 보이게 스크롤한다.
- 요약 지표 카드는 오늘 할 일 탭에만 둔다.
- 캘린더 툴바 순서는 `이전 주` `오늘` `다음 주`, 표시 시작일, 유형·직무·담당자 필터로 하고 컨트롤 높이를 맞춘다. 새 문구는 만들지 않는다.

### AI 출력 요지

- `App.tsx`의 로딩·오류 조기 반환을 없애고 같은 문구의 로딩 상태와 오류·재시도 UI를 본문 자리(`workspaceContent`)에 그린다. 안쪽 제목은 헤더가 `h1`을 가지므로 `h2`로 바꿨다. 조회가 끝나기 전에는 탭 배지를 그리지 않고 각 화면도 그리지 않는다.
- 요약 지표 `section`을 오늘 할 일 탭에서만 그린다.
- 탭 `nav`에 ref를 두고 보기가 바뀔 때 현재 탭에 `scrollIntoView({ block: 'nearest', inline: 'nearest' })`를 호출한다.
- `App.module.css`: 탭 줄 `overflow-x: auto`를 모든 폭에 적용, 탭 버튼 `flex: none`·`white-space: nowrap`. 캘린더 툴바는 `align-items: flex-end`로 맞추고 라벨 글자 모양을 지정했다. 560px 이하에서 select가 한 글자로 줄던 문제는 최소 폭 8rem으로 막았다.
- `CalendarView.tsx`: 주 이동 버튼 DOM 순서를 이전 주, 오늘, 다음 주, 표시 시작일로 바꾸고 날짜 입력 높이를 버튼·select와 같은 `h-9 max-sm:h-11`로 맞췄다.
- `App.test.tsx`에 새 테스트 4개를 추가했다.

### 리뷰 / 검증

- 아래 명령은 모두 커밋 전 작업 트리(HEAD d617fee 위의 이 변경)에서 내가 실행했고 Node v24.18.0이다.
- 작업 시작 때 `package-lock.json`이 바뀌어 있어 `git checkout package-lock.json`과 `npm ci`를 실행했다. 잠금 파일은 커밋하지 않는다.
- 브라우저 점검에서 375px 때 select 3개가 한 글자 폭(`모`)으로 줄어든 것을 발견해 최소 폭을 주었다. 수정 뒤 select 폭은 176·173·173px이고 줄이 둘로 나뉜다.
- `npm run lint`: 종료 코드 0, 오류 출력 없음.
- `npm run test`: 종료 코드 0, 19파일 354개 통과(변경 전 350개; 새 테스트 4개). timeout 없음.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과. `npx prettier --check "src/**/*.{ts,tsx,css}"`: 통과. `git diff --check`: 통과.
- 새 테스트: (1) 조회 응답을 붙잡아 둔 채 헤더·탭이 렌더링되고 로딩 문구가 보이며 탭 전환이 되는지, 응답을 풀면 로딩이 사라지고 배지가 채워지는지. (2) 조회 실패 때 헤더·탭이 남고 재시도 버튼이 활성인지. (3) 캘린더 탭에 지표 카드가 없고 오늘 할 일 탭에 있는지. (4) 주 이동 버튼 DOM 순서가 이전 주 → 오늘 → 다음 주인지.
- 기존 테스트에서 고친 것은 없다(지표 카드를 단언하던 테스트는 오늘 할 일 탭에서 확인하고 있어 그대로 통과).
- 브라우저(Chrome DevTools, 개발 서버, 실제 뷰포트 에뮬레이션): `?view=calendar`를 1280px로 열어 툴바가 한 줄로 정렬된 것을 확인했다(`workspace-shell-calendar-1280.png`). 375px에서 `document.documentElement.scrollWidth` 375, `window.innerWidth` 375, 탭 높이 46px 한 종류·`top` 한 값(한 줄), 탭 줄 스크롤 폭 673/보이는 폭 351, 현재 탭이 화면 안(`workspace-shell-calendar-375.png`).
- 375px에서 헤더는 제목 아래에 날짜·처리자가 한 줄로 놓이고, 두 번째 줄에 로컬 데이터 안내가 온다. 제목 → 날짜·사용자 순서로 쌓이는 것은 확인했다.
- 로딩 화면 자체의 시각 확인(`?view=calendar` 새로고침 직후)은 mock 지연이 짧아 캡처하지 못했다. 이 동작은 위 테스트(응답을 붙잡아 둔 상태 단언)에 의존한다. 미검증.
- 선택한 탭이 화면 밖일 때 `scrollIntoView`가 실제로 호출되어 스크롤되는지는 브라우저에서 탭을 끝까지 눌러 보지 않았고 단위 테스트도 없다. 미검증.
- 오늘 할 일·포지션·리포트·보관 탭 화면과 키보드 조작은 브라우저에서 보지 않았다. 미검증.
- `git merge origin/dev`(7766944)에서 `PROMPTS.md`만 충돌했다. dev의 섹션을 그대로 두고 이 섹션을 맨 뒤에 붙여 풀었다. 병합 결과(작업 트리, 병합 커밋 7cfd689 직전)에서 `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 19파일 358개 통과(dev의 새 테스트 포함), `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과.
- 독립 리뷰 1회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head fd65a62, Node v24.18.0):
  - `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(19파일 358개, 48.78초), `npm run build` 종료 코드 0, `npx prettier --check "src/**/*.{ts,tsx,css}"` 종료 코드 0.
  - 브라우저 375px: 문서 폭 375 = 뷰포트, 탭 여섯 개가 한 줄(같은 `top`). 캘린더에서 새로고침한 직후 제목·처리자 select·배지 없는 탭이 로딩 본문과 함께 보였고, 캘린더에 요약 지표는 없었으며 콘솔 오류는 없었다.
  - 지적 2건(둘 다 재현됨, 이 항목과 같은 커밋에서 고쳤다): (1) 375px에서 보관·인재풀 탭을 고른 채 새로고침하면 조회가 끝나 배지가 생기며 버튼이 넓어지는데 탭 줄 스크롤 위치(95px)는 그대로여서 선택된 탭이 뷰포트 밖(x 473–598)에 있었다. (2) 375px에서 캘린더 툴바가 세 줄로 갈라지고 컨트롤 높이가 버튼 36px, 입력·필터 44px로 달랐다.
  - 고친 것: (1) 스크롤 효과의 의존성에 `applicantsPending`을 추가해 조회가 끝난 뒤에도 현재 탭을 다시 보이게 했다. 새 테스트는 `scrollIntoView`를 모의해 처음 1회, 조회가 끝난 뒤 2회 호출되고 둘 다 현재 탭 버튼에 대해 불린 것을 확인한다. (2) 툴바를 두 묶음(주 이동 버튼 3개와 시작일 입력 / 필터 3개)으로 나눠, 375px에서 첫 줄은 버튼 셋과 날짜 입력, 둘째 줄은 필터 셋이 폭을 나눠 쓰게 했다. 1280px에서는 묶음이 `display: contents`라 기존처럼 한 줄이다.
  - 리뷰어가 짚었지만 바꾸지 않은 것: 사용자의 수동 검증 또는 미검증 수락이 아직 없다(사용자가 정할 일). PR에 커밋이 여러 개인 것은 수정과 dev 병합을 amend 없이 추가한다는 저장소 규칙 때문이다.
- 수정 뒤 브라우저 측정(내가 실행, 개발 서버, 커밋 전 작업 트리): 375px에서 툴바 컨트롤 7개의 `top` 값은 396(버튼 3개·날짜 입력), 446(필터 3개) 두 가지이고 높이는 모두 44px다. 1280px에서는 7개 모두 `top` 242 한 값, 높이 36px다. `?view=archive`를 375px로 새로고침하면 조회가 끝난 뒤 현재 탭이 238–363px로 뷰포트 안이고 탭 줄 `scrollLeft`는 322, 문서 폭은 375다(`workspace-shell-calendar-375-r1.png`).
- 수정 뒤 검증(내가 실행, 커밋 전 작업 트리): `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 19파일 359개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과.
- 두 번째 `git merge origin/dev`(c7b2ab4, 병합 커밋 8938a08)에서 `PROMPTS.md`와 `src/App.tsx`가 충돌했다. `PROMPTS.md`는 dev 파일에 이 섹션을 붙여 풀었고(dev 대비 추가만 있음), `App.tsx`는 dev의 문구 변경(탭 메뉴 이름 `주 메뉴`, 로딩 본문 한 줄 삭제, 지표 없는 탭의 배지 생략)을 그대로 받아들이고 이 변경의 구조를 유지했다. 병합 결과(병합 커밋 직전 작업 트리)에서 `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 19파일 359개 통과, prompt-record 테스트 5개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과.
- 독립 리뷰 2회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 678c88c, Node v24.18.0):
  - `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(19파일 359개, 43.16초), `npm run build` 종료 코드 0, `npx prettier --check "src/**/*.{ts,tsx,css}"` 종료 코드 0. 1회차 수정은 375px에서 확인됐다.
  - 지적: (1) 탭 스크롤 효과가 `applicantsPending`에만 반응해, 375px 보관·인재풀에서 첫 조회 뒤 재조회가 실패했다가 다시 시도로 성공하면 배지가 돌아오는데 현재 탭이 x 430–555에 남았다(탭 줄 `scrollLeft` 79). (2) 1280px에서 탭 버튼 키보드 포커스 링이 잘렸다(탭 줄의 `overflow-x: auto`가 `overflow-y`도 `auto`로 만들어서). (3) 561·600px에서 캘린더 툴바가 세 줄이었다. 리뷰어는 이 동작이 dev에도 있다고 했지만 이슈의 수용 기준이라 여기서 고쳤다.
  - 커밋에 들어간 변경(이 항목과 같은 커밋): (1) 스크롤 효과를 배지를 그리는 조건과 같은 `applicantsReady`에 걸었다. 새 테스트는 캐시된 데이터에서 재조회 실패 → 다시 시도 성공 뒤 `scrollIntoView`가 다시 불리고 현재 탭 버튼에 대해 불리는지 확인한다. 의존성을 `[view]`로 되돌리면 새 테스트와 1회차 테스트 모두 실패하는 것을 직접 확인했다. (2) 탭 버튼 `:focus-visible`의 `outline-offset`을 `-3px`로 해 링이 버튼 안쪽에 그려지게 했다(폭별 분기 없음). (3) 툴바 두 줄 배치를 560px에서 1120px 이하로 넓혔다.
  - PR 본문만 바꾼 것: 없음(본문은 수정 내용 요약만 갱신).
- 2회차 수정 뒤 브라우저 측정(내가 실행, 개발 서버, 캘린더 탭, 컨트롤 7개의 `top` 값과 높이): 375px `top` 336·386, 높이 44px / 561px `top` 273·323, 44px / 600px `top` 273·323, 44px / 700px `top` 265·307, 36px / 900px `top` 250·292, 36px / 1121px `top` 218 한 값, 36px / 1280px `top` 218 한 값, 36px. 각 폭에서 문서 폭과 뷰포트가 같았다. 한 줄에 들어가는 폭은 1100px(두 줄)과 1150px(한 줄) 사이였고 CSS 경계는 1120px다. 1120px 정확히는 측정하지 않았다.
- 포커스 링: 1280px과 375px에서 Tab으로 탭 버튼에 포커스를 줘 `:focus-visible` 일치, `outline` 3px solid, `outline-offset` -3px를 확인했고 링 위·아래 끝이 탭 줄 안(1280px: 106–152 / 탭 줄 106–153, 375px: 158–204 / 158–205)이다.
- 2회차 수정 뒤 검증(내가 실행, 커밋 전 작업 트리): `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 19파일 360개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과.
- 독립 리뷰 3회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head da8e06c, Node v24.18.0):
  - `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(19파일 360개, 43.71초), `npm run build` 종료 코드 0, `npx prettier --check 'src/**/*.{ts,tsx,css}'` 종료 코드 0. 2회차의 탭 스크롤·포커스 링 수정은 확인됐다.
  - 지적 2건: (1) 561px·600px에서 두 줄 배치가 날짜 입력을 98px·120px, 담당자 필터를 91px·99px로 줄여 날짜의 일 부분과 `모든 담당자` 끝이 잘렸다(dev에서는 234px·109px로 모두 보였다). (2) PR #28 본문이 다른 PR(`Closes #23`, 행 액션·상세 패널)의 내용으로 덮어써져 있었다.
  - 처리: (1)은 이 커밋에서 고쳤다. 두 줄 배치에서 날짜 입력 묶음 `min-width: 9.5rem`, 필터 `min-width: 7rem`을 주고 필터는 남는 폭을 고르게 나눠 쓴다. (2)는 PR 본문만 바꿨다(`gh pr edit 28 --body-file`로 이 PR 내용 전체를 다시 썼고 커밋 변경은 없다).
- 3회차 수정 뒤 브라우저 측정(내가 실행, 개발 서버, 캘린더 탭). 컨트롤 7개의 `top` 값 / 높이 / 날짜 입력 `clientWidth`=`scrollWidth` / select 3개 `clientWidth`(캔버스로 잰 글자 필요 폭 95·95·107px 이상인지): 375px `top` 336·386 / 44px / 161 / 111·111·111, 561px `top` 273·323 / 44px / 158 / 110·110·110, 600px `top` 273·323 / 44px / 158 / 110·110·110, 700px `top` 265·307 / 36px / 183 / 118·118·118, 900px `top` 250·292 / 36px / 218 / 130·130·130, 1120px `top` 201·243 / 36px / 218 / 130·130·130, 1121px `top` 218 한 값 / 36px / 149 / 95·170·107, 1280px `top` 218 한 값 / 36px / 149 / 95·170·107. 전 폭에서 날짜 입력은 `scrollWidth`가 `clientWidth`와 같고 select는 필요 폭 이상이며 문서 폭과 뷰포트가 같았다. 561px 화면은 스크린샷으로도 글자가 모두 보이는 것을 눈으로 확인했다(`workspace-shell-calendar-561-r3.png`). 세 줄이 되는 폭은 없었다.
- 3회차 수정 뒤 검증(내가 실행, 커밋 전 작업 트리): `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 19파일 360개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과.
- 독립 리뷰 4회차(리뷰어는 Sonnet 에이전트이며 Codex가 아니다. 세 번의 Codex 리뷰를 이미 썼기 때문이다. 리뷰어의 실행이며 내가 실행한 것이 아니다. 읽기 전용, 실제 브라우저, head 83229f4, Node v24.18.0):
  - `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(19파일 360개), `npm run build` 종료 코드 0, prompt-record 계약 테스트 5개 통과, `git diff --check origin/dev...HEAD` 종료 코드 0. 3회차 지적 두 건이 해결된 것도 확인했다.
  - 리뷰어의 측정값은 내 값과 일부 `top`(561px에서 리뷰어 258·308, 내 273·323)과 1121px 날짜 입력 폭(리뷰어 152, 내 149)이 달랐고, 줄 수와 글자 잘림 판정은 일치했다. 차이의 원인은 확인하지 않았다(추정: 측정 환경과 스크롤바 유무).
  - 지적 2건(둘 다 이 커밋에서 고쳤다): (1) 좁은 폰에서 필터 `min-width: 7rem` 셋과 간격이 348px를 필요로 해 320px에서 문서가 360px로 넓어졌고(가로 스크롤 40px, `모든 담당자`가 화면 밖), 360px에서는 날짜 입력과 담당자 필터가 툴바 끝보다 12px 넘어갔다. (2) 561px·600px에서 툴바가 넓어져 제목 열이 줄고(600px 231→192px, 561px 215→153px) 설명이 단어 중간(`평/가`)에서 줄바꿈됐다.
  - 고친 것: (1) 최소 폭(날짜 묶음 9.5rem, 필터 7rem)을 561px 이상 1120px 이하에서만 적용하고 그 아래에서는 세 필터가 줄을 나눠 쓴다. (2) 제목 아래로 툴바를 내리는 기존 중단점을 560px에서 760px로 올렸다(제목 292px와 툴바 약 373px, 간격과 좌우 여백을 합쳐 약 730px가 필요함). 새 레이아웃은 추가하지 않았다. 760px 이하에서는 다른 화면의 제목 영역도 같이 세로로 쌓인다.
- 4회차 수정 뒤 브라우저 측정(내가 실행, 개발 서버, 캘린더 탭). 폭마다 `documentElement.scrollWidth`/뷰포트, 컨트롤 7개 `top`, 높이, 날짜 입력 `clientWidth`/`scrollWidth`, select 폭/글자 필요 폭(95·95·107px), 제목 열 폭과 설명 단어 중간 줄바꿈 여부. 320·360·375px는 모바일 에뮬레이션(스크롤바 없음), 나머지는 데스크톱 에뮬레이션이다.
  - 320px: 320/320, `top` 336·386, 44px, 날짜 106/106, select 93/95·93/95·93/107, 제목 292px, 줄바꿈 없음.
  - 360px: 360/360, 336·386, 44px, 146/146, select 106/95·106/95·106/107(담당자는 1px 부족), 제목 292px, 없음.
  - 375px: 375/375, 336·386, 44px, 161/161, select 111/95·111/95·111/107, 제목 292px, 없음.
  - 561px: 561/561, 356·406, 44px, 335/335, select 169/95·169/95·169/107, 제목 292px, 없음.
  - 600px: 600/600, 356·406, 44px, 374/374, select 182/95·182/95·182/107, 제목 292px, 없음.
  - 700px: 700/700, 348·390, 36px, 474/474, select 215/95·215/95·215/107, 제목 292px, 없음. (중단점을 올리기 전 700px에서는 제목 267px에 설명이 단어 중간에서 줄바꿈됐다.)
  - 761px: 761/761, 250·292, 36px, 218/218, select 130/95·130/95·130/107, 제목 292px, 없음.
  - 900px: 900/900, 250·292, 36px, 218/218, select 130/95·130/95·130/107, 제목 292px, 없음.
  - 1120px: 1120/1120, 201·243, 36px, 218/218, select 130/95·130/95·130/107, 제목 292px, 없음.
  - 1121px: 1121/1121, 218 한 값, 36px, 149/149, select 95/95·170/95·107/107, 제목 292px, 없음.
  - 1280px: 1280/1280, 218 한 값, 36px, 149/149, select 95/95·170/95·107/107, 제목 292px, 없음.
  - 320px에서는 select가 글자 필요 폭보다 좁아(93 대 95, 93 대 107) 글자가 조금 잘린다. dev에서도 같고, 가로 스크롤을 만들지 않으려고 그대로 두었다. 360px 담당자 필터도 1px 부족하다. 561px와 600px 행은 중단점 변경 전에 잰 값이었고, 아래 정정 항목에서 변경 뒤에 다시 쟀다.
  - 데스크톱 에뮬레이션 320·360px(스크롤바 15px 포함)에서도 문서 폭은 뷰포트를 넘지 않았다(305, 345).
- 4회차 수정 뒤 검증(내가 실행, 커밋 전 작업 트리): `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 19파일 360개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과.
- 정정(조율 세션이 023a57d를 점검해 찾은 것이며 독립 리뷰어의 지적이 아니다): 4회차 수정에서 공용 `.viewHeader`의 세로 쌓기 중단점을 560px에서 760px로 올렸는데, `.viewHeader`는 오늘 할 일(`TodayView.tsx`)·포지션(`PositionsView.tsx`)·리포트(`RecruitmentInsights.tsx`)도 쓰므로 그 세 화면이 561~760px에서 제목과 액션을 쌓게 됐다. 이슈 #22는 그것을 요구하지 않았다. 이 커밋에서 공용 `.viewHeader` 규칙을 83229f4의 560px 그대로 되돌리고, 760px 쌓기는 캘린더 헤더에만(`CalendarView.tsx`의 헤더에 `styles.calendarHeader` 클래스를 더해) 적용했다. `git diff origin/dev -- src/App.module.css`에 `.viewHeader` 변경이 남지 않는 것을 확인했다.
- 정정 뒤 브라우저 측정(내가 실행, 개발 서버, 캘린더 탭, 변경 뒤에 측정). 폭: 문서 폭/뷰포트, 컨트롤 7개 `top`, 높이, 날짜 입력 `clientWidth`/`scrollWidth`, select 폭/글자 필요 폭(95·95·107), 제목 열 폭, 설명 단어 중간 줄바꿈 여부. 320·360·375px는 모바일 에뮬레이션, 나머지는 데스크톱 에뮬레이션(스크롤바 15px 포함)이다.
  - 320px: 320/320, 336·386, 44px, 106/106, 93/95·93/95·93/107, 292px, 없음
  - 360px: 360/360, 336·386, 44px, 146/146, 106/95·106/95·106/107, 292px, 없음
  - 375px: 375/375, 336·386, 44px, 161/161, 111/95·111/95·111/107, 292px, 없음
  - 561px: 561/561, 356·406, 44px, 335/335, 169/95·169/95·169/107, 292px, 없음
  - 600px: 600/600, 356·406, 44px, 374/374, 182/95·182/95·182/107, 292px, 없음
  - 700px: 700/700, 348·390, 36px, 474/474, 215/95·215/95·215/107, 292px, 없음
  - 760px: 760/760, 333·375, 36px, 534/534, 235/95·235/95·235/107, 292px, 없음
  - 761px: 761/761, 250·292, 36px, 218/218, 130/95·130/95·130/107, 292px, 없음
  - 900px: 900/900, 250·292, 36px, 218/218, 130/95·130/95·130/107, 292px, 없음
  - 1120px: 1120/1120, 201·243, 36px, 218/218, 130/95·130/95·130/107, 292px, 없음
  - 1121px: 1121/1121, 218 한 값, 36px, 149/149, 95/95·170/95·107/107, 292px, 없음
  - 1280px: 1280/1280, 218 한 값, 36px, 149/149, 95/95·170/95·107/107, 292px, 없음
  - 320px select는 글자 필요 폭보다 좁고(93 대 95·107), 360px 담당자 필터는 1px 부족하다. 023a57d와 같은 값이며 dev와도 같은 한계다. 데스크톱 에뮬레이션의 `documentElement.scrollWidth`가 뷰포트보다 15px 작게 나오는 줄(오늘 할 일 등)은 세로 스크롤바 때문이다.
- 다른 세 화면의 제목·액션 배치(내가 실행). 이 head(개발 서버 5199)와 origin/dev(c7b2ab4, 별도 worktree에 `origin/dev`를 받아 개발 서버 5200으로 직접 실행)에서 같은 폭을 열어 `.viewHeader`의 `flex-direction`과 자식 요소 위치를 쟀다. 600px와 700px 모두 세 화면이 양쪽에서 `row`(나란히)였다.
  - 오늘 할 일 600px: 이 head 자식 left 18·532(top 504·528), dev 18·532(top 489·513) / 700px: 이 head 18·632, dev 18·632. 포지션 600px: 이 head 18·498, dev 18·498 / 700px: 이 head 18·598, dev 18·598. 리포트(자식 하나) 600px·700px: 양쪽 `row`, 폭 422(이 head)·430(dev).
  - left와 폭이 같고, `top`이 오늘 할 일에서 15px 다른 것은 이 PR이 탭 줄에 넣은 `overflow-x: auto`가 데스크톱 에뮬레이션에서 가로 스크롤바를 그리기 때문이라고 추정한다(원인은 확인하지 않았다). 리포트 폭 8px 차이는 세로 스크롤바 유무(문서 `scrollWidth`가 이 head 700·dev 685)로 추정한다. dev 서버의 mock 실패(약 15%)로 오류 화면이 뜬 경우에는 새로고침해 다시 쟀다.
- 정정 뒤 검증(내가 실행, 커밋 전 작업 트리): `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 19파일 360개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과.
- 독립 리뷰 5회차(리뷰어는 Sonnet 에이전트이며 리뷰어의 실행이다. 읽기 전용, 실제 브라우저(헤드리스), 열두 폭, head 0f4efc4, Node v24.18.0):
  - 두 지적(폰 가로 넘침, 눌린 제목 열)이 해결된 것을 확인했다. 320px부터 페이지 가로 스크롤이 없고, 제목 블록은 모든 폭에서 292px이며 단어 중간 줄바꿈이 없고, 툴바 끝을 넘는 컨트롤이 없다. 오늘 할 일·포지션·리포트 화면의 헤더는 600·700px에서 `row`였다. 탭 줄 스크롤바는 공간을 차지하지 않았다(헤드리스 측정).
  - `npm run lint`, `npm run test`(360개), `npm run build`, `git diff --check origin/dev...HEAD` 모두 종료 코드 0.
  - 남은 한계(받아들임, dev와 같다): 320px에서 날짜가 `2026. 12`까지만, 담당자 필터가 `모든 담당`까지만 보인다(95px 대 필요 107px).
  - 확인하지 않은 것(미검증): 스크롤바를 항상 보여 주는 운영체제, 실제 기기.
- origin/dev(d5b5980, PR #29 병합)를 병합했다. 충돌은 `PROMPTS.md` 한 파일뿐이었고 dev 파일 뒤에 이 섹션을 붙여 풀었다(`git diff origin/dev -- PROMPTS.md`에 삭제 줄 없음). `src/App.tsx`, `src/App.module.css`, `src/App.test.tsx`는 자동 병합됐고 충돌 표지가 없다. 병합 뒤 검증(내가 실행, 병합 커밋 직전 작업 트리, origin/dev d5b5980 포함, Node v24.18.0): `npm run lint` 종료 코드 0, `npm run build` 종료 코드 0, `npm run test` 20파일 369개 통과(dev 363개에 이 PR의 새 테스트 6개를 더한 값), `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과, `npx prettier --check "src/**/*.{ts,tsx,css}"` 통과, `git diff --cached --check` 통과.
- 사용자 수동 검증: 미검증 (사용자가 완료까지 진행을 지시)
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(workspace-shell): 로딩 중에도 헤더·탭 유지, 모바일 탭과 캘린더 툴바 정렬

  - 지원자 조회 중·실패 때 헤더와 탭을 그대로 두고 본문 자리에만 로딩·오류 UI를 표시, 조회 중에는 탭 배지를 비움
  - 탭 줄을 한 줄로 유지하고 넘치면 탭 줄만 가로 스크롤, 현재 탭이 보이도록 스크롤
  - 요약 지표 카드를 오늘 할 일 탭에만 표시
  - 캘린더 툴바를 이전 주·오늘·다음 주 순으로 바꾸고 컨트롤 높이를 맞춤
  ```

- 해시: `8515a14`
- 후속 커밋: `fd65a62`, `6341383`, `678c88c`, `da8e06c`, `83229f4`, `023a57d`, `0f4efc4`

## [workflow-test-timeout] 워크플로 테스트의 CI 시간 초과 완화

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·커밋 요청 대기 게이트는 이번 에픽에서 건너뛴다.

### 프롬프트 1 — 최초 요청

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 진행 지시

```text
응 쭉쭉 진행해. 완료까지.
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/31 (에픽 #15)
- `src/App.workflow.test.tsx`의 `returns resumed evaluation to Today through hold=%s ...`(it.each 2건)가 CI에서 기본 제한 5초를 넘겨 두 번 실패했다. 같은 CI 실행에서 한 건은 통과했다.
- 먼저 로컬에서 시간이 어디에 쓰이는지 잰다. 고칠 만한 낭비가 있으면 없애고, 없으면 이 저장소가 쓰는 방식대로 이 it.each에만 명시적 제한 `15_000`을 준다. 전역 `testTimeout`은 바꾸지 않는다.
- 단언은 지우거나 약하게 만들지 않는다. 테스트 대상 코드와 다른 파일은 바꾸지 않는다.
- 같은 파일에서 CI 4초 초과 이력이 있는 다른 테스트는 보고만 한다.

### AI 출력 요지

- 이 테스트는 `delayMs: 0, failureRate: 0`으로 mock API를 돌리고 고정 대기(`setTimeout` 등)가 없다. 시간은 화면 렌더링과 `waitFor` 여러 번에 쓰인다. 없앨 만한 대기가 없어서 테스트 본문은 그대로 두었다.
- 이 it.each 호출의 마지막 인자로 `15_000`을 주었다(`src/App.workflow.test.tsx`, 1줄 추가). 전역 설정과 다른 테스트는 바꾸지 않았다.

### 리뷰 / 검증

- 아래 명령은 모두 내가 실행했고 Node v24.18.0이다. 작업 시작 때 `package-lock.json`이 바뀌어 있어 `git checkout package-lock.json`과 `npm ci`(종료 코드 0)를 실행했다. 잠금 파일은 커밋하지 않는다.
- 변경 전 `npx vitest run src/App.workflow.test.tsx --reporter=verbose` 3회, 모두 종료 코드 0, 50개 통과. 대상 테스트 소요 시간 `hold=false` / `hold=true`: 1회 1769 / 1905ms, 2회 1812 / 2613ms, 3회 1706 / 2424ms. 같은 파일에서 두 건 다음으로 긴 테스트는 약 1.4초였다.
- 변경 뒤 같은 명령 3회, 모두 종료 코드 0, 50개 통과. `hold=false` / `hold=true`: 1회 1899 / 2004ms, 2회 1670 / 2343ms, 3회 1783 / 2058ms. 이 측정은 로컬 소요 시간이며 CI 러너의 시간은 아니다.
- `git diff`에서 삭제된 줄 0개, `expect` 삭제 0건.
- `npm run lint`: 종료 코드 0. `npm run test`: 종료 코드 0, 20파일 369개 통과, 47.57초. `npm run build`: 종료 코드 0, 청크 500kB 초과 경고만 있었다. `npx prettier --check src/App.workflow.test.tsx`: 통과.
- 로컬 소요 시간(약 2초)은 이슈에 적힌 CI 기록(PR #29 첫 실행 5808ms가 최대, dev push 실행은 최대 5030ms)보다 짧다. CI에서 느린 원인은 확인하지 못했다(추정: 러너 CPU 속도 차이). 제한을 15초로 올린 것이 CI의 시간 초과를 없앴는지는 미검증이다. CI 한 번의 통과는 증거가 되지 않는다.
- 같은 파일에서 CI 4초 초과 이력이 있는 다른 테스트: 이슈에 적힌 CI 로그 외에는 확인하지 않았다. 미검증.
- 사용자 수동 검증: 미검증 (사용자가 완료까지 진행을 지시)
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.
- 브라우저 점검은 하지 않았다(테스트 전용 변경).
- 독립 리뷰 1회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 63bcf70, Node v24.18.0):
  - `npx vitest run src/App.workflow.test.tsx --reporter=verbose` 3회, 모두 종료 코드 0, 50개 통과. `hold=false`/`hold=true`: 2602/2461ms, 2031/2154ms, 2467/2558ms.
  - `npm run lint` 종료 코드 0. `npm run build` 종료 코드 0.
  - `npm run test` 첫 실행은 종료 코드 1, 369개 중 363개 통과. 다른 테스트 여섯 개(`App.test.tsx` 250, 715, 787행, `App.workflow.test.tsx` 79, 97, 152행)가 5000ms 제한에 걸렸다. 이때 리뷰 머신의 1분 부하 평균이 201이었다. 대상 두 건은 통과했다. 같은 head에서 두 번째 `npm run test`는 종료 코드 0, 20파일 369개 통과(52.83초).
  - 첫 전체 실행이 실패한 뒤 파일별로 다시 돌린 별도 검사(옵션 없음): `npx vitest run src/App.workflow.test.tsx` 종료 코드 0, 50개 통과, 39.28초. `npx vitest run src/App.test.tsx` 종료 코드 0, 51개 통과, 52.33초.
  - 그 여섯 개가 같은 부하에서 dev에서도 시간 초과가 되는지는 확인하지 않았다. 미검증.
  - 지적 2건(이 커밋에서 고쳤다): (1) 위 CI 기록 문장이 PR #29 첫 실행의 5808ms를 빼고 5030ms를 최대로 적었다. (2) PR 본문이 결정 이유를 "PR 본문에만 기록"이라 썼지만 같은 이유가 `PROMPTS.md`와 커밋 메시지에도 있다. (2)는 PR 본문 문구만 바꿨다(커밋 변경 아님).
  - 이 후속 커밋은 `PROMPTS.md`만 바꾼다. 63bcf70 이후 코드 변경이 없어 전체 테스트는 다시 돌리지 않았다.
- 독립 리뷰 2회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 2648f74, Node v24.18.0): 63bcf70 이후 코드 변경이 없어 `npm run lint`, `npm run test`, `npm run build`, 집중 Vitest 3회는 의도적으로 다시 돌리지 않았다.
  - `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 종료 코드 0, 5개 통과. `git diff --check origin/dev...HEAD` 종료 코드 0, 출력 없음. `git diff --stat 63bcf70..HEAD` 종료 코드 0, `PROMPTS.md` 1개 파일, 8줄 추가·1줄 삭제.
  - 지적 1건(이 커밋에서 고쳤다): 1회차 집중 검증 3회의 명령에서 `--reporter=verbose`가 빠져 있었다. 위 1회차 항목에 명령을 그대로 적고, 옵션 없이 파일별로 다시 돌린 검사는 별도 줄로 나눴다.

### 연결 커밋

- 예정 메시지:

  ```text
  test(workflow-test-timeout): 재개 평가 워크플로 테스트에 명시적 제한 시간 부여

  - CI에서 기본 5초를 넘겨 실패한 it.each 2건에 15_000ms 제한을 지정
  - 고정 대기 없이 렌더링과 waitFor에 시간이 쓰여 줄일 낭비는 없었음
  - 전역 testTimeout과 단언은 그대로 둠
  ```

- 해시: `63bcf70`
- 후속 커밋: `2648f74`, `28fbf31`

## [post-merge-polish] 병합 후 점검 문제 정리: 모바일 표 버튼, 알림 문구, 포지션 배지, 리포트 종료 사유

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·커밋 요청 대기 게이트는 이번 에픽에서 건너뛴다.

### 프롬프트 1 — 최초 요청

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 진행 지시

```text
응 쭉쭉 진행해. 완료까지.
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/33 (에픽 #15)
- 375px 지원자 표에서 이름 열 밑에 가려지는 행 조작(`다음 할 일`, `단계 이동`, `⋯`)이 보이고 눌리게 한다. 640px 이상 한 줄 배치는 그대로 둔다.
- 단계 이동 실패 알림에서 내부 ID를 빼고, 성공 알림의 조사를 단계 이름 받침에 맞춰 고른다.
- 포지션 조회가 성공하기 전에는 포지션 탭 배지를 그리지 않는다.
- 리포트 `종료 사유`를 사유별 건수로 묶어 `사유 · N건`으로 보이고, 리포트 카드 사이에 간격을 둔다.

### AI 출력 요지

- `viewLabels.ts`에 `stageWithDirection`(받침 없음·ㄹ 받침이면 `로`, 아니면 `으로`)을 추가해 `App.tsx`의 성공 알림에 쓰고, 실패 알림 문구에서 ID를 뺐다. `id` 옵션은 그대로다.
- `App.tsx`의 포지션 탭 `count`를 포지션 조회가 진행 중이거나 실패했을 때 `undefined`로 해 배지를 그리지 않게 했다.
- `recruitmentInsights.ts`에 순수 함수 `countReasons`(건수 내림차순, 같으면 가나다순)를 추가하고 `RecruitmentInsights.tsx`가 `사유 · N건`으로 그린다. `reasons` 배열과 집계 대상은 그대로다.
- 리포트의 세 카드를 새 클래스 `reportCards`(`display: grid; gap: 14px`, `.todayGrid`와 같은 값)로 감쌌다.
- `ApplicantsView.tsx`: 640px 미만에서 `다음 할 일` 버튼은 줄바꿈을 허용하고 최대 폭을 `max-w-23`(5.75rem, 92px)으로 제한한다(`max-sm:` 한정). 640px 미만에서 행 조작 셀을 세로로 쌓고 오른쪽 정렬했다(`max-sm:flex-col max-sm:items-end`). `StageActionButtons`에 선택 속성 `className`을 더해 표에서만 안쪽 묶음도 세로로 쌓는다. 공용 `table.tsx`와 상세 패널은 바꾸지 않았다.
- 새 테스트: `viewLabels.test.ts`(다섯 단계 조사), `recruitmentInsights.test.ts`(`countReasons`), `RecruitmentInsights.test.tsx`(화면에 사유가 한 번씩, 건수와 함께), `App.test.tsx`(실패 알림에 ID 없음, 포지션 배지 지연·실패·재시도).

### 리뷰 / 검증

- 아래 명령은 모두 커밋 전 작업 트리(HEAD 73c8ff9 위의 이 변경)에서 내가 실행했고 Node v24.18.0이다.
- 처음 `npm run test`는 native binding(`@rolldown/binding-wasm32-wasi`)이 없어 실행 전에 종료 코드 1로 끝났다. `npm ci`(종료 코드 0) 뒤 다시 실행했다. `package-lock.json`은 한 번 바뀐 것을 `git checkout package-lock.json`으로 되돌렸고 커밋하지 않는다.
- 기존 테스트 `expect` 4개를 바꿨다(`App.test.tsx`). (1) 실패 알림 `toHaveTextContent('이전 상태로 복원')`을 `김민지님의 단계 저장에 실패해 이전 상태로 복원했습니다.` 전체 문구와 `applicant-`가 없음의 두 단언으로 강화, (2)(3)(4) 실패 알림이 `last.id`·`first.id`·`first!.id`를 포함하는지 보던 세 단언을 각각 `not.toHaveTextContent(last.id)`, `toHaveTextContent(first.name)`, `toHaveTextContent(first!.name)`으로 바꿨다. 약하게 만든 단언은 없다.
- `npm run lint`: 종료 코드 0.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다.
- `npm run test`(변경 뒤 첫 실행, 새 테스트 포함 373개): 종료 코드 1, 372개 통과·1개 실패. 실패는 `sorts before pagination...` 한 건이며 `Test timed out in 5000ms`뿐이다. `npm run test` 한 번 더 실행은 하지 않았다.
- `npx vitest run --maxWorkers=2`: 종료 코드 1, 14개 실패, 전부 `Test timed out`(5000ms 또는 10000ms). 같은 시각 `uptime`의 load average는 175.90이었다. 타임아웃의 원인이 기계 부하라는 것은 추정이며 확인하지 않았다.
- `npx vitest run --maxWorkers=1 --testTimeout=60000 src/features src/App.test.tsx`: 종료 코드 0, 16파일 230개 통과. `npx vitest run --maxWorkers=1 --testTimeout=60000 src/App.workflow.test.tsx`: 종료 코드 0, 50개 통과.
- 마지막 코드 변경(`ApplicantsView.tsx`) 뒤 `npm run lint` 종료 코드 0, `npx vitest run --maxWorkers=1 --testTimeout=60000` 종료 코드 0(22파일 373개 통과), `npm run build` 종료 코드 0. 이 마지막 전체 실행은 시간 제한을 60초로 늘린 것이라 기본 설정(5초)의 `npm run test` 통과는 아니다. 기본 설정 `npm run test`가 부하 없는 환경에서 통과하는지는 미검증.
- 브라우저(agent-browser, 개발 서버 5199, 지원자 표를 가로 끝까지 스크롤한 상태, 진행 중 행 `평가 작성`·`면접 진행`·`⋯`과 종료 행 `종료`를 `getBoundingClientRect`로 측정, 고정 열 오른쪽 끝 205px):
  - 수정 전 375px: `평가 작성`·`면접 진행` left 176, right 250(모두 205 왼쪽에 걸쳐 가려짐), `⋯` left 258(보임). 320px에서는 세 버튼 모두 가려졌다(left 121·121·203). 행 높이 113px.
  - 수정 뒤 375px: 세 버튼 left·right가 280–354, 280–354, 316–354(모두 205 오른쪽, 화면 375 안). `종료` 330–354. 행 높이 165px.
  - 수정 뒤 320px: 세 버튼 225–299, 225–299, 261–299, `종료` 275–299. 모두 205 오른쪽, 화면 320 안.
  - 640px: 세 버튼 369–443, 451–525, 533–571로 한 줄, 행 높이 67px. 1280px: 903–977, 985–1059, 1067–1105로 한 줄, 행 높이 67px(수정 전과 같은 값).
  - 리포트 탭에서 세 카드 사이 간격 14px(375px, 1280px). `종료 사유`는 `면접 평가 미흡 · 2건`, `직무 적합도 부족 · 2건`, `처우 조건 불일치 · 2건`으로 같은 사유가 한 번씩 나왔다. 수정 전 간격은 브라우저에서 재지 않았다(이슈의 기술을 따름, 미검증).
  - 포지션 탭 배지 `6개`가 조회 성공 뒤 나오는 것을 확인했다.
- 브라우저에서 확인하지 못한 것(미검증): 포지션 조회 실패 상태의 배지(테스트로만 확인: 응답을 지연 promise로 붙잡고 503으로 풀어 배지가 `포지션`만 남는지, 재시도 성공 뒤 `6개`가 나오는지), 실제 단계 이동 알림 화면(테스트로만 확인), 세로로 쌓인 `⋯` 메뉴를 열어 보는 조작, 실제 기기.
- 새 `reportCards`·`StageActionButtons`의 `className`: `grep -rn "reportCards" src`는 `RecruitmentInsights.tsx`와 `App.module.css`만, `StageActionButtons`는 `ApplicantsView.tsx`(표)와 `ApplicantDetail.tsx`(상세, `className` 미전달이라 기본값 빈 문자열)에서만 쓰인다. `.queueSection` 규칙은 바꾸지 않았다.
- `grep -rn "으로 " src`에서 단계 이동 알림 외에 같은 형태의 문장은 없었다(`ApplicantOperations.tsx`·`operations.ts`의 일치는 다른 문장).
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과. `git diff --check`: 종료 코드 0. 프롬프트 1 원문 첫 줄 끝의 공백 한 칸은 `git diff --check`가 막아 지웠다(다른 글자는 그대로).
- 독립 리뷰 1회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 5fac9a1, Node v24.18.0):
  - `npm run test` 종료 코드 0(22파일 373개, 53.58초, 1분 load average 6.35), `npm run lint`·`npm run build` 종료 코드 0.
  - 실제 브라우저: 375px·639px에서 쌓인 조작과 `종료`가 고정 열 밖에 있고 눌러지며(행 높이 165px), 640px·1280px에서는 세 조작이 한 줄(67px). 쌓인 배치에서 `더 보기 → 상세 보기`와 단계 이동이 동작했다. 성공 알림 `김민지님을 면접으로 이동했습니다.`, 실패 알림 `김민지님의 단계 저장에 실패해 이전 상태로 복원했습니다.`. 포지션 조회가 실제로 실패하면 탭이 `포지션`, 다시 시도 뒤 `포지션 6개`. 리포트는 사유가 한 번씩 `· 2건`, 카드 간격 14px(375px, 1280px). 보드 카드는 영향 없음.
  - 리뷰어가 잰 `getBoundingClientRect`: 320px 고정 열 끝 205 — `평가 작성` 225–299, `면접 진행` 225–299, `더 보기` 261–299, `종료` 275–299 / 375px 280–354, 280–354, 316–354, 330–354 / 639px 고정 열 끝 211 — 538–612, 538–612, 574–612, 588–612 / 640px 고정 열 끝 278 — 369–443, 451–525, 533–571 / 1280px 고정 열 끝 384 — 903–977, 985–1059, 1067–1105.
  - 리뷰어가 확인하지 않은 것: 실제 기기.
  - 지적 4건(모두 이 커밋에서 고쳤다): (1) 320px에서 `면접 일정 확인`·`면접 일정 등록`·`전형 진행 검토` 버튼이 196.98–299px로 고정 열 아래에 약 8px 걸렸다. (2) `App.module.css`에 14px 간격 선언이 중복됐다. (3) 앞선 scope의 프롬프트 원문 끝 공백 한 칸이 지워져 있었다. (4) 위 기존 단언 개수가 3개로 잘못 적혀 있었다(실제 4개).
- 1회차 수정(내가 실행): (1) `다음 할 일` 버튼에 `max-sm:h-auto ...`로 640px 미만 전체에서 줄바꿈하도록 했다(2회차 리뷰에서 지적되어 아래 2회차 수정으로 좁혔다). 개발 서버 320px, 가로 끝까지 스크롤, 고정 열 끝 205px에서 화면에 나온 라벨 5종(30명 시드, 페이지당 100명으로 전체 표시)의 left–right/높이: `평가 작성` 224.9–299/36px, `오퍼 준비` 224.9–299/36px, `면접 일정 확인` 207–299/42px, `면접 일정 등록` 207–299/42px, `전형 진행 검토` 207–299/42px. 처음에 쓴 `max-sm:py-1`·`max-w-[5.75rem]`은 lint(`shadcn/no-restyle`, `shadcn/no-arbitrary-values`)가 막아 빼고 스케일 값 `max-w-23`으로 바꾼 뒤 다시 쟀다. 모두 왼쪽 끝이 205 이상이다. 화면에 나오지 않아 측정하지 못한 라벨(`applicantWork.ts`가 돌려줄 수 있는 `재연락 기록`, `후속 업무 처리`, `보관 기록 확인`, `지원 상태 확인`, `오퍼 응답 확인`, `입사 확인`, `지원 기록 확인`): 미검증. 이 라벨들은 모두 7자 이하이고 버튼 최대 폭이 92px로 제한돼 있어 같은 규칙을 받는다는 것은 추정이다. 640px(고정 열 끝 278): 세 조작 369–443, 451–525, 533–571, 행 높이 67px(`면접 일정 확인` 등 긴 라벨도 369–471, 36px 한 줄), 1280px: 903–977, 985–1059, 1067–1105, 67px로 변화 없음. (2) `.reportCards`를 기존 `.todayGrid` 규칙의 선택자에 합쳐 `gap: 14px`가 한 번만 선언된다(`.todayGrid`의 열 정의는 별도 규칙). (3) `git diff origin/dev -- PROMPTS.md` 삭제 줄 0개(dev 파일에 이 섹션만 덧붙임). (4) 위 단언 개수와 목록 정정.
- 1회차 수정 뒤 검증(내가 실행, origin/dev d8cf222 병합 후 작업 트리, 1분 load average 4.81·5.11): `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(22파일 373개, 42.32초), `npm run build` 종료 코드 0, prompt-record 계약 테스트 5개 통과. `git diff --check`는 dev 파일에 이미 있는 앞선 scope 원문의 끝 공백(PROMPTS.md 4741행)만 지적하며, 이 줄은 dev 그대로 두었다.
- 독립 리뷰 2회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head c78cdc1, Node v24.18.0):
  - `npm run test` 종료 코드 0(22파일 373개, 47.15초, 1분 load average 3.98), `npm run lint`·`npm run build` 종료 코드 0, prompt-record 계약 테스트 5개 통과, `git diff --check`와 `git diff --check origin/dev...HEAD` 둘 다 종료 코드 0(출력 없음).
  - 브라우저: 1회차 항목 재측정(320px에서 고정 열 밑에 걸린 버튼 없음, 글자 모두 보이고 클릭 적중, 14px 간격 한 번 선언), 375px에서 `더 보기 → 상세 보기`가 열림, 페이지 오류 없음.
  - 지적 2건: (1) `max-sm` 범위(639px까지) 전체에 92px 상한이 걸려 375px·639px에서도 긴 라벨이 두 줄로 줄바꿈(행 6px 증가)하고, 320px에서는 라벨이 단어 중간(`확/인`, `등/록`, `검/토`)에서 끊겼다. 이 커밋에서 고쳤다. (2) PR 본문이 현재 head에서 `git diff --check`가 공백 위치를 출력한다고 적었으나 깨끗한 트리의 c78cdc1에서는 종료 코드 0·출력 없음. PR 본문만 고쳤다(커밋 변경 없음).
- 2회차 수정(내가 실행): 상한과 줄바꿈 허용을 `max-[328px]:`(가장 긴 라벨이 고정 열 205px 옆에 들어가지 않는 폭, 3회차에서 `329px`로 옮김)에서만 적용하고 `break-keep`을 더했다. `max-[...]`는 lint가 받아들였다. 개발 서버, 가로 끝까지 스크롤, `면접 일정 확인`의 줄 수/rect/버튼 높이/행 높이: 320px 2줄 207–299, 44px, 행 165px(줄 폭 52·24 = `면접 일정`/`확인`, `면접 일정 등록`·`전형 진행 검토`도 52·24로 단어 사이) / 327px 2줄 214–306, 44px, 165px / 328px 1줄 205–307(고정 열 끝 205), 44px, 165px / 329px 1줄 206–308 / 340px 1줄 217–319 / 360px 1줄 237–339, 44px, 165px / 375px 1줄 252–354, 44px, 165px / 639px(고정 열 끝 211) 1줄 510–612, 44px, 165px / 640px(고정 열 끝 278.3) 1줄 369–471, 36px, 행 67px / 1280px(고정 열 끝 384.3) 1줄 902.8–1004.8, 36px, 67px. 모든 폭에서 왼쪽 끝이 고정 열 끝 이상이다. 360~1280px 값은 경계가 `327px`이던 중간 단계에서 잰 것이고(클래스는 경계 숫자만 다르다), 경계를 `328px`로 바꾼 뒤에는 320·327·328·329·340px만 다시 쟀다. `평가 작성`·`오퍼 준비`는 1줄이고 왼쪽 끝이 고정 열 끝 이상이었다. 화면에 나오지 않은 라벨은 앞서와 같이 미검증.
- 2회차 수정 뒤 검증(내가 실행, 1분 load average 4.08·6.20): `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(22파일 373개, 42.33초), `npm run build` 종료 코드 0, prompt-record 계약 테스트 5개 통과.
- `git diff --check`: 앞서 병합 중(`git merge origin/dev` 충돌 해결 뒤, 커밋 전 작업 트리)에 dev 파일의 PROMPTS.md 4741행 끝 공백이 출력됐다. 깨끗한 트리의 c78cdc1에서는 종료 코드 0이며(리뷰어 확인), 이 커밋 뒤 결과는 아래 PR 본문에 적는다.
- 독립 리뷰 3회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head fdf05c8, Node v24.18.0):
  - 375px·639px에서 긴 라벨이 한 줄로 돌아왔고, 320px에서 세 라벨이 단어 사이에서 줄바꿈했으며, 앱 코드 diff는 className 한 줄이다. `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(22파일 373개, 45.45초, 1분 load average 5.16), `npm run build` 종료 코드 0, prompt-record 계약 테스트 5개 통과, `git diff --check`와 `git diff --check origin/dev...HEAD` 둘 다 종료 코드 0.
  - 지적 2건: (1) Tailwind의 `max-[328px]`는 `width < 328px`라 정확히 328px에서는 상한이 꺼져 긴 버튼 세 개가 고정 열보다 0.015625 CSS px 안쪽에 걸린다(1배율에서 가려진 정수 픽셀은 없고 버튼 중앙은 눌린다). 이 커밋에서 경계를 옮겨 고쳤다. (2) PR 본문에 Verification 섹션이 둘이고 두 번째가 공백 검사 문구를 트리 상태 없이 반복해 첫 번째와 모순됐다. PR 본문만 고쳤다(커밋 변경 없음).
- 3회차 수정(내가 실행): 경계를 `max-[329px]:`로 옮겼다. 개발 서버, 가로 끝까지 스크롤, 고정 열 끝 205px. 긴 라벨 세 개(`면접 일정 확인`·`면접 일정 등록`·`전형 진행 검토`)의 줄 수/왼쪽·오른쪽/고정 열과의 간격(left − sticky): 327px 2줄 214–306 간격 9, 328px 2줄 215–307 간격 10, 329px 1줄 205.984–308 간격 0.984, 330px 1줄 206.984–309 간격 1.984, 340px 1줄 216.984–319 간격 11.984. `평가 작성`·`오퍼 준비`는 1줄이고 간격 26.9(327px)에서 39.9(340px). 328px 이하에서는 상한이 켜지고 첫 상한 없는 폭 329px의 간격이 0.984px로 0 이상이다. 320px와 375px 이상 폭은 이 변경으로 달라지는 경계가 없어 다시 재지 않았다(미검증, 추정: 앞선 측정과 같음).
- 3회차 수정 뒤 검증(내가 실행, 1분 load average 4.51·6.61): `npm run lint` 종료 코드 0, `npm run test` 종료 코드 0(22파일 373개, 44.68초), `npm run build` 종료 코드 0, prompt-record 계약 테스트 5개 통과, 커밋 뒤 `git diff --check`와 `git diff --check origin/dev...HEAD`의 결과는 PR 본문에 적는다.
- 사용자 수동 검증: 미검증 (사용자가 완료까지 진행을 지시)
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(post-merge-polish): 모바일 표 버튼 가림, 알림 문구, 포지션 배지, 종료 사유 집계 정리

  - 640px 미만에서 행 조작을 세로로 쌓아 고정 열에 가려지지 않게 함
  - 단계 이동 실패 알림에서 ID를 빼고 성공 알림 조사를 받침에 맞춤
  - 포지션 조회가 성공하기 전에는 탭 배지를 숨김
  - 종료 사유를 건수로 묶어 보여 주고 리포트 카드 사이 간격을 둠
  ```

- 해시: `5fac9a1`
- 후속 커밋: `51bd511`, `c78cdc1`, `fdf05c8`, `cc456a0`

## [submission-review] 제출 문서 정리: README 재작성, 핵심 결정 5개 정리, 해시 동기화

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #15에 적힌 사용자 원문을 그대로 옮긴다.
- 사용자가 완료까지 진행하라고 지시해 AGENTS.md의 사용자 검증 대기·명시적 커밋 요청 게이트는 이 에픽에서 건너뛴다.
- 프롬프트 1 원문 첫 줄 끝의 공백 한 칸은 `git diff --check`를 통과시키려고 뺐다. 다른 글자는 그대로다.
- 같은 이름의 `[submission-review]` 섹션이 위쪽(제출 전 프롬프트 기록 정합성 검토)에 이미 있다. 이 섹션은 에픽 #15의 마지막 scope로 새로 추가한 것이다.

### 프롬프트 1 — 사용자 원문

```text
UIXU, 실험 설명, 억지 한글화나 slop이 많은 문장들 등 개선점이 많아 보인다.
머지되지 않은 PR들도 다 머지해서 정리하고, 주니어 프론트엔드 엔지니어의 채용 ATS 내부 서비스 구현 실험을 목표로 프로젝트의 전반적인 개선이 필요해 보임. md 파일들 뒤져서 과제 목표 한번 더 확인하고.
꼼꼼히 분석해서 개선점 제안 먼저.
```

### 프롬프트 2 — 사용자 원문 (분석과 개선 제안, 진행 순서를 보고받은 뒤)

```text
응 쭉쭉 진행해. 완료까지.
```

### 프롬프트 3 — 작업 지시

작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/30

- `README.md`를 한국어로 다시 쓴다. 탭 여섯 개, 보드·표 보기, 과제 요구 대응표, 1,000건 모드, 알려진 한계를 넣는다.
- `DECISIONS.md` 원문을 `docs/decision-log.md`로 옮기고, 새 `DECISIONS.md`는 핵심 결정 5개와 `기각한 것`, `끝내지 못한 것`만 남긴다.
- `PROMPTS.md`의 `최종 동기화 대기` 해시를 실제 커밋과 맞추고, 사용자 수동 검증 문구 3곳을 고친다.
- `docs/PRD.md`, `docs/TECH_SPEC.md` 첫머리에 `과제 원문과의 차이` 절을 더한다. 코드와 설정은 바꾸지 않는다.

### AI 출력 요지

- `README.md`를 열 개 절로 다시 썼다. 각 사실은 쓰기 전에 코드에서 확인했다(시드 크기 `mockConfig.ts:4`, 지연·실패율 `mockConfig.ts:1-3`, 탭 목록 `App.tsx:320-335`, scripts `package.json`, Node 버전 `.nvmrc`, 배포 base `vite.config.ts`).
- `docs/decision-log.md`를 새로 만들어 기존 `DECISIONS.md`를 그대로 옮기고 첫머리에 안내 두 줄을 덧붙였다. 깨진 상대 링크의 대체 링크는 `DECISIONS.md` 첫머리에 두었다(2차 리뷰 뒤 `docs/decision-log.md` 첫머리에서 옮김). 새 `DECISIONS.md`는 결정 5개, 기각한 것(Undo), 끝내지 못한 것(1,000건 성능)으로 줄였다.
- `PROMPTS.md`의 해시 대기 항목 38건 중 36건에 해시를 쓰고(후속 커밋이 있는 섹션은 `후속 커밋:` 줄 추가) 2건은 그대로 두었다. 사용자 수동 검증 줄 3곳(`[ci-node-version]`, `[code-format]`, `[view-split]`)을 지정 문구로 바꿨다.
- `docs/PRD.md`, `docs/TECH_SPEC.md` 첫머리에 `과제 원문과의 차이` 절을 넣었다. 본문은 고치지 않았다.

### 리뷰 / 검증

- 해시 대조: 섹션마다 `예정 메시지`의 제목이 `git log origin/dev`에서 정확히 한 커밋의 제목과 같은지 확인했다. 쓴 해시 59개(이전에 동기화된 것 포함)의 `git log -1 --format=%s <해시>`가 모두 해당 섹션의 메시지 제목과 일치했다(불일치 0).
- 해시를 쓰지 못한 섹션 2건(제목이 같은 커밋이 둘이라 하나를 고를 수 없어 그대로 둠):
  - `[recruitment-workspace-ux]`: `792a56e`와 `d32c2fd`(`792a56e`가 `d32c2fd`를 부모로 가진 병합 커밋이며 제목이 같다).
  - `[recruitment-workspace-hardening]`: `f1f9fdf`와 `c752eb6`(같은 관계).
- 발견한 문제 1: `[recruitment-action-copy-retry]`는 예정 메시지가 코드 블록이 아닌 한 줄 형식이라 첫 대조에서 빠졌다. 제목이 `b0f5e86` 하나와 일치해 해시를 썼다. 섹션의 `예정 메시` 오타는 고치지 않았다.
- 발견한 문제 2: README 한계 항목으로 지시받은 "CI `verify` 5초 시간 초과"는 `PROMPTS.md`에 기록이 없었다. `gh run`으로 확인했다. 실행 50976880116(`dev` 푸시 `d5b5980`)의 `src/App.workflow.test.tsx`에서 `Test timed out in 5000ms`로 실패했고, 다음 `dev` 푸시 실행 50977490578(`73c8ff9`)은 통과했다. 같은 커밋의 재실행은 찾지 못했다. 원인은 확인하지 못했다(추정: 실행기 부하, 미확인). README에 이 내용을 쓰고 출처를 이 섹션으로 적었다.
- 발견한 문제 3: 옛 `DECISIONS.md`의 D-011(기본 240건, 고정 날짜 `2026-09-07`)과 `FR-10`(1,000건 모드 없음)은 현재 코드(기본 30건, 오늘 기준 시드, `dev:performance` 있음)와 다르다. 원문은 `docs/decision-log.md`에 그대로 두고, 새 `DECISIONS.md` 첫머리에 이후 바뀐 부분이 있다고 적었다.
- 실행한 명령(Node v24.18.0, 모두 이 worktree의 마지막 문서 수정 뒤, `PROMPTS.md`의 이 섹션을 쓰기 직전에 실행):
  - `npm run lint`: exit 0.
  - `npm run test`: exit 0, 20파일 369개 통과(56.22s). 시간 초과 없음.
  - `npm run build`: exit 0. 500kB 넘는 chunk 경고가 나온다(기존과 같다).
  - `npm run build -- --mode performance`: exit 0(README의 1,000건 모드 명령 확인).
  - `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: exit 0, 5개 통과. 이 테스트는 `PROMPTS.md`를 읽지 않고 skill·AGENTS·구현 계획 문서의 문구만 검사한다.
  - `git diff --check`: 이 섹션을 쓰기 전에는 exit 0. 섹션을 추가한 뒤에는 프롬프트 1 원문 끝 공백 때문에 exit 2(`PROMPTS.md` trailing whitespace)였고, 그 공백을 빼고 다시 실행해 exit 0이었다. 섹션 추가 뒤에 `node --test .agents/skills/prompt-record/prompt-record.test.mjs`도 다시 실행해 5개 통과(exit 0)했다.
  - `git diff --stat -- src package.json package-lock.json .github`: 변경 없음.
  - `curl -s -o /dev/null -w "%{http_code}" -I https://callu9.github.io/recruitment-pipeline-board-fe/`: 200.
- 독립 리뷰 1회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 6edbc60, Node v24.18.0):
  - `npm run lint` exit 0. `npm run test` exit 1: 369개 중 354개 통과, 3개 파일에서 15개 실패(5초 시간 초과 14개, 버튼 탐색 실패 1개), 141.40s. 리뷰 머신의 1분 부하 평균은 196이었고 원인은 확정하지 못했다. 실패한 세 파일을 각각 단독으로 다시 실행하자 모두 exit 0이었다(7/7, 50/50, 51/51). `npm run build` exit 0. `npm run build -- --mode performance` exit 0. 프롬프트 계약 테스트 5/5. 변경된 해시 36개가 모두 섹션과 일치했다.
  - 지적 12건과 처리: (1) 확인 창이 최종합격·불합격에서만 열린다는 문장과 "단계를 고르고 버튼을 누른다"는 설명이 틀렸다. 경고가 있거나 단계 정정일 때도 열리고, 보통 이동은 다음 단계 버튼이나 `불합격 처리` 메뉴다. 고쳤다. (2) 1,000건 모드도 포지션 저장 키는 기본 모드와 공유한다. 고쳤다. (3) 예전 저장 데이터는 자기 값을 유지하고 없는 필드 여섯 개만 시드로 채운다. 고쳤다. (4) 직무 필터 행에 인용한 테스트가 직무 결과를 확인하지 않았다. 직무 결과 검증을 `미검증`으로 바꾸고 코드 위치를 적었다(테스트는 추가하지 않았다). (5) "실패한 요청은 저장소를 바꾸지 않는다"에는 포지션 시드 저장이라는 예외가 있다. 보장 범위를 "실패한 단계 변경은 지원자 데이터에 저장되지 않는다"로 좁혔다. (6) 초기화 안내가 `sessionStorage`의 폼 초안을 남긴다. 범위를 적고 `sessionStorage.clear()`를 추가했다. (7) 실패 토스트는 같은 지원자의 재시도가 성공하면 교체된다. 고쳤다. (8) 상세 보기 행에 보드 카드 테스트를 더하고, 접근성 행에 구현 파일과 "키보드 입력 자체는 확인하지 않음"을 적었다. (9) `docs/TECH_SPEC.md`에 잘못 옮긴 예시를 실제 본문의 차이(9장 `filterApplicants`, 10장 컬럼 보드 기준)로 바꿨다. (10) `docs/decision-log.md`의 깨진 상대 링크는 원문을 두고 첫머리에 대체 링크 한 줄을 더했다. (11) 영어 소제목 `mock API`를 `모의 API`로, "운영 workspace"를 "채용 운영 화면"으로, "두 가지 보기로 볼 수 있다"를 "중 하나를 고른다"로 바꿨다. 1~11번은 이 후속 커밋에서 고쳤다. (12) PR 본문의 "마지막 두 줄" 표현은 PR 본문에서만 고쳤다(커밋 변경 아님).
- 독립 리뷰 2회차(리뷰어 Codex의 실행이며 내가 실행한 것이 아니다. head 0441821, Node v24.18.0): 문서만 바뀐 범위라 `npm run lint`, `npm run test`, `npm run build`와 성능 모드 빌드는 설계상 다시 실행하지 않았다(미검증).
  - 리뷰어가 실행한 명령과 결과: `node --test .agents/skills/prompt-record/prompt-record.test.mjs` exit 0, 5/5 통과. `git diff --check origin/dev...HEAD` exit 0, 출력 없음. `git diff --stat origin/dev...HEAD -- src package.json package-lock.json .github` exit 0, 출력 없음. `diff <(tail -n +6 docs/decision-log.md) <(git show origin/dev:DECISIONS.md)` exit 0, 차이 없음(안내 두 줄, 대체 링크 한 줄, 빈 줄 두 개를 제외). `git diff 6edbc60..HEAD --check` exit 0, 출력 없음.
  - 지적 6건과 처리: (1) `sessionStorage.clear()`는 같은 출처의 세션 항목을 모두 지운다. 앱의 초안 키(`recruitment-feedback-draft:`, `recruitment-operation-draft:`로 시작)만 지우는 명령으로 바꿨다. (2) 확인 창 조건은 이동이 허용될 때만 적용되고, 허용되지 않는 이동(예: 실제 입사한 지원자의 단계 정정)은 오류 알림만 띄운다. README와 `DECISIONS.md` 2번에 같은 내용을 적었다. (3) `DECISIONS.md` 3번의 "실패는 저장하기 전에 정한다"를 README와 같은 문장(포지션 시드 저장 예외 포함)으로 바꿨다. (4) `docs/decision-log.md` 첫머리의 세 번째 줄(대체 링크)을 빼 이슈가 정한 두 줄로 되돌리고, 작동하는 링크는 `DECISIONS.md` 첫머리로 옮겼다. (5) 이 섹션에 끊긴 채 중복된 줄 하나를 지웠다. (6) PR 본문의 `최종 동기화 대기` 줄 수(5)를 현재 값으로 고쳤다(PR 본문만 변경, 커밋 변경 아님). 1~5번은 이 후속 커밋에서 고쳤다.
  - 1차 항목 (10)의 "첫머리에 대체 링크 한 줄"은 2차 리뷰 뒤 `DECISIONS.md`로 옮겨졌다.
- 2차 후속 커밋의 실행 결과(이 섹션을 고치기 직전, 모두 내가 실행): `diff <(tail -n +4 docs/decision-log.md) <(git show origin/dev:DECISIONS.md)` exit 0, 차이 없음. 문서만 바꿨으므로 전체 테스트·빌드는 다시 실행하지 않았다(미검증, 마지막 실행은 위 1회차 후속 항목). 이 기록을 쓴 뒤 프롬프트 계약 테스트와 `git diff --check`를 실행한다(결과는 PR 본문에 적는다).
- 1회차 후속 커밋의 실행 결과(Node v24.18.0, 이 섹션을 고치기 직전, 모두 내가 실행): `npm run lint` exit 0. `npm run test` exit 0, 20파일 369개 통과(64.14s), 시간 초과 없음. `npm run build` exit 0. `npm run build -- --mode performance` exit 0. `git diff --check` exit 0. `git diff --stat origin/dev -- src package.json package-lock.json .github` 변경 없음. 이 기록을 쓴 뒤 프롬프트 계약 테스트와 `git diff --check`를 다시 실행한다(결과는 PR 본문에 적는다).
- `origin/dev` 병합과 해시 동기화(3차, 모두 내가 실행): `git fetch origin && git merge origin/dev`로 병합 커밋 `7e8bdb4`를 만들었다(rebase 없음). `PROMPTS.md`는 충돌 없이 합쳐졌지만 이 섹션이 dev의 새 섹션 두 개(`[workflow-test-timeout]`, `[post-merge-polish]`) 앞에 들어가 있어, 이 섹션을 맨 뒤로 옮겼다(이 섹션이 마지막 scope다).
  - 해시를 쓴 줄: `[workflow-test-timeout]` `63bcf70`(`test(workflow-test-timeout): 재개 평가 워크플로 테스트에 명시적 제한 시간 부여`, 후속 `2648f74`, `28fbf31`), `[post-merge-polish]` `5fac9a1`(`fix(post-merge-polish): 모바일 표 버튼 가림, 알림 문구, 포지션 배지, 종료 사유 집계 정리`, 후속 `51bd511`, `c78cdc1`, `fdf05c8`, `cc456a0`). 두 섹션 모두 예정 메시지 하나이고, 그 제목과 정확히 같은 커밋이 `git log`에 하나씩만 있었다.
  - 다시 확인한 것: `git diff origin/dev -U0 -- PROMPTS.md`의 지워진 줄은 해시 줄 37개와 수동 검증 줄 3개뿐이다. 해시를 바꾼 곳은 38곳이라 한 줄은 diff가 이 섹션의 새 줄과 맞춰 보여 주지 않는다. 그 밖에 dev 문장을 바꾼 곳은 없다.
  - 병합된 코드와 이 PR의 문장을 다시 대조했다(알림 문구, 조사 선택, 포지션 탭 건수, 종료 사유 표기, 640px 미만 행 조작, 테스트 22파일 373개). `grep -nE "토스트|으로 이동|이동했습니다|실패해|배지|종료 사유|640|세로|[0-9]+ ?(개|파일)|369|373" README.md DECISIONS.md`와 PRD·TECH_SPEC 첫머리 절을 읽은 결과, 고친 곳은 `DECISIONS.md`의 줄 범위 `App.tsx:138-146` → `138-147` 하나다. 이 문서들에는 테스트 개수와 알림 문구가 없고, 토스트 ID를 지원자마다 따로 준다는 서술은 코드(`App.tsx:140`, `:144`)에서 그대로 맞다.
- 병합 뒤 실행(Node v24.18.0, `uptime` 1분 부하 2.71): `npm run lint` exit 0. `npm run test` exit 0, 22파일 373개 통과(44.37s). `npm run build` exit 0. `git diff --stat origin/dev...HEAD -- src package.json package-lock.json .github` 변경 없음. 계약 테스트와 `git diff --check origin/dev...HEAD`는 이 기록을 쓴 뒤 실행한다(결과는 PR 본문에 적는다).
- 확인하지 않은 것(`미검증`): 브라우저에서 README의 실행·초기화·강제 실패 절차를 따라 해 보는 것, 1,000건 모드의 실제 화면과 성능, 스크린리더, 실기기 모바일.
- 사용자 수동 검증: 미검증 (사용자가 완료까지 진행을 지시)
- 사용자 수동 검증: 미검증. 사용자가 이 범위의 미검증을 명시적으로 수락한 것은 아니다. "완료까지 진행" 지시에 따라 조율 세션이 사용자 검증 대기 단계를 건너뛰었고, 수락 여부는 사용자 확인을 기다린다.

### 연결 커밋

- 예정 메시지:

  ```text
  docs(submission-review): README 재작성, 핵심 결정 5개 정리, PROMPTS 해시 동기화

  - README를 한국어로 다시 쓰고 과제 요구 대응표와 1,000건 모드, 알려진 한계를 추가
  - 결정 기록 원문을 docs/decision-log.md로 옮기고 DECISIONS.md를 핵심 결정 5개로 정리
  - PROMPTS.md의 대기 해시 36건을 실제 커밋에 연결하고 수동 검증 문구 3곳을 수정
  - PRD와 TECH_SPEC 첫머리에 과제 원문과의 차이를 추가
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  docs(submission-review): 1차 리뷰 지적 반영, 확인 창·저장 범위·초기화 설명 정정

  - 확인 창이 열리는 경우와 단계 이동 방식, 실패 토스트 교체를 코드에 맞게 수정
  - 1,000건 모드의 포지션 키 공유, 초기화 범위, 예전 저장 데이터 설명을 정정
  - 직무 필터 검증을 미검증으로 바로잡고 접근성 행에 구현 위치와 한계를 추가
  - 깨진 링크 대체, TECH_SPEC 차이 설명, 영어 소제목과 용어 정리
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속 2):

  ```text
  docs(submission-review): 2차 리뷰 지적 반영, 초안 삭제 범위·확인 창 조건·헤더 정리

  - sessionStorage 초기화 명령을 앱 초안 키로 한정
  - 확인 창은 이동이 허용될 때만 적용된다는 조건과 모의 API 저장 범위를 두 문서에서 일치
  - decision-log 첫머리를 두 줄로 되돌리고 대체 링크를 DECISIONS.md로 이동
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속 3):

  ```text
  docs(submission-review): dev 병합 뒤 해시 동기화와 문서 대조

  - 병합 커밋과 별도로 이 섹션을 마지막으로 옮기고 새 섹션 두 개의 해시를 연결
  - 병합된 코드 기준으로 README와 DECISIONS의 줄 범위를 확인
  ```

- 해시: 최종 동기화 대기

## [mock-recovery] 서비스 워커가 멈췄다 다시 뜬 뒤에도 조회가 복구되도록 함

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36에 적힌 사용자 원문을 그대로 옮겼다.
- 불만 표현 1건은 사용자 확인 전까지 옮기지 않음.

### 프롬프트 1 — 사용자 원문

```text
목록이 길고, 화면 카드가 열리는 억지 UI/UX. 색상. 전부.
```

### 프롬프트 2 — 사용자 원문 (조율 세션이 "이 시안 방향으로 보드·상세 화면부터 실제 앱에 구현할까요?"라고 물은 뒤)

```text
ㅇㅇ
```

### 프롬프트 3 — 작업 지시

작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/38

- 배포 화면을 탭에 오래 열어 두면 `api/applicants`가 계속 404로 실패하고 `다시 시도`로도 복구되지 않는다.
- 서비스 워커를 멈추는 재현으로 원인을 먼저 확인하고, 확인되면 `src/main.tsx`, `src/mocks/browser.ts`, `api/*` 조회 함수 안에서 가장 작게 고친다.
- `public/mockServiceWorker.js`, 화면·문구·CSS, 지연·실패율, 저장·롤백 로직, 의존성, `DECISIONS.md`는 건드리지 않는다.
- 변경 요청이 중복 실행되지 않아야 하며, 재현하지 못한 부분은 `미검증`으로 적는다.

### AI 출력 요지

- `api/fetchQuery.ts`를 추가했다. GET 조회가 404를 받으면 서비스 워커에 `MOCK_ACTIVATE`를 다시 보내고(`MOCKING_ENABLED` 응답 또는 1초 대기) 같은 요청을 한 번만 다시 보낸다.
- `useApplicantsQuery.ts`와 `usePositionsQuery.ts`의 조회 함수가 이 함수를 쓰게 바꿨다. 이동·피드백·운영 같은 변경 요청 코드는 바꾸지 않았다.
- `fetchQuery.test.ts`에 "404면 재활성화 뒤 한 번만 재요청", "404가 아니면 재요청 없음" 두 경우를 추가했다.

### 리뷰 / 검증

- 원인 확인(관찰): 로컬 `npm run build` 후 `vite preview`로 띄우고 Chrome(원격 디버깅)에서 CDP `ServiceWorker.stopAllWorkers`로 워커를 멈췄다. 멈추기 전 `/api/applicants`는 6번 모두 200, 멈춘 뒤에는 6번 모두 404였다. `public/mockServiceWorker.js:13`의 `activeClientIds`가 메모리 집합이고 `:111`에서 비어 있으면 요청을 가로채지 않는 것을 읽었다. 워커가 다시 뜨면 이 집합이 비는 것이 원인으로 보이며, 워커 내부 상태를 직접 덤프해 확인하지는 않았다(추정).
- 수정 전(되돌려 다시 빌드): 워커를 멈춘 뒤 앱의 쿼리를 초기화(`queryClient.resetQueries()`)하자 `404 applicants | 404 positions`가 나가고 화면에 `불러오지 못했습니다` 문구가 떴으며 목록은 없었다.
- 수정 후: 같은 절차에서 `404 applicants | 404 positions | 200 positions | 200 applicants`가 나가고 오류 문구 없이 `지원자 30` 목록이 다시 떴다. 워커가 풀린 채 나간 `PATCH /api/applicants/x/stage`는 수정 전후 모두 404 한 번뿐이었고 재시도 요청은 없었다.
- 실행(Node v24.18.0, 1분 부하 18.81, 모두 내가 실행): `npm run lint` exit 0. `npm run test` exit 0, 23파일 375개 통과(49.92s). `npm run build` exit 0.
- 확인하지 않은 것(`미검증`): 실제 `다시 시도` 버튼 클릭(쿼리 초기화로 같은 조회 경로를 탔다), 배포 사이트(GitHub Pages)와 headed Chrome에서 시간이 지나 워커가 저절로 멈추는 경우, 다른 브라우저, 복구 중 `MOCKING_ENABLED` 응답이 1초 안에 오지 않는 경우의 화면.
- 사용자 수동 검증: 대기. 조율 세션이 결과를 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 독립 리뷰 1회차(리뷰어 Codex가 실행한 것이며 내가 다시 실행한 것이 아니다. 대상 head 619b632, Node v24.18.0):
  - `npm run lint` exit 0. `npm run test` exit 0, 23파일 375개 통과(45.71s, 1분 부하 3.77). `npm run build` exit 0. 프롬프트 계약 테스트 5개 통과. `git diff --check` 두 형태 모두 exit 0.
  - Chrome(CDP)에서 base와 PR의 프로덕션 빌드를 비교했다. 서비스 워커를 멈춘 뒤 화면의 `다시 시도`를 누르면 base는 404 한 번에 목록이 없고, PR은 404 → 200으로 목록이 돌아왔다. 워커를 멈춘 채 단계 이동을 하면 PATCH가 정확히 한 번(404) 나가고 행이 되돌아가며 실패 알림이 떴다. 404가 계속되면 읽기 한 번에 GET은 최대 두 번이다.
  - 리뷰어가 확인하지 않은 것(`미검증`): 실제로 오래 두어 멈춘 워커, 배포 사이트.
  - 지적 1건과 처리: 위 `미검증 (사용자가 완료까지 진행을 지시)` 줄이 바로 다음의 `대기` 줄과 겹치고 이 에픽에는 맞지 않아 이 후속 커밋에서 지웠다. 기능 지적은 없었다.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(mock-recovery): 서비스 워커가 다시 뜬 뒤 404가 나면 가로채기를 켜고 조회를 한 번 재시도

  - 쉬던 서비스 워커가 멈췄다 뜨면 MSW가 클라이언트를 잊어 조회가 404로 나가 복구되지 않던 문제를 고침
  - 조회 요청에만 재활성화 뒤 1회 재시도를 넣고 변경 요청은 그대로 두어 중복 실행을 막음
  - 재활성화·재시도·비재시도 경로를 단위 테스트로 확인
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  docs(mock-recovery): 독립 리뷰 1회차 결과 기록, 겹친 수동 검증 줄 삭제

  - 리뷰어가 실행한 검증과 브라우저 관찰, 리뷰어의 미검증 두 가지를 기록
  - 바로 다음 줄과 겹치고 이 에픽에 맞지 않는 수동 검증 미검증 줄을 삭제
  ```

- 해시: 최종 동기화 대기

## [seed-realism] 시드 정리: 한글 직무명과 이름, 고르지 않은 단계 분포, 단계에 맞는 평가·일정

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트"에 적힌 원문만 그대로 옮긴다.
- 불만 표현 1건은 사용자 확인 전까지 옮기지 않음. 에픽 #36에 따르면 아래 두 문장 앞에 사용자의 불만 표현이 한 건 더 있었고, 옮길지는 사용자가 정한다.

### 프롬프트 1 — 최초 요청

```text
목록이 길고, 화면 카드가 열리는 억지 UI/UX. 색상. 전부.
```

### 프롬프트 2 — 진행 지시

조율 세션이 재설계 시안을 보여 주고 "이 시안 방향으로 보드·상세 화면부터 실제 앱에 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/37 (에픽 #36)의 첫 번째 범위 `seed-realism`.
- 직무명을 한글 여섯 개(프론트엔드 개발자, 백엔드 개발자, 프로덕트 디자이너, 프로덕트 매니저, 데이터 분석가, QA 엔지니어)로 바꾸고 포지션 시드도 같은 이름을 쓴다. 지원자 이름은 모두 한글 이름으로 한다.
- 단계별 인원을 고르지 않게 한다(30명 기준 서류검토 9, 면접 7, 처우협의 4, 최종합격 3, 불합격 7). 1,000건 모드도 같은 비율을 따른다.
- 평가·일정·이력이 현재 단계와 맞아야 한다. 현재 단계보다 뒤 단계의 평가가 없어야 하고, 종료된 지원자의 평가 문장이 진행 중인 것처럼 읽히면 안 된다. 이 규칙을 시드 테스트로 고정한다.
- 저장 키를 `v1`에서 `v2`로 올려 이미 방문한 브라우저에도 새 시드가 보이게 한다. 예전 키의 데이터는 읽지 않는다.

### AI 출력 요지

- `applicant.types.ts`의 `APPLICANT_ROLES`를 한글 여섯 개로 바꿨다. 이슈의 파일 목록에는 없지만 직무명이 이 상수 하나에서 나와 여기를 바꿔야 한다. 시드 포지션의 `title`과 `role`도 같은 이름이다. 부서명(`Product` 등)은 이슈에 없어 그대로 두었다.
- `seedApplicants.ts`: 이름은 성 25개와 이름 40개를 엇갈려 만들어 1,000명까지 겹치지 않고 담당자 네 명과 같은 이름이 나오지 않는다. 첫 지원자는 그대로 `김민지`다.
- 단계는 30명 한 묶음의 배치(서류검토 9, 면접 7, 처우협의 4, 최종합격 3, 불합격 7)를 되풀이한다. 1,000건에서는 300·234·133·100·233명이다.
- 평가는 지나온 단계마다 한 건씩 만들고 그 뒤 단계의 평가는 만들지 않는다. 지나온 단계의 평가는 모두 제출됐고 다음 단계로 넘어간 날짜가 제출일이다. 통과한 단계와 불합격한 단계의 문장을 따로 두었다(예: `기술 질문 답변이 기대 수준에 미치지 못했습니다.`). 현재 단계의 평가는 절반만 제출돼 있다.
- 일정은 면접 단계 7명을 오늘 1명, 미등록 1명, 이미 치른 면접 2명(평가 대기 1, 평가 완료 1), 앞으로 1·2·5일 뒤 각 1명으로 나눴다. 면접을 지나온 지원자는 다음 단계로 넘어가기 전날의 면접이 `실시` 상태의 지난 일정으로 남고, 면접 전 단계의 지원자는 일정이 없다.
- 종료된 지원자(최종합격·불합격)는 `nextAction`과 `dueDate`가 없다. 예전 시드는 불합격자에게도 `서류 검토`와 기한을 붙였다. 메모도 단계별로 나눠 종료된 지원자에게 `확인 필요` 같은 문장이 붙지 않는다.
- 진행 중인 20명 가운데 기한이 지난 지원자는 4명이다(서류검토 2, 면접 1, 처우협의 1).
- `mockDb.ts`의 저장 키를 `recruitment-pipeline-board:applicants:v2`, `recruitment-pipeline-board:positions:v2`로 올렸다. 예전 키는 읽지도 지우지도 않는다.
- 테스트: `seedApplicants.test.ts`에 이름·직무명, 단계 분포(30명과 1,000명), 단계와 평가·일정·남은 일의 정합 규칙(30명과 1,000명)을 추가했다. `mockDb.test.ts`에 예전 키의 데이터를 읽지 않고 그대로 두는지 보는 테스트를 추가했다.
- 시드에 기대던 테스트의 값만 바꿨다: 영어 직무명 → 한글 직무명, `Alex Kim` → `이하은`(두 번째 시드 지원자), `Frontend Engineer` → `프론트엔드 개발자`(포지션명), 저장 키 문자열 `v1` → `v2`. `applicantSelectors.test.ts`의 1,000건 필터 테스트는 검색어를 `alex`에서 `김`으로 바꿨다(시드에 영문 이름이 없어져서).
- `App.test.tsx`의 픽스처 함수 두 곳을 고쳤다. (1) 시드의 첫 평가가 이제 지나온 단계의 평가(`active: false`)일 수 있어, 단계에 맞춘 평가 한 건에 `active: true`를 명시했다. (2) 면접 단계가 아닌 지원자의 일정은 `null`로 둔다(예전 시드에서는 원래 `null`이었다). `reveals every Today queue item...` 테스트는 면접일을 고정 날짜 `2026-09-08`에서 오늘로 바꿨다. 예전에는 기한이 지난 시드 5명(버튼 10개) 덕에 `8개 초과`를 통과했고, 새 시드는 4명이라 8개가 되어 실패했다. 바꾼 뒤에는 `오늘 면접` 큐에 24명이 들어간다. 단언(`toBeGreaterThan(8)`)은 그대로다.

### 리뷰 / 검증

- 아래 명령은 모두 이 worktree에서 내가 실행했고 Node v24.18.0이다. 마지막 세 명령은 `origin/dev`(4b842f6)를 fast-forward로 받은 뒤, 커밋 전 작업 트리에서 실행했다.
- `npm run lint`: 종료 코드 0.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다.
- `npm run test`: 종료 코드 0, 23파일 379개 통과(43.95초). 실행 직전 `uptime`의 1분 load average는 3.76.
- 발견한 문제와 수정: 시드만 바꾼 뒤 첫 `npm run test`는 종료 코드 1, 22파일 377개 중 3개 실패였다(이때 `origin/dev`를 받기 전이고, 실행 직전 1분 load average는 38.20). 실패는 모두 `App.test.tsx`의 단언 실패였고 시간 초과는 없었다: `reveals every Today queue item...`(`expected 8 to be greater than 8`), `keeps optimistic rollback scoped to the failed applicant`(`expected 1 to be 2`), `keeps failure A after success B expires...`(성공 알림을 찾지 못함). 원인은 위 픽스처 두 가지였다. 뒤의 두 건은 픽스처가 지나온 단계의 평가(`active: false`)를 물려받아 이동 때 미작성 평가 확인 창이 뜬 것이고, 픽스처에 `active: true`를 넣은 뒤 `npx vitest run src/App.test.tsx`가 52개 통과로 바뀌는 것을 확인했다.
- 새 규칙 테스트가 위반을 실제로 잡는지 확인했다. 면접 불합격 문장을 `다음 면접에서 협업 경험을 확인합니다.`로 바꾸면 정합 테스트 2개가 실패하고, 서류검토 단계 지원자에게 처우협의 평가를 넣어도 같은 2개가 실패했다. 두 번 다 시드를 되돌린 뒤 12개 통과를 확인했다.
- 브라우저(헤드리스 Chrome, CDP, 개발 서버 5311, 1280px): `localStorage`에 예전 키 두 개(`applicants:v1`에 `Alex Kim`·`Frontend Developer` 한 건, `positions:v1`에 `Frontend Engineer` 한 건)를 넣고 새로고침했다. 지원자 탭 제목 `지원자 30`, 단계 필터 `전체 30 · 서류검토 9 · 면접 7 · 처우협의 4 · 최종합격 3 · 불합격 7`, 첫 다섯 행이 `김민지 프론트엔드 개발자`, `강동현 QA 엔지니어`, `양혜진 데이터 분석가`, `안서윤 프로덕트 매니저`, `임우진 프로덕트 디자이너`였고 화면 글자에 영어 직무명과 `Alex Kim`이 없었다. `v2` 키 두 개가 새로 생겼고(지원자 30건) `v1` 키의 값은 그대로 남아 있었다. 포지션 탭의 여섯 행도 한글 포지션명이었다.
- 브라우저에서 확인하지 않은 것(`미검증`): 1,000건 모드 화면, 실제 기기.
- 알려 둘 것: 포지션 탭에서 포지션명과 직무가 같은 글자라 한 행에 두 번 보인다(예: `프론트엔드 개발자` / `Product · 프론트엔드 개발자`). 이슈가 같은 이름을 쓰라고 정한 결과다. `README.md`, `docs/TECH_SPEC.md`, `docs/LOCAL_BROWSER_TESTING.md`에는 예전 키(`v1`)와 영어 직무명이 남아 있다. 이슈의 파일 목록 밖이라 고치지 않았다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다.
- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 독립 리뷰 1회차 (Codex, head 9a7df85). 아래 재실행과 지적은 리뷰어 Codex의 것이며 내가 다시 실행한 것이 아니다.
  - 리뷰어의 재실행(Node v24.18.0): `npm run lint` exit 0. `npm run test` exit 0, 23파일 387개 통과(39.90s). `npm run build` exit 0, 500kB 청크 경고. 프롬프트 계약 테스트 5개 통과. `git diff --check` exit 0.
  - 리뷰어 지적 1(높음): 시드가 예전 ID를 다른 사람에게 다시 쓰는데 운영 폼의 sessionStorage 초안 키는 그대로라, 예전 초안이 새 지원자 폼에 복원된다. 예전 `recruitment-operation-draft:applicant-002:지원 정보 편집` 초안이 있으면 패널 제목은 새 지원자 `이하은`인데 이름 입력에는 `Alex Kim 초안`이 보였다.
  - 리뷰어 지적 2: `README.md:29`, `README.md:75`, `docs/TECH_SPEC.md:298`, `docs/LOCAL_BROWSER_TESTING.md:17`이 아직 `v1` 저장 키를 가리킨다.
- 위 두 지적의 처리(후속 커밋, 아래는 내가 한 것):
  - 저장 버전 상수 `STORAGE_VERSION`(`v2`)과 초안 키를 만드는 `operationDraftKey`를 `model/operations.ts`에 두었다. 운영 폼 초안 키는 `recruitment-operation-draft:v2:{id}:{폼 이름}`이 되어 버전 없는 예전 키를 읽지 않는다. `mockDb.ts`의 저장 키 두 개도 같은 상수에서 만들어, 다음에 시드를 다시 깔며 버전을 올리면 초안 키도 함께 바뀐다(키 값은 그대로 `…:v2`). 지원 건 삭제 때 초안을 지우는 접두사(`useApplicantOperation.ts`)도 같은 함수를 쓴다.
  - 테스트 `PR #40 R1: a draft saved before the reseed is not restored onto the applicant who now has that ID`(`ApplicantOperations.test.tsx`)를 추가했다. 예전 형식 키에 `Alex Kim 초안`을 넣고 `applicant-002`(이하은)의 `지원 정보 편집` 폼을 열어 이름 입력이 `이하은`인지 본다. 키를 예전 형식으로 되돌리면 `Expected 이하은 / Received Alex Kim 초안`으로 실패하고, 되돌린 것을 복구하면 통과하는 것을 확인했다.
  - 초안 키 문자열을 직접 쓰던 테스트 여섯 곳(`ApplicantOperations.test.tsx` 2, `RecruitmentManagement.test.tsx` 4)은 키에 `v2:`만 넣었고 단언은 그대로다.
  - 문서 네 곳의 저장 키를 `v2`로 고쳤다(`README.md`는 29–31행의 세 줄과 75행). `README.md:26`의 줄 번호 참조는 import가 늘어 `ApplicantOperations.tsx:84`로 맞췄다.
  - 고치지 않고 알려 둘 것: 평가 초안 키(`recruitment-feedback-draft:{평가 ID}`, `FeedbackForm.tsx:31`)에는 버전이 없다. 시드의 평가 ID는 형식이 바뀌어(`evaluation-NNN` → `evaluation-NNN-{종류}`) 겹치지 않지만, 단계 이동 때 만들어지는 평가 ID(`evaluation-applicant-NNN-{종류}`)는 예전 시드와 새 시드에서 같을 수 있다. 코드로만 읽었고 재현하지 않았다(`미검증`). 이슈는 운영 폼 초안 키만 지목해 범위 밖으로 두었다.
  - 실행(Node v24.18.0, 이 worktree, 커밋 전 작업 트리): `npm run lint` exit 0. `npm run build` exit 0, 500kB 청크 경고만. `npx vitest run`에 바꾼 테스트 파일 세 개(`ApplicantOperations.test.tsx`, `RecruitmentManagement.test.tsx`, `mockDb.test.ts`)만 주면 39개 통과.
  - `npm run test`는 exit 1, 23파일 388개 중 13개 실패(88.85s)였다. `Test timed out in 5000ms` 8건과 `findByRole`이 요소를 기다리다 끝난 5건이며, 실행 직후 1분 load average가 258.15였다(같은 기기의 다른 세션이 iOS 시뮬레이터 테스트를 돌리고 있었다). `npx vitest run --maxWorkers=2`도 exit 1, 5개 실패(133.42s, 모두 `Test timed out`, 앞 실행과 겹치지 않는 테스트, load average 283–311). 시간 제한만 늘린 `npx vitest run --maxWorkers=2 --testTimeout=30000`은 exit 0, 23파일 388개 통과(79.63s, load average 321.15)였다. 부하가 없는 상태의 `npm run test` 통과는 이 커밋에서 확인하지 못했다(`미검증`).
- 독립 리뷰 2회차 (Codex, head a14f20e). 아래 지적과 재현은 리뷰어 Codex의 것이며 내가 다시 실행한 것이 아니다.
  - 리뷰어 지적(높음): 평가 초안 키 `recruitment-feedback-draft:{평가 ID}`(`FeedbackForm.tsx:31`)에 저장 버전이 없다. 단계 이동 때 만들어지는 평가 ID는 `evaluation-{지원자 ID}-{종류}`(`stages.ts:251`)라 시드를 바꾸기 전과 후가 같다. 예전 `applicant-006`에게 쓰던 초안(`evaluation-applicant-006-interview`)이 지금 그 ID를 쓰는 조상우의 평가 폼에 복원됐다. 1회차 처리에서 내가 "고치지 않고 알려 둘 것"으로 남긴 항목이다.
- 위 지적의 처리(후속 커밋 2, 아래는 내가 한 것):
  - 평가 초안 키를 만드는 `feedbackDraftKey`를 `operationDraftKey` 옆(`model/operations.ts`)에 두고 같은 `STORAGE_VERSION`을 쓰게 했다. 키는 `recruitment-feedback-draft:v2:{평가 ID}`가 되어 버전 없는 예전 키를 읽지 않는다. 이 키를 읽고 쓰는 `FeedbackForm.tsx`(32행에서 키를 만든다), 평가 저장 뒤에 지우는 `App.tsx:168`, 지원 건 삭제 때 지우는 `useApplicantOperation.ts:45`가 모두 이 함수를 쓴다. `grep -rn "recruitment-feedback-draft" src`에 남은 것은 이 함수와 새 테스트뿐이다.
  - 테스트 `PR #40 R2: an evaluation draft saved before the reseed is not restored, and one saved since still is`(`App.workflow.test.tsx`)를 추가했다. 예전 형식 키에 점수 11을 넣고 평가 폼을 열면 점수와 코멘트가 비어 있다. 지금 형식 키에 점수 77을 넣고 다시 열면 77과 코멘트가 채워지고, 저장하면 그 키가 지워진다. 키를 예전 형식으로 되돌리면 `Expected the element to have value: null / Received: 11`로 실패하고, 되돌린 것을 복구하면 통과하는 것을 확인했다.
  - `README.md:26`의 줄 번호 참조는 import가 늘어 `FeedbackForm.tsx:32`로 맞췄다. 같은 문단의 초안 삭제 명령은 접두사(`recruitment-feedback-draft:`)로 거르므로 새 키에도 그대로 맞는다.
  - 실행(Node v24.18.0, 이 worktree, 이 커밋의 코드만 있는 작업 트리): `npm run lint` exit 0. `npm run test` exit 0, 24파일 421개 통과(38.01초, 직전 1분 load average 5.11). `npm run build` exit 0, 500kB 청크 경고만.
  - 브라우저(헤드리스 Chrome, CDP, 개발 서버 5311, 1280px. 같은 PR의 다음 커밋 변경도 함께 있는 작업 트리에서 실행): `sessionStorage`에 예전 키 `recruitment-feedback-draft:evaluation-applicant-006-interview`(점수 11)를 넣고 조상우(`applicant-006`)를 카드에서 면접으로 옮기자 평가 `evaluation-applicant-006-interview`가 만들어졌다. 패널의 `면접 1회차 피드백` 폼은 점수와 코멘트가 비어 있었다. `recruitment-feedback-draft:v2:evaluation-applicant-006-interview`에 점수 77을 넣고 다시 열자 77과 코멘트가 채워졌다. 폼에 글을 쓰면 v2 키만 바뀌고 예전 키의 값은 그대로였다.
  - 알려 둘 것: 버전 없는 예전 키는 지우지 않는다. 읽지 않을 뿐이며 탭을 닫으면 `sessionStorage`와 함께 사라진다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(seed-realism): 시드를 한글 직무명·이름과 단계에 맞는 평가·일정으로 정리

  - 직무명과 포지션명을 한글로, 지원자 이름을 모두 한글 이름으로 바꿈
  - 단계별 인원을 서류검토 9, 면접 7, 처우협의 4, 최종합격 3, 불합격 7 비율로 나눔
  - 지나온 단계까지만 평가를 두고 종료된 지원자에게 남은 할 일과 진행 중인 문장이 없게 함
  - 저장 키를 v2로 올려 예전 데이터가 있는 브라우저에도 새 시드가 보이게 함
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(seed-realism): 운영 폼 초안 키에 저장 버전을 넣고 문서의 저장 키를 v2로 수정

  - 시드가 예전 ID를 다른 사람에게 다시 써서 예전 초안이 새 지원자 폼에 복원되던 문제를 고침
  - 저장 키와 초안 키가 같은 버전 상수를 쓰게 하고, 예전 초안을 읽지 않는지 테스트로 고정
  - README, TECH_SPEC, LOCAL_BROWSER_TESTING의 v1 저장 키를 v2로 수정
  - 독립 리뷰 1회차의 지적 두 건과 처리를 기록
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속 2):

  ```text
  fix(seed-realism): 평가 초안 키에 저장 버전을 넣어 예전 초안이 다른 지원자에게 복원되지 않게 수정

  - 단계 이동 때 만들어지는 평가 ID가 시드를 바꾸기 전과 같아 예전 초안이 새 지원자의 평가 폼에 복원되던 문제를 고침
  - 평가 초안 키를 운영 폼 초안 키와 같은 버전 상수로 만드는 함수 하나에 모으고 읽기·쓰기·삭제가 모두 그 함수를 쓰게 함
  - 예전 키의 초안은 복원되지 않고 지금 키의 초안은 복원되는지 테스트로 고정
  - 독립 리뷰 2회차의 지적 한 건과 처리를 기록
  ```

- 해시: 최종 동기화 대기

## [pipeline-redesign] 지원자 탭 재설계: 보드 기본, 덮는 상세 패널, 무채색

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트"에 적힌 원문만 그대로 옮긴다.
- 불만 표현 1건은 사용자 확인 전까지 옮기지 않음. 에픽 #36에 따르면 아래 두 문장 앞에 사용자의 불만 표현이 한 건 더 있었고, 옮길지는 사용자가 정한다.

### 프롬프트 1 — 최초 요청

```text
목록이 길고, 화면 카드가 열리는 억지 UI/UX. 색상. 전부.
```

### 프롬프트 2 — 진행 지시

조율 세션이 재설계 시안을 보여 주고 "이 시안 방향으로 보드·상세 화면부터 실제 앱에 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/37 (에픽 #36)의 두 번째 범위 `pipeline-redesign`.
- 색을 무채색으로 통일한다. 색은 지연·오류와 포커스 링에만 쓰고, 단계 배지의 색을 없앤다. 본문·보조 글자의 명암비는 4.5:1 이상이어야 한다.
- 지원자 탭의 기본 보기를 보드로 한다. 컬럼은 박스 없이 제목과 밑줄만, 카드는 이름·`직무 · 담당`·다음 할 일 한 줄인 버튼 하나다. 종료 컬럼은 3명까지만 먼저 보인다.
- 목록 보기에서 행의 버튼과 `⋯`를 없애고, 행을 누르거나 Enter로 상세를 연다. 기본 필터는 진행 중, 기본 정렬은 지연 우선이다.
- 상세는 화면 오른쪽에서 덮는 모달 패널이다(Esc·배경막·닫기, 포커스 복귀). 단계 선택과 `이동` 버튼 한 줄을 두고, 탭 없이 한 번에 스크롤한다. 지금 되는 일은 모두 패널에서 계속 할 수 있어야 한다.
- 종료된 지원자에게 다음 할 일을 만들지 않는다. 조회 실패·로딩 화면을 한 줄로 줄인다. 움직임은 `transform`과 `opacity`만, 300ms 안에, 움직임 줄이기 설정에서는 끈다.

### AI 출력 요지

- 색: `src/index.css`의 토큰 값을 시안의 무채색으로 바꿨다(배경 `#f5f5f3`, 면 `#fff`, 글자 `#1b1b19`, 선 `#e7e6e1`, hover `#efeeea`, 지연·오류 `#b42318`, 포커스 `#2f5bd7`). 보조 글자는 시안의 `#6f6f69` 대신 `#6b6b65`를 썼다. `#6f6f69`는 hover 배경 위에서 4.36:1이라 기준에 못 미친다. 시안의 더 옅은 글자색 `#a3a39c`(2.54:1)는 글자에 쓰지 않았다. `StatusPill`의 색 종류를 없애 한 가지 무채색으로 만들었고, 그 색을 넘기던 `TodayView`·`PositionsView`·`CalendarView`의 호출부를 고쳤다. `ui/input.tsx`·`ui/native-select.tsx`는 배경을 `bg-background`로 바꿨다(회색 바탕 위에서 입력 칸이 흰 면으로 보이게).
- 머리말: 제목·탭·날짜·사용자 선택이 한 줄(52px)이다. 탭 이름과 건수는 그대로다. 도구 줄에 검색·직무·정렬·추가 필터·초기화·보기 전환(`보드`/`목록`)·`지원 접수`가 한 줄로 있고 좁으면 줄바꿈한다. `이름 검색`·`직무`·`정렬` 라벨은 화면에서 숨기고 스크린리더용으로 남겼다.
- 보드(기본 보기): `?layout=table`일 때만 목록이고 그 밖에는(예전 `?layout=board` 포함) 보드다. 컬럼은 제목(단계명 + 인원)과 밑줄뿐이고 컬럼 안 스크롤이 없다. 카드는 버튼 하나이고 이름, `직무 · 담당`, 다음 할 일 한 줄(지연이면 붉은 굵은 글자)만 보인다. 종료 컬럼의 카드는 이름과 직무만 보조 글자색으로 보이고, 3명 뒤에 `N명 더 보기`가 있다. N은 누르면 실제로 펼쳐지는 수다(최대 47). 그 뒤와 진행 컬럼은 기존대로 50명씩 `더 보기`다. 640px 미만에서는 보드 영역 안에서 가로로 스크롤된다.
- 목록: 열은 지원자(이름과 직무)·단계·담당자·다음 할 일이고 행 높이는 44px다. 행에 버튼이 없고 행을 누르거나 포커스한 뒤 Enter를 누르면 상세가 열린다. 값이 없으면 `—`다. 면접 일정이 있으면 다음 할 일 칸에 일정이 함께 보인다. 단계 필터에 `진행 중`을 추가해 기본값으로 삼았다(`isRecruiting`과 같은 기준이라 머리말의 `진행 중` 숫자와 같다). `전체`는 주소에 `stage=ALL`로 남는다. 기본 정렬은 기존 `지연 우선`이다(지연 건이 오래된 순으로 위, 나머지는 지원일 최신순).
- 상세 패널: `<dialog>`의 `showModal()`로 여는 오른쪽 시트다(폭 `min(440px, 100vw)`, 배경막). 뒤 화면을 밀지 않는다. Esc·배경막 클릭·`닫기`로 닫히고, 열었던 카드나 행으로 포커스가 돌아간다. 열어 둔 채 단계를 옮겨 카드가 다른 컬럼으로 가면 새 위치의 카드를 찾아 포커스를 준다. 내용은 이름과 `직무 · 단계`, 닫기 → 단계 선택(`이동할 단계`)과 `이동` → `다음 할 일` → `지원 정보` → `평가` → `일정` → `기록` → `이력` 순서이고 탭이 없다. 구역은 작은 제목과 선으로만 나눈다.
- 패널 안의 일: 단계 이동은 다음 단계가 미리 선택돼 있고, `불합격`을 고르면 예전 `불합격 처리`와 같은 확인 창이 뜬다. `단계 수정`은 지원 정보 구역의 버튼이다. 운영 폼은 지금 단계에 필요한 것만 해당 구역에 접힌 채 있고, 나머지는 기존 `다른 작업` 뒤에 있다. 저장 중에 버튼이 비활성화되면서 포커스가 사라지는 것을 저장이 끝날 때 되돌린다.
- 종료된 지원자: `getApplicantWork`의 마지막 값 `지원 기록 확인`을 없애고 `null`을 돌려준다. 지원자 탭(카드·목록·상세)은 새 함수 `getApplicantWorkLine`을 쓰고, 종료 단계에서는 다음 할 일을 보이지 않는다. 오늘 할 일 탭의 건수는 `getTodayActionableApplicants`가 정하고 이 함수는 `getApplicantWork`를 쓰지 않아 바뀌지 않는다(`workspaceSelectors.ts:287`). 오늘 할 일 탭에서는 할 일이 없는 항목의 작업 버튼만 사라진다.
- `지원 상태` 줄: 새 함수 `getLifecycleLine`이 만든다. 빈 사유와 구분점이 남지 않고, 종료·보관된 지원자에게 `진행`이 나오지 않는다(보관이면 기존 문구 `보관됨`). 값이 없으면 줄 자체가 없다.
- 조회 실패·로딩: 문구는 그대로이고 한 줄 문구와 보통 크기의 `다시 시도` 버튼이다.
- 움직임(CSS만): 카드 등장(180ms, 컬럼 안에서 20ms씩 시차, 최대 300ms), 카드 hover(1px 올라감, 150ms), 패널 들어옴(240ms)·나감(180ms), 배경막 페이드, 목록 전환 페이드(200ms). `prefers-reduced-motion: reduce`에서는 모두 끈다.
- 지운 것: 행·카드의 단계 이동 버튼과 `⋯` 메뉴(`StageActionButtons`. 별도 파일이 아니라 `ApplicantsView.tsx` 안에 있었다), 상세가 열릴 때의 2단 배치(`hasDetail`), 단계별 배지 색, `ui/button.tsx`의 `applicant` 모양, `stages.ts`의 `getForwardActionLabel`. `App.module.css`는 새로 썼고 쓰지 않는 클래스가 없다.
- 이슈의 파일 목록 밖에서 고친 파일과 이유: `workspaceSelectors.ts`(단계 필터 값 `ACTIVE`), `stages.ts`와 그 테스트(죽은 함수 삭제), `TodayView.tsx`(할 일이 없으면 버튼 없음, 배지 색), `PositionsView.tsx`·`CalendarView.tsx`(없어진 색 클래스 제거).
- 테스트: 행·카드 버튼에 기대던 테스트를 상세 패널을 거치도록 옮겼다. 이동·롤백·중복 방지·확인 창 단언은 남겼고, 바꾼 단언의 목록은 PR 본문에 적는다. 새 테스트는 종료자의 다음 할 일 없음, 지연 표시와 면접 일정 표시, `지원 상태` 줄, 모달 열기·닫기 경로, 목록 기본 필터·정렬, 종료 컬럼 3명과 `N명 더 보기`다.

### 리뷰 / 검증

- 아래 명령은 모두 이 worktree에서 내가 실행했고 Node v24.18.0이다. 처음 세 명령은 마지막 코드 변경 뒤, 커밋 전 작업 트리에서 실행했다.
- `npm run lint`: 종료 코드 0.
- `npm run test`: 종료 코드 0, 23파일 387개 통과(36.00초). 실행 직전 `uptime`의 1분 load average는 8.61.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다.
- 브라우저 검증은 헤드리스 Chrome을 CDP로 조작해 했다. 개발 서버는 실패율 0(5311), 기본 실패율(5312), 1,000건·실패율 0(5313) 세 개를 썼다. 실패는 기본 실패율 서버에서 페이지의 `Math.random`을 바꿔 강제했다(모의 API 코드는 건드리지 않았다).
- 보드(1280px, 375px): 가로 넘침 없음(`scrollWidth`와 `clientWidth`가 같음). 카드 26장, 카드마다 버튼 1개, `종료`·`미정`·배지·영어 직무명 없음. 컬럼 제목 `서류검토 9명 · 면접 7명 · 처우협의 4명 · 최종합격 3명 · 불합격 7명`, 컬럼에 테두리·배경·내부 스크롤 없음. `4명 더 보기`를 누르면 7장이 되고 버튼이 사라졌다. 375px에서는 보드 영역만 가로로 스크롤됐다(`scrollWidth` 1264, `clientWidth` 351).
- 목록(1280px, 375px): 넘침 없음, 행 높이 44px, 행 안 버튼 0개, `진행 중 20`이 눌린 상태, 종료 단계 행 0개, 지연 4건이 맨 위. 포커스한 행에서 Enter를 누르면 그 지원자의 상세가 열리고 Esc 뒤 포커스가 그 행으로 돌아왔다.
- 상세(키보드로 확인): 카드에 포커스를 두고 Enter를 누르면 열린다. 뒤 화면 폭은 열기 전후 1217px로 같고 패널 폭은 440px(375px 화면에서는 375px), `:modal`이 참이다. Tab과 Shift+Tab을 51번 눌러도 포커스가 패널 밖 페이지 요소로 가지 않았다. Esc·배경막 클릭·`닫기` 각각으로 닫히고 포커스가 열었던 카드로 돌아왔다. 패널 안을 눌러도 닫히지 않았다. 375px에서는 패널이 화면을 다 덮어 배경막을 누를 자리가 없다.
- 단계 이동: 성공(저장 중 `저장 중` 비활성, 카드 `aria-busy`, 알림 `류정훈님을 면접으로 이동했습니다.`, 닫으면 면접 컬럼의 그 카드에 포커스), 미작성 평가가 있을 때의 `단계 변경 확인`과 `취소`, 불합격(사유 없이 확인하면 `불합격 사유를 입력해 주세요.`, 사유를 넣으면 불합격 컬럼으로 이동하고 패널에서 단계 이동 줄과 `다음 할 일`이 사라짐), `단계 수정`으로 불합격을 서류검토로 되돌림, 처우협의에서 최종합격.
- 실패 롤백(기본 실패율 서버): 누른 직후 카드가 면접 컬럼으로 갔다가(서류검토 8·면접 8), 실패 뒤 원래대로 돌아왔다(9·7). 알림 `류정훈님의 단계 저장에 실패해 이전 상태로 복원했습니다.`, 버튼은 다시 `이동`, 저장소의 단계는 `DOCUMENT_REVIEW`였다. 다시 누르니 성공했고 알림이 성공 문구로 바뀌었다.
- 패널의 폼: 평가 작성(88점 저장, 알림, 다음 할 일이 `전형 진행 검토`로 바뀜), 평가 수정(91점, `이전 평가: 88점 … 수정 사유`), 면접 일정 등록(`면접 일정 등록`을 누르면 `면접 날짜` 칸에 포커스, 저장 뒤 일정과 카드가 바뀜), 연락 기록 저장, 보관(보드에서 사라지고 탭 배지가 `보관·인재풀 1명`, 상세의 지원 상태 `보관됨`)과 복원(배지 `0명`).
- 조회 실패(1280px, 375px): 한 줄 문구와 `다시 시도`(74×36px, 375px에서는 74×44px), 배경·테두리 없음, 넘침 없음. `다시 시도`를 누르니 보드가 나왔다. 로딩 문구는 한 줄(36px)이다.
- 움직임: 실행 중인 애니메이션을 `document.getAnimations()`로 읽었다. 내가 넣은 움직임은 `transform`과 `opacity`만 바꾸고 가장 늦게 끝나는 것이 300ms다. 움직임 줄이기 설정에서는 실행 중인 애니메이션이 0개이고 패널이 바로 제자리에 있었다. 공용 `Button`의 포커스 링·색 전환(`ui/button.tsx`의 기존 `transition-all`, 이 측정에서 180ms 안에 끝남)은 건드리지 않았다.
- 명암비: 렌더된 글자색과 배경색으로 계산했다. 보드·목록·상세·오늘 할 일·캘린더·포지션·리포트에서 가장 낮은 값이 4.62:1이다(hover 배경 위 보조 글자). 비활성 버튼은 계산에서 뺐다.
- 다른 탭 다섯 개(1280px, 375px): 한 번씩 열어 넘침이 없고 깨진 곳이 없는 것을 스크린샷으로 확인했다. 오늘 할 일과 캘린더에서 연 상세도 같은 패널이고 닫으면 누른 버튼으로 포커스가 돌아왔다. `지원 접수` 창도 열고 닫아 확인했다.
- 1,000건 모드(1280px): 컬럼 `300·234·133·100·233명`, 진행 컬럼은 50장과 `더 보기`, 종료 컬럼은 3장과 `47명 더 보기` → 50장 → `더 보기` → 100장. 넘침 없음.
- 발견한 문제와 수정 1: 실제 Chrome에서 목록 행에 포커스를 두고 Enter를 누르면 패널이 열렸다가 바로 닫혔다. 행의 `keydown`에서 `preventDefault()`를 부르자 열린 채로 남았다. 같은 키 입력이 포커스를 넘겨받은 `닫기` 버튼까지 누른 것으로 보인다(추정). jsdom 테스트에서는 드러나지 않아 `defaultPrevented` 단언을 추가했다.
- 발견한 문제와 수정 2: 종료 컬럼의 `N명 더 보기`가 남은 전체 수를 말했는데 한 번 누르면 50명까지만 펼쳐진다. N을 실제로 펼쳐지는 수로 바꾸고 테스트를 추가했다. 계산을 예전 식으로 되돌리면 그 테스트가 실패하는 것을 확인한 뒤 원래대로 돌렸다.
- 발견한 문제와 수정 3: 테스트를 옮기면서 내가 추가한 단언 하나가 틀렸다(`npx vitest run src/App.test.tsx`: 51개 통과, 1개 실패). 그 테스트의 응답은 `면접`을 돌려주는데 `처우협의`를 기대했다. 추가한 줄을 지웠고 원래 단언은 그대로다.
- 확인하지 않은 것(`미검증`): 실제 기기와 터치 조작, Safari·Firefox, 스크린리더 낭독, 브라우저에서의 나머지 운영 폼(포지션 배정 변경, 지원 정보 편집, 담당 업무 편집, 평가 계획·재평가, 오퍼 관리, 지원 상태 관리, 입사 관리, 과제 관리, 후속 업무 관리, 지원 건 삭제. 자동 테스트로만 확인), 1,000건 모드의 상세 패널, 배포 화면.
- 알려 둘 것: `단계 수정 확인` 창의 `수정 내역은 타임라인에 남습니다.`는 구역 이름이 `이력`으로 바뀐 뒤에도 그대로다(이슈의 파일 목록 밖이고 이슈에 없는 문구 변경이라 고치지 않았다). 목록 행은 같은 이름의 지원자를 접근성 이름으로 구분하지 못한다(보드 카드는 `이름 · ID`로 구분된다). 패널이 열려 있어도 뒤 페이지의 스크롤은 잠그지 않았다(스크롤바가 사라지면 뒤 화면 폭이 변한다). `ui/badge.tsx`와 `ui/dropdown-menu.tsx`는 이제 쓰는 곳이 없지만 지우지 않았다. `README.md`와 `docs/`의 화면 설명은 예전 화면 그대로다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다.
- 사용자 수동 검증: 거부. 사용자가 화면을 보고 다시 설계를 요구했다(에픽 #36 프롬프트 5·6·8·11). [board-visual-system]에서 다시 구현.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(pipeline-redesign): 지원자 탭을 보드 기본·덮는 상세 패널·무채색으로 재설계

  - 첫 화면을 단계별 보드로 바꾸고 카드와 목록 행의 버튼을 없애, 길고 버튼이 많던 표 대신 카드·행이 상세를 열게 함
  - 상세를 오른쪽에서 덮는 모달 패널로 바꿔 목록이 좁아지지 않게 하고, 단계 선택과 이동 버튼을 패널 한 곳에 둠
  - 색을 무채색으로 통일하고 지연·오류·포커스에만 색을 써 단계 배지와 파란 버튼의 색을 걷어냄
  - 종료된 지원자에게 다음 할 일을 만들지 않고, 조회 실패·로딩 화면을 한 줄로 줄임
  ```

- 해시: 최종 동기화 대기

## [board-visual-system] 지원자 탭 시각 체계와 화면: 시안 6의 토큰, 포지션 띠, 카드 안 단계 이동, 상세 패널의 틀

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 5~12번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- 불만 표현 1건은 사용자 확인 전까지 옮기지 않음. 에픽 #36에 따르면 1번 앞에 사용자의 불만 표현이 한 건 더 있었고, 옮길지는 사용자가 정한다.

### 프롬프트 5 — 첫 구현 화면을 본 뒤

PR #40의 화면을 본 뒤 사용자가 한 말이다.

```text
보드, 목록, 지원자 정보를 불러오지 못했습니다 등 텍스트 UI가 쓸데없이 너무 많잖아.
```

### 프롬프트 6

```text
정말 UI/UX 전략을 따르는 화면이 맞냐???
```

### 프롬프트 7

```text
개선점 제안만 하고 #40은 아직 머지하지 말고 둬.
```

### 프롬프트 8 — 시안 3

조율 세션이 고친 시안 3을 보여 주자 사용자가 답한 문장이다.

```text
왼쪽에 치우쳐져 있고 문장 나열이 너무 많고 어떤 직무로 어떤 팀의 TO에 맞아서 서류,면접 보고 있고 이런 게 안 보이고, 어떤 게 직무 요건이랑 맞다는 건지도 안 보이고 문장들은 다 slop 느껴지고.. 가관임
```

### 프롬프트 9 — 시안 4

시안 4를 보여 주자 사용자가 답한 문장이다.

```text
제안 더 있어? Astra랑 토론해와봐
```

### 프롬프트 10 — 두 질문에 대한 답

조율 세션이 "평가하는 사람과 단계를 옮기는 사람이 같은가", "목표 인원 대비 무엇을 세는가"를 묻자 사용자가 답한 두 문장이다.

```text
같다고 두고, 추천대로
```

```text
ㄱㄱ
```

### 프롬프트 11 — 시안 5

시안 5를 보여 주자 사용자가 답한 문장이다.

```text
방향은 좋은데 여전히 UIUX 구린 건 어떡할 거니. 레퍼런스도 안 찾아오면서 gap도 폰트 체계도 뒤죽박죽. 색깔도 여전히 구리고.
```

### 프롬프트 12 — 시안 6 확정

조율 세션이 레퍼런스와 체계 표, 시안 6을 보여 주고 "이 체계(Pretendard + indigo)로 확정하고 구현으로 넘길까요?"라고 묻자 사용자가 답한 문장이다.

```text
확정하고 구현
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/37 (에픽 #36)의 두 번째 범위 `board-visual-system`. 사용자가 확정한 시안 6을 지원자 탭에 옮긴다. 시안과 이슈 본문이 다르면 본문을 따른다.
- 글자(12·14·16·20px, 굵기 400·500·600)·간격·높이·모서리·색·그림자·움직임을 `src/index.css`의 토큰으로 정하고 지원자 탭의 CSS는 토큰만 쓴다. 글꼴은 Pretendard(승인된 유일한 새 의존성)이고 강조색은 `#4f46e5` 하나다.
- 머리말에는 탭과 사용자 선택만 둔다. 그 아래 포지션 띠(`{포지션명}` / `{팀}` · `합격 n/m`)가 예전 직무 필터를 대신하고, 필터 상자에 `내 담당만`(기본 켬)·`급한 것만`·`종료 포함`이 있다.
- 보드의 카드에 팀·포지션, 지원일, 지금 할 일과 기한 띠가 보이고, 카드 안에서 `단계 선택 + 이동 + 취소`로 옮긴다. 이동은 상세 패널과 같은 경로(`requestMove`, 확인 창, 중복 방지, 해당 지원자만 롤백)를 탄다. 종료 컬럼은 접히고 컬럼마다 급한 순으로 여섯 장만 먼저 보인다.
- 목록은 열을 바꾸고 Space로도 열리게 한다. 상세 패널은 틀만 바꾼다(폭 800, 머리 줄, 전형 줄, 두 단, 접힌 `기록 N`, 바닥의 이동 줄). 안의 폼과 문구는 그대로 둔다.
- 화면의 글자는 이슈 본문에 적힌 것과 지금 앱에 있는 것만 쓴다. PR #40 1차 리뷰의 지적을 함께 반영한다.

### AI 출력 요지

- 토큰(`src/index.css`): 이슈 2-1 표의 값을 변수로 정했다. 글자 `--font-size-xs`~`lg`(12/16, 14/20, 16/24, 20/28)와 굵기 셋, 간격 `--space-1`~`--space-7`(4~48, `--space-7` 추가), 높이 `--height-xs`·`sm`·`md`·`row`(24·28·32·40), 모서리 `--radius-sm`·`md`·`lg`(6·8·10), 중립색·강조색·상태색, 그림자 셋과 배경막, `--ease`와 길이 셋(300·260·160ms). shadcn 변수와 `--color-*`는 같은 값을 가리킨다. `pretendard` 1.3.9의 variable dynamic subset CSS를 패키지에서 불러온다(CDN 없음). `package-lock.json`의 diff는 이 패키지 7줄뿐이다.
- 머리말: 높이 48에 탭과 사용자 선택만 있다. 앱 제목 `채용 관리`는 화면에서 숨긴 `h1`이고 날짜는 없앴다(쓰는 곳이 없어진 `getWorkspaceHeaderLabel`을 지웠다). 탭 이름과 건수는 그대로다.
- 포지션 띠(`ApplicantsView.tsx`, `getPositionStrip`): 첫 칸 `전체 포지션` / `진행 {N}`, 이어서 채용 중인 포지션마다 포지션명 / 팀 · `합격 n/m`. 칸은 `aria-pressed` 버튼이고 누르면 주소에 `position=`이 남는다. 760px 미만에서는 선택 상자 하나다. 예전 `?role=` 주소는 옛 영어 직무명까지 받아, 그 직무의 포지션이 하나면 그 포지션으로 연다.
- 도구 줄: 이름 검색(폭 240, 돋보기), `필터` 아이콘 버튼과 떠 있는 상자(`내 담당만`·`급한 것만`·`종료 포함`), 기본값과 다를 때만 보이는 `필터 초기화`, 오른쪽에 `보드`/`목록` 전환과 `지원 접수`. 아이콘 버튼의 이름은 `aria-label`과 `title`에 있다. 세 필터 값은 주소에 `mine=0`·`urgent=1`·`closed=1`로 남는다. 목록의 단계 필터 칩·정렬·추가 필터는 지원자 탭에서 없앴다.
- 보드(`ApplicantBoard.tsx`): 컬럼 머리에 단계명·인원수·`지연 N`. 최종합격·불합격은 폭 40으로 접히고 누르면 펼쳐지며 접기 버튼이 생긴다. `종료 포함`이 켜졌거나 이름 검색에 종료자가 걸리면 저절로 펼쳐진다. 컬럼은 급한 순(지연이 긴 것 → 오늘 → 그 밖은 최근 지원 순) 여섯 장과 `+N` 버튼이고, 누르면 여섯 장이 더 보이며 새로 보인 첫 카드로 포커스가 간다. 카드는 이름, `{팀} · {포지션명}`(포지션을 골랐으면 `경력 N년`), `MM.DD 지원`(`내 담당만`이 꺼져 있으면 담당 이름 포함), 상태 띠(`{N}일 지연` 붉은 바탕, `오늘`·`오늘 HH:MM` 노란 바탕, 그 밖 `MM.DD` 회색 바탕, 할 일이 없으면 띠 없음)이고 이 전체가 상세를 여는 버튼 하나다. 760px 미만에서는 단계가 탭 다섯 개이고 고른 단계의 카드만 한 줄로 쌓인다.
- 카드 안 단계 이동: 진행 단계 카드의 오른쪽 위 아이콘 버튼(`{이름} 단계 이동`, `aria-expanded`)을 누르면 카드 안에 단계 선택·`이동`·`취소`가 열리고 선택 상자로 포커스가 간다. Esc와 `취소`는 닫고 아이콘으로 포커스를 돌린다. `이동`은 `App.tsx`의 `requestMove`를 그대로 부른다. 새 변경 경로는 없다. 저장 중인 카드는 투명도를 낮추지 않고 `aria-busy`와 띠 자리의 `저장 중`으로 알리며, 그동안 이동 아이콘은 잠긴다.
- 목록: 열은 지원자 / 할 일(상태 띠) / 포지션 / 단계 / 지원 / 담당(`내 담당만`이 꺼져 있을 때만). 기본은 진행 중인 지원자만 급한 순이고 `종료 포함`이나 이름 검색으로 종료자가 나온다. 행은 클릭·Enter·Space로 열린다. 행의 접근 가능한 설명(`aria-describedby`)이 지원자 ID다. 페이지 나눔은 그대로이고 페이지 줄은 20명을 넘을 때만 보인다.
- 상세 패널의 틀(`ApplicantDetail.tsx`): 폭 `min(800px, 100%)`, 머리에 이름과 한 줄(`{포지션명}` `{팀}` `최종합격 n / 목표 m` `MM.DD 지원`), 이메일·전화 아이콘 링크, `다른 작업`(`⋯`), 닫기. 그 아래 `서류·면접·처우·입사` 전형 줄(현재 칸에 `aria-current="step"`), 불합격자는 `{단계}에서 불합격 · MM.DD · {사유}` 한 줄. 본문은 3:2 두 단(왼쪽 다음 할 일·평가·일정과 그 단계의 폼, 오른쪽 지원 정보 상자), 그 아래 접힌 `기록 N`(메모, 저장된 연락·오퍼·입사·후속 업무 기록, `연락 기록` 폼, 이력. N은 이력 건수), 진행 중인 지원자만 바닥에 붙는 `단계 선택 + 이동` 줄. Tab과 Shift+Tab은 패널 안에서 돈다. 폼과 작업, 그 문구는 바꾸지 않았다. `ApplicantOperations.tsx`는 폼 묶음과 기록 묶음을 나눠 건네도록 선택 인자를 받게 했다.
- 빈 컬럼·빈 목록은 `없음`, 조회 실패는 `불러오기 실패`와 `다시 시도`, 로딩은 움직이지 않는 회색 덩어리다. `단계 수정 확인` 창의 문구는 `수정 내역은 기록에 남습니다.`로 바꿨다.
- 움직임: 카드 등장(300ms, 6px, 25ms 시차), 카드 hover(선과 그림자만), 떠 있는 상자(160ms), 패널(260ms, 32px)과 배경막, 버튼 누름(공용 `Button`의 기존 1px 내려감, 보기 전환 아이콘에도 같은 값). `prefers-reduced-motion: reduce`에서는 애니메이션·트랜지션과 누름 이동이 없다. 반복되는 움직임은 없다.
- 포커스 표시: 시안처럼 강조색 2px 외곽선 하나다. 공용 `Button`·`Input`·`NativeSelect`가 그 위에 링과 테두리 색을 한 번 더 그리던 클래스를 지웠다(`src/components/ui/`, 모든 탭에 적용된다).
- 보관·인재풀 탭은 예전 목록 화면 그대로다. 지원자 탭과 함께 쓰던 화면이라 `ArchiveView.tsx`로 옮겨 두었고 배치·필터·문구를 바꾸지 않았다.
- 이슈의 파일 목록 밖에서 고친 파일과 이유: `ApplicantOperations.tsx`(위 선택 인자), 새 파일 `ArchiveView.tsx`(보관 탭 유지), `applicantBoard.ts`(컬럼당 장수 6), `workspaceSelectors.ts`(죽은 함수 삭제), `ui/input.tsx`·`ui/native-select.tsx`(포커스 표시. `ui/button.tsx`는 주 버튼 hover 색과 포커스 표시). 이슈가 이름을 든 `StageActionButtons.tsx`는 저장소에 없다(첫 구현에서 `ApplicantsView.tsx` 안의 것을 지웠다).
- 테스트: 지원자 탭의 옛 목록 기능(담당자·일정 없음·기한 초과 필터, 정렬, 단계 칩, 페이지 크기)에 기대던 테스트는 보관 탭으로 옮겼고, 새 규칙(여섯 장과 `+N`, 접힌 종료 컬럼, 포지션 띠와 `합격 n/m`, `내 담당만`, 카드 안 이동의 성공·실패·확인 창, 상태 띠, 급한 순, 패널의 틀, Tab 가두기, Space, 행의 ID 설명, 옛 `?role=` 주소)에 테스트를 더했다. 이동·롤백·중복 방지·확인 창 단언은 지우지 않았다. 바꾼 단언의 목록은 PR 본문에 적는다.

### 리뷰 / 검증

- 아래 명령은 모두 이 worktree에서 내가 실행했고 Node v24.18.0이다. 처음 세 명령은 마지막 코드 변경 뒤, 커밋 전 작업 트리에서 실행했다.
- `npm run lint`: 종료 코드 0.
- `npm run test`: 종료 코드 0, 24파일 420개 통과(37.16초). 실행 직전 `uptime`의 1분 load average는 3.51.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다. Pretendard 글꼴 조각은 `dist/assets/`에 들어간다.
- 브라우저 검증은 헤드리스 Chrome을 CDP로 조작해 했다. 개발 서버는 실패율 0(5311)과 실패율 1(5312, `VITE_MOCK_FAILURE_RATE=1`) 두 개를 썼고 끝난 뒤 내렸다. 5312에서는 첫 조회만 통과하도록 페이지의 `Math.random`을 감쌌다(모의 API 코드는 건드리지 않았다).
- 측정 비교표(1280px): 이슈가 든 요소를 앱과 시안 파일에서 같은 방법(`getComputedStyle`, `getBoundingClientRect`)으로 재어 170행을 만들었다. 앱 값이 이슈·시안 값과 어긋난 행은 0개다. 표는 PR #40 본문에 있다. 고전 스크롤바(15px)가 있는 화면에서는 패널의 오른쪽 맞춤을 `clientWidth` 기준으로 쟀다.
- 글자 크기·굵기: 보드·목록·상세(다섯 단계, 접힌 것을 모두 펼침)·단계 변경 확인 창을 1280px와 375px에서 세었다. 나온 조합은 12px/400·500·600, 14px/400·500·600, 16px/400·500·600, 20px/600뿐이다(스크립트 출력은 PR 본문). 16px/400·500은 375px에서 입력 칸의 글자다(공용 입력의 기존 모바일 크기).
- 가로 넘침: 1280px와 375px에서 보드·보드(전체 담당)·포지션 선택·목록·목록(전체 담당)·상세 둘·조회 실패·다른 탭 다섯 개, 26건 모두 `scrollWidth`가 `clientWidth`를 넘지 않았다. 패널 안도 넘치지 않았다(`기록`을 펼친 상태).
- 움직임: 실행 중인 애니메이션을 `document.getAnimations()`로 읽었다. 보통 설정에서 카드 등장(`rise`), 카드 hover(테두리 색과 그림자 트랜지션, `transform` 없음), 필터 상자(`pop`), 패널(`sheetIn`)과 배경막(`fade`), 닫힘(`sheetOut`·`fadeOut`), 버튼 누름(`translate: 0 1px`)이 돌았고 끝난 뒤 남은 것과 반복되는 것은 0개였다. 움직임 줄이기 설정에서는 같은 여덟 시점 모두 0개였고 hover와 누름에 `transform`·`translate`가 없었으며, 보드·필터 상자·패널의 글자는 보통 설정과 한 글자도 다르지 않았다.
- 키보드 순회(1280px): 카드에서 Enter → 패널이 열리고 포커스가 닫기 버튼. Tab 한 바퀴와 Shift+Tab 한 바퀴(각 17회, 패널 안 요소 17개를 모두 거침) 동안 포커스가 패널 밖으로 나가지 않았다. Esc → 닫히고 포커스가 연 카드로. 이어서 Tab → 그 카드의 이동 아이콘, Enter → 단계 선택에 포커스, Esc → 폼이 닫히고 포커스가 아이콘으로. 배경막 클릭과 닫기 버튼으로도 닫히고 포커스가 돌아왔으며, 여는 동안 뒤 화면 폭(1265px, 보드 1217px)은 변하지 않았다.
- 카드에서 이동(키보드): 성공(5311) — 미작성 평가가 있어 `단계 변경 확인`이 떴고 사유를 넣자 `서류검토 → 면접(저장 중) → 면접`, 알림 `김민지님을 면접으로 이동했습니다.`, 저장소에서 그 지원자만 바뀌었고 포커스는 옮겨진 카드에 있었다. 실패(5312) — `면접(저장 중)`으로 갔다가 `서류검토`로 돌아왔고 알림 `김민지님의 단계 저장에 실패해 이전 상태로 복원했습니다.`, 화면의 다른 카드와 `localStorage` 문자열은 그대로였다. 저장 중인 카드는 `opacity` 1, 이동 아이콘 잠김, 띠 `저장 중`이었다. 겹친 이동(5312, 겹치도록 한 건의 지연만 3.2초로 늘리고 판정 순서를 정함) — A는 실패, B는 성공: B가 저장된 뒤에도 A는 저장 중이었고, A만 원래 단계로 돌아왔으며 저장소에서는 B만 바뀌었다.
- 필터: 포지션 칸의 팀과 `합격 n/m`이 저장된 값(최종합격 단계 인원, `requiredCount`)과 같았다. 칸을 누르면 그 포지션 지원자만 보였다(5명, 카드 둘째 줄이 `경력 N년`). 기본 상태에서는 현재 사용자 담당만 보이고 카드에 담당 이름이 없으며, `내 담당만`을 끄면 네 담당자의 지원자가 보이고 카드마다 담당 이름이 붙었다(주소 `?mine=0`, `필터 초기화` 나타남).
- 패널 안의 작업(5311, 한 지원자로 이어서): 평가 작성(88점, 알림, 다음 할 일이 바뀜), 평가 수정(91점), 면접 일정 등록, 연락 기록(접힌 `기록` 안의 폼으로 저장, 저장된 연락이 그 안에 보임), 바닥 줄에서 처우협의로 이동(확인 창 `면접 실시 기록이 없습니다.`), `단계 수정`으로 면접으로 되돌림(창의 `수정 내역은 기록에 남습니다.`), 불합격 처리(사유 입력, 패널에 `면접에서 불합격 · 12.23 · 직무 경험 부족`, 바닥 줄 사라짐, 포커스는 닫기 버튼), 보관과 복원(탭 배지 `보관·인재풀 1명` → `0명`). 방금 불합격 처리한 지원자의 보관은 기존 규칙대로 거부됐다(`남은 결과 안내·인수인계 업무를 완료한 후 보관해 주세요.`).
- 명암비: 렌더된 글자색과 실제 바탕색으로 계산했다. 보드·목록·상세에서 글자의 최저값은 4.63:1(`#71717a` / `#fafafa`), 조작 아이콘의 최저값은 4.63:1이다. 비활성 컨트롤은 뺐다.
- 다른 탭 다섯 개와 `지원 접수` 창: 1280px와 375px 화면을 찍어 깨진 곳과 넘침이 없는 것을 확인했다(`지원 접수` 창은 1280px만). 배치는 그대로이고 색과 글꼴만 따라 바뀌었다.
- 스크린샷: `.codex-handoff/shots/impl6-{board,board-all,board-pos,move,list,detail,detail-rejected,error}-{1280,375}.png` 16장과, 다른 사용자(이서준)의 보드 `impl6-board-other-user-{1280,375}.png` 2장(조율 세션의 원본 checkout에 있고 git에는 없다).
- 발견한 문제와 수정 1: 카드의 이동 아이콘 색이 `#52525b`였다(더 구체적인 선택자의 규칙이 이겼다). 측정 비교표에서 드러나 선택자를 맞춰 `#71717a`로 고쳤다.
- 발견한 문제와 수정 2: 화면에서 숨긴 제목(`h1`·`h2`)의 계산된 글자 크기가 28px·21px였다. 글자 집합 스크립트에서 드러나 14px 단계에 두었다.
- 발견한 문제와 수정 3: 패널에서 불합격을 확정하면 이동 줄이 사라지면서 포커스가 BODY로 빠졌다(최종합격도 같은 경로다). 테스트에서 드러나 닫기 버튼으로 돌리게 했다.
- 발견한 문제와 수정 4: 포커스 표시가 외곽선·링·테두리 색 세 겹이었다(시안은 외곽선 하나). 측정에서 드러나 공용 컨트롤의 겹치는 클래스를 지웠다.
- 발견한 문제와 수정 5: 고전 스크롤바가 있는 좁은 화면에서 패널이 스크롤바 폭만큼 왼쪽으로 밀려 안쪽 여백이 잘렸다(375px 스크린샷). 폭을 `100vw` 대신 `100%`로 재게 했다.
- 발견한 문제와 수정 6: `연락 기록` 폼이 왼쪽 단에 있었다. 이슈 문장("지금의 연락 기록과 이력을 이 안에 둔다")대로 접힌 `기록` 안으로 옮겼고, 그 폼이 다음 할 일이면 `기록`이 열리게 했다(테스트 추가).
- PR #40 1차 리뷰(Codex)의 지적 가운데 여기서 처리한 것(지적은 리뷰어의 것이고 확인은 내가 했다): 닫기 버튼에서 Shift+Tab 두 번이면 포커스가 BODY로 빠짐 → 패널 안에서 돈다(테스트, 브라우저). 목록 행이 Space로 열리지 않음 → 열린다(테스트, 브라우저). 같은 이름의 행이 스크린리더에서 구별되지 않고 예전 테스트는 data 속성에서 ID를 읽어 이를 잡지 못함 → 행의 접근 가능한 설명이 ID이고 테스트는 `toHaveAccessibleDescription`으로 본다(브라우저 접근성 트리에서도 설명이 `applicant-001`). 저장 중 카드의 `opacity` → 없앴다(브라우저에서 1). 움직임 줄이기에서 hover 이동 → hover는 선과 그림자만 바뀐다(브라우저). 예전 `?role=` 주소와 옛 영어 직무명 → 그 포지션으로 열린다(테스트). `StageConfirmationDialog.tsx:153`의 `타임라인` → `기록`(테스트). 목록의 단계 필터 칩에 대한 지적은 칩을 없애 대체됐다.
- 확인하지 않은 것(`미검증`): 실제 기기와 터치 조작, Safari·Firefox, 스크린리더 낭독(접근성 트리의 값만 읽었다), 브라우저에서의 나머지 운영 폼(포지션 배정 변경, 지원 정보 편집, 담당 업무 편집, 평가 계획·재평가, 오퍼 관리, 지원 상태 관리, 입사 관리, 과제 관리, 후속 업무 관리, 지원 건 삭제. 자동 테스트로만 확인)과 최종합격 이동, 1,000건 모드, 배포 화면.
- 알려 둘 것: 기본 사용자 김하나의 시드 지원자는 진행 중 4명이 모두 서류검토라 기본 보드의 면접·처우협의 컬럼이 `없음`이다(시드는 이 범위에서 바꾸지 않는다). 포지션의 팀 이름은 시드에 영어로 있다(`Product`, `Platform`). 탭의 건수는 예전 그대로라 `지원자 30명`은 `내 담당만`과 무관한 전체 수다. 지원자가 한 명도 없을 때의 긴 안내 문구와 목록 위 요약 줄은 지원자 탭에서 없어졌다. 버튼 누름은 시안의 `scale(.97)`이 아니라 공용 `Button`의 기존 1px 이동이다. 패널이 열려 있어도 뒤 페이지의 스크롤은 잠그지 않았다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다.
- 사용자 수동 검증: 대기 (조율 세션이 전후 스크린샷을 보여 준 뒤 사용자가 판단)
- 독립 리뷰 2회차 (Codex, head a14f20e). 아래 재실행·재현·지적은 리뷰어 Codex의 것이며 내가 다시 실행한 것이 아니다.
  - 리뷰어의 재실행(Node v24.18.0, 테스트 직전 1분 load average 8.75): `npm run lint` exit 0. `npm run test` exit 0, 24파일 420개 통과(48.04초). `npm run build` exit 0, 500kB 청크 경고. 프롬프트 계약 테스트 5개 통과. `git diff --check origin/dev...HEAD` exit 0. 1차 지적 열 건은 여덟 건 수정됨, 한 건 대체됨(단계 칩 제거), 한 건은 운영 폼만 수정되고 평가 초안 충돌이 남았다고 판정했다(남은 것은 `[seed-realism]`에 적었다). 1280px에서 82행을 다시 쟀고 그 표에 두 값이 다른 행은 없다.
  - 리뷰어 지적 A(중간): `급한 것만`이 오늘 마감인 지원자를 놓친다. 면접 단계 지원자에게 업무 기한 12.23(오늘), 면접 12.25, 미완료 평가 없음 조건을 주자 띠가 `면접 일정 확인 12.25`, rank 0이 되어 급한 것만 결과가 0명이었다(`applicantSelectors.ts:73`, `:81`, `:130`).
  - 리뷰어 지적 B(중간): 375px에서 강채원을 검색하면 `불합격 1` 탭이 있는데 선택은 `서류검토`, 본문은 `없음`이었다(`ApplicantBoard.tsx:110`, `:137`).
  - 리뷰어 지적 C(낮음): 이동 결과 알림 글자가 13px이다. 375px에서 카드와 상세 두 경로의 성공·실패 알림 `[data-title]`이 모두 13px/500이었다(`App.tsx:145`, `index.css:159`). Sonner 기본값이고 base에도 있다.
  - 리뷰어 지적 D(낮음): 760px 미만 단계 탭이 건수 0을 적지 않는다(`ApplicantBoard.tsx:121`).
  - 받아들이지 않은 지적 세 건(조율 세션의 결정이다. 모호했던 이슈 #37 본문을 조율 세션이 고쳤고, 코드는 바꾸지 않았다): (1) "375px에서 목록에 들어갈 수 없다" — 확정된 시안 6이 760px 미만에서 목록과 보기 전환을 숨긴다. 이슈 2-3에 "이 폭에서는 목록 보기와 보기 전환이 없고 목록 주소로 들어와도 이 단계 탭 보기를 보인다"가 들어갔고 수용 기준도 "보드·목록(375px에서는 단계 탭 보기)"가 됐다. (2) "다른 탭의 본문 여백이 바뀌었다" — 2-2의 본문 여백은 모든 탭이 함께 쓰는 틀이다. 이슈 2-1이 그렇게 적는다. (3) "다른 탭에도 `불러오기 실패`가 보인다" — 조회 실패 화면도 모든 탭이 함께 쓰는 틀이다. 이슈 2-1이 그렇게 적는다.
- 위 네 지적의 처리(후속 커밋, 아래는 내가 한 것):
  - A: `getApplicantStatus`의 "오늘" 판정이 "지연" 판정과 같은 날짜(가장 오래된 열린 기한, `getWorkDueDates(applicant)[0]`)도 보게 했다. 그 날짜가 오늘이면 띠가 `오늘`(tone `today`, rank 1)이고, 면접 시각은 면접이 오늘일 때만 붙는다. 테스트 `PR #40 R2: an open date of today makes the band urgent even when the shown work is dated later`(`applicantSelectors.test.ts`)는 리뷰어의 조건에서 띠가 `면접 일정 확인` · `오늘` · rank 1이고 `급한 것만` 결과에 남는 것, 기한이 없으면 예전처럼 `10.09` · rank 0인 것을 본다. 판정을 예전으로 되돌리면 `rank 0 / plain / 10.09`를 받아 실패했고, 복구한 뒤 12개가 통과했다.
  - B: 760px 미만에서 이름 검색 중이고 고른 단계에 결과가 없으면 결과가 있는 첫 단계를 대신 보인다(`ApplicantBoard.tsx`의 `shown`). 상태를 더 두지 않고 그릴 때 계산하므로, 고른 탭에 결과가 생기거나 검색을 지우면 고른 탭이 다시 보인다. 어느 단계에도 결과가 없으면 고른 탭의 `없음`이 보인다. `종료 포함`만 켠 경우와 760px 이상의 보드는 그대로다. 테스트 `PR #40 R2: below 760px a name search with no match in the chosen stage shows the first stage that has one`(`ApplicantBoard.test.tsx`)를 추가했고, 단계가 섞인 지원자를 만들려고 테스트 도우미 `renderBoard`의 단계 인자가 함수도 받게 했다.
  - C: `src/index.css`의 Sonner 테마 블록에 `[data-sonner-toaster] [data-sonner-toast][data-styled='true'] { font-size: var(--font-size-sm) }`를 더했다. Sonner가 13px를 주는 규칙은 속성 선택자가 두 개라 세 개짜리 선택자로 이기게 했다. 글자 크기만 바꿨고 인라인 스타일은 쓰지 않았다.
  - D: 단계 탭이 건수를 늘 적는다(`면접 0`). 기존 좁은 화면 테스트의 기대값을 `서류검토 8`, `면접 0`, `처우협의 0`, `최종합격 0`, `불합격 0`과 버튼 이름 `면접 0`으로 고쳤다. 1280px 컬럼 머리가 0건일 때 숫자를 적지 않는 것은 지적에 없어 그대로 두었다.
  - 변이 확인(보드 테스트 파일 17개): `shown`을 고른 탭으로 고정하면 새 테스트가 `Expected 불합격 1 / Received 서류검토 0`으로, "고른 단계에 결과가 없을 때만"이라는 조건을 빼면 `Expected 불합격 1 / Received 서류검토 1`로, 건수 0을 다시 숨기면 좁은 화면 테스트 두 개가 실패했다. 세 번 모두 코드를 복구했고 복구한 코드로 아래 전체 테스트가 통과했다.
  - 실행(Node v24.18.0, 이 worktree, 마지막 코드 변경 뒤 커밋 전 작업 트리): `npm run lint` exit 0. `npm run build` exit 0, 500kB 청크 경고만. `npm run test`는 네 번 돌렸고 그 사이에 코드는 바꾸지 않았다. 첫 번째는 exit 0, 24파일 423개 통과(44.10초, 직전 1분 load average 14.63). 이 기록을 넣은 뒤 다시 돌린 두 번은 exit 1이었다. 한 번은 1개(`Test timed out in 5000ms`), 한 번은 4개(`Test timed out` 2건, `findByRole` 대기 초과 2건)가 실패했고 두 실행의 실패 테스트는 겹치지 않았다. 실행 전후 1분 load average는 18.69 → 27.13, 11.90 → 24.56이었다(`ps`로 보니 같은 기기에서 xcodebuild, iOS 시뮬레이터, 가상화 프로세스가 CPU를 쓰고 있었다). 네 번째는 exit 0, 24파일 423개 통과(70.67초, 직전 9.94, 직후 13.10).
  - 브라우저 검증은 1회차와 같은 방법이다(헤드리스 Chrome을 CDP로 조작, 개발 서버 5311 실패율 0과 5312 실패율 1, 끝난 뒤 모두 내렸다). 모두 마지막 코드 변경 뒤에 실행했다.
  - 알림 글자(C): 1280px와 375px에서 성공(5311)·실패(5312) 알림을 카드에서 이동한 경우와 카드로 연 상세 패널에서 이동한 경우로 나눠 여덟 번 쟀다. 여덟 번 모두 알림 제목 `[data-title]`이 14px/500, 알림 상자가 14px였다. 알림은 화면 안에 있었고(1280px 885–1241, 375px 16–344) 페이지는 가로로 넘치지 않았으며, 패널에서 이동한 알림은 패널 안에 놓여 가려지지 않았다. 새 규칙을 빼면 13px/500으로 돌아가는 것도 확인했다. 빌드 산출물(`vite preview`)의 알림도 두 폭에서 14px/500이었다.
  - 좁은 화면의 검색과 건수(B, D, 375px): `강채원`을 검색하자 탭이 `서류검토 0 · 면접 0 · 처우협의 0 · 최종합격 0 · 불합격 1`이고 불합격이 눌린 상태였으며 본문에 강채원 카드가 보이고 `없음`은 없었다. 검색을 지우자 `서류검토 9`가 다시 눌렸다. 면접 탭을 고른 뒤 면접 단계의 이름(한가은)을 검색하면 `면접 1`이 그대로 눌려 있고, 이어서 `강채원`을 검색하면 `불합격 1`, 없는 이름을 검색하면 `면접 0`과 `없음`, 검색을 지우면 `면접 7`이었다. 검색 없이도 0이 적혔다: 기본(내 담당만) `서류검토 4 · 면접 0 · 처우협의 0 · 최종합격 0 · 불합격 4`, 전체 담당의 급한 것만 `서류검토 2 · 면접 2 · 처우협의 1 · 최종합격 0 · 불합격 0`.
  - 오늘 마감(A, 1280px): 양혜진(`applicant-023`, 면접 12.25 15:00)의 저장된 값에서 대기 평가를 지우고 기한을 오늘(12.23)로 바꾸자 카드 띠가 `면접 일정 확인 오늘`이 됐고, `급한 것만`을 켠 보드(카드 6장)와 목록에 그 지원자가 남았다.
  - 글자 크기·굵기 스크립트(`fonts.mjs`)에 알림이 떠 있는 화면 네 개(성공·실패, 카드·패널)를 더해 두 폭 28개 화면을 다시 세었다. 허용 범위(12·14·16·20px, 400·500·600) 밖은 0개이고 알림은 모두 14px/500이었다. 이 스크립트의 첫 실행은 헤드리스 Chrome 프로세스가 도중에 사라져 exit 13으로 끝났다(원인은 확인하지 못했다). 다시 실행해 exit 0을 받았다.
  - 1회차의 순회 스크립트도 다시 돌렸다. 가로 넘침 26건을 포함한 63가지(움직임, 키보드, 성공·실패·겹친 이동)가 모두 통과했고 콘솔 오류는 없었다. 패널 안 작업 23가지도 통과했다. 측정 비교표는 170행, 어긋난 행 0개이고 PR 본문의 표와 한 글자도 다르지 않았다.
  - 알려 둘 것 1: 알림 제목의 줄 높이는 21px이다(Sonner의 `line-height: 1.5`). 14px 단계의 줄 높이 20px와 1px 다르다. 지적과 수용 기준이 글자 크기·굵기라 바꾸지 않았다.
  - 알려 둘 것 2: 주소로 바로 연 상세 패널(새로고침 포함)에서 확인 창 없이 이동하면 알림이 패널 뒤에 가려진다. 알림 자리가 body에 남기 때문이다. 카드를 눌러 연 패널에서는 알림이 패널 안에 놓여 보인다. 브라우저에서 두 경우를 재현했다. 코드로 읽은 원인은 `MutationToaster.tsx`가 `modalKey`가 바뀔 때만 자리를 다시 잡는데, 주소로 열면 지원자 조회가 끝나 패널이 그려질 때 `modalKey`가 바뀌지 않는다는 것이다. `MutationToaster.tsx`와 `App.tsx`의 `modalKey` 식은 `origin/dev`와 같아 이 PR이 만든 동작이 아니고(코드 비교. `origin/dev`에서 실행해 보지는 않았다, `미검증`), 받아들인 지적 밖이라 고치지 않았다.
  - 알려 둘 것 3: 세로 스크롤바가 15px을 차지하는 375px 화면(헤드리스 Chrome)에서는 탭 다섯 개(333px)가 탭 줄(328px)보다 5px 넓어 탭 줄 안에서 옆으로 넘긴다. 페이지는 넘치지 않는다. 건수가 모두 있는 상태의 탭 글자는 이번 변경 전과 같고(a14f20e에서 다시 재지는 않았다), 이번부터 0건이 섞인 상태도 이 폭이 된다. 스크롤바가 자리를 차지하지 않으면(탭 줄 343px) 다 보인다.
  - 알려 둘 것 4: 검색 중에 결과가 없는 탭을 누르면 화면은 결과가 있는 단계에 머문다. 누른 탭은 기억되어 검색을 지우거나 그 탭에 결과가 생기면 그 탭이 보인다. 지시받은 규칙 그대로다.
  - 확인하지 않은 것(`미검증`): 실제 기기와 터치 조작, Safari·Firefox, 스크린리더 낭독, 1,000건 모드, 배포 화면.
  - 프롬프트 계약 테스트와 `git diff --check`의 이번 결과도 PR 본문에 적는다. 사용자 수동 검증은 위에 적은 대로 대기다.
- 2회차 처리에 이은 후속(후속 커밋 2. 고치기로 한 것은 조율 세션의 결정이고 아래는 내가 한 것): 위 C의 처리로 알림 글자가 14px가 되자 1280px의 실패 알림이 한 줄(13px일 때, 알림 높이 53.5px)에서 두 줄(76px)이 되고 낱말 가운데에서 끊겼다(`…복원했습` / `니다.`). 푸시한 뒤 스크린샷을 보다 찾아 쟀다.
  - `src/index.css`의 같은 Sonner 블록에서 알림에 `word-break: keep-all`을 더하고, 제목에는 속성 선택자 넷짜리 규칙으로 `line-height: var(--line-height-sm)`를 줬다(Sonner의 제목 규칙 `line-height: 1.5`는 속성 선택자가 셋이다). 위 "알려 둘 것 1"의 21px는 이 커밋부터 20px다. 문구와 알림 폭은 바꾸지 않았다.
  - 측정(헤드리스 Chrome, CDP, 카드에서 이동, 1280px와 375px, 성공은 실패율 0 서버·실패는 실패율 1 서버): 네 상태 모두 제목이 14px / 500 / 줄 높이 20px / `word-break: keep-all`이다. 실패 알림은 두 폭 모두 `김민지님의 단계 저장에 실패해 이전 상태로` / `복원했습니다.` 두 줄(알림 356×74px, 328×74px), 성공 알림은 한 줄(356×54px, 328×54px)이고 문서의 `scrollWidth`와 `clientWidth`가 같다(1265, 360). 띄어쓰기 없는 40글자 이름으로 바꿔 재도 제목이 세 줄로 접히고 알림 밖으로 넘치지 않아(Sonner가 알림에 준 `overflow-wrap: anywhere`가 그대로 적용된다) `overflow-wrap`은 더하지 않았다. 이번 `npm run lint`·`npm run test`·`npm run build`, 프롬프트 계약 테스트, `git diff --check` 결과는 PR 본문에 적는다.
- 독립 리뷰 3회차 (Codex, head bc384fe). 아래 재실행·재현·지적은 리뷰어 Codex의 것이며 내가 다시 실행한 것이 아니다.
  - 리뷰어의 재실행(Node v24.18.0): `npm run lint` exit 0. `npm run build` exit 0, 500kB 청크 경고. `npm run test`는 직전 1분 load average 16.54와 18.92에서 두 번 exit 1이었고(시간 초과 9건과 4건, 값 불일치 없음), `npm run test -- --maxWorkers=1`은 37.59에서 exit 0, 24파일 423개 통과(104.93초)였다. 프롬프트 계약 테스트 5개 통과. `git diff --check origin/dev...HEAD` exit 0. 2회차 지적 다섯 건(평가 초안 키 포함)과 알림 줄바꿈은 모두 수정됨으로 판정했다.
  - 리뷰어 지적 1(중간): 불합격 지원자에게 미완료 후속 업무가 있어도 상세에 `후속 업무 처리` 바로가기가 없다. `origin/dev`의 상세에는 그 제목과 버튼이 있었다. `getApplicantWork`는 후속 업무를 돌려주는데 상세가 쓰는 `getApplicantWorkLine`이 종료 단계에서 버린다(`applicantWork.ts:166`, `ApplicantDetail.tsx:97`, `:554`). 이슈 #37 2-5는 상세에 기존 다음 할 일을 두고 폼과 작업을 유지하라고 한다.
  - 리뷰어의 별도 판정(조율 세션이 지적 2, 중간으로 받아들였다): 주소로 바로 연 상세에서 알림이 가려지는 것은 이 PR이 만든 동작이다. 알림 자리를 잡는 시점(`MutationToaster.tsx:7–12`, `App.tsx:601`)은 `origin/dev`와 같지만 상세가 `dialog.show()`에서 `dialog.showModal()`로 바뀌어(`ApplicantDetail.tsx:148`) body에 남은 알림을 모달이 덮는다. 리뷰어는 두 브랜치에서 김민지의 서류 평가를 제출 상태로 두고 `?applicant=applicant-001`로 열어 확인 창 없이 이동했다. 알림 중앙의 최상단 요소가 `origin/dev`에서는 알림 안이었고 PR에서는 모달이었다.
  - 정정: 2회차 기록의 "알려 둘 것 2"에 내가 적은 "이 PR이 만든 동작이 아니고"는 틀렸다. 자리를 잡는 식만 `origin/dev`와 비교했고 패널이 모달로 바뀐 것을 빠뜨렸다.
- 위 두 지적의 처리(후속 커밋 3, 아래는 내가 한 것):
  - 1: `getApplicantWorkLine`에 세 번째 인자 `includeEnded`(기본 `false`)를 더했고 상세만 `true`로 부른다. 상세는 `getApplicantWork`(`origin/dev`의 상세가 부르던 함수)가 돌려준 이름·사유·대상을 그대로 쓰므로 새 문구가 없다. 보관 탭 목록(`ArchiveView.tsx`)의 호출과, 카드·목록 행·`급한 것만`이 쓰는 `getApplicantStatus`(`applicantSelectors.ts`)는 바꾸지 않았다.
  - 2: `App.tsx`가 `MutationToaster`에 넘기는 `modalKey`의 첫 칸을 주소의 `selectedId`에서 실제로 그려진 지원자 `selectedApplicant?.id`로 바꿨다. 주소로 열면 지원자 조회가 끝나 패널이 그려지는 순간 키가 바뀌어 알림 자리가 패널 안으로 옮겨진다. `MutationToaster.tsx`는 바꾸지 않아 Sonner는 다시 마운트되지 않는다.
  - 새 테스트: `an ended applicant keeps its open follow-up as the next action in the detail, not on the card`(`App.test.tsx`)는 미완료 `결과 통보`가 있는 불합격 지원자의 카드에 `후속 업무 처리`가 없고, 상세의 `다음 할 일`에는 그 버튼과 사유가 있으며, 누르면 `후속 업무 관리` 안으로 포커스가 가는 것을 본다. `a detail opened straight from its address holds the toaster too`(`App.workflow.test.tsx`)는 `?applicant=applicant-001`로 연 패널 안에 `작업 알림` 영역이 있는 것을 본다.
  - 고친 테스트: 앞 범위에서 내가 쓴 테스트 두 개가 이 누락을 고정하고 있었다. `ApplicantDetail.test.tsx`의 것은 같은 조건(미완료 `결과 통보`가 있는 불합격 지원자)의 상세에 `다음 할 일`이 없다고 보았다. 이름을 `an ended applicant keeps the next action of its open work, with no stage move and no 진행 status`로 바꾸고 `후속 업무 처리` 버튼과 `2026.10.06`이 있는 것, 구역 제목이 `다음 할 일 · 평가 · 일정 · 지원 정보 · 이력` 순서인 것을 보게 했다. 단계 이동과 `진행` 상태가 없다는 나머지 단언은 그대로다. 이 테스트는 미리 찾지 못했고, 수정 뒤 첫 전체 실행이 `expected document not to contain element, found <h3>다음 할 일</h3>`로 실패해 알았다. `applicantWork.test.ts`의 것(리뷰어가 짚은 `:172`)은 이름을 `the next action line leaves out an ended stage with work in the queue, unless the detail asks for it`로 바꿨고, 기본 호출이 여전히 `null`인 것에 더해 `includeEnded` 호출이 `후속 업무 처리` · `후속 업무 관리` · `결과 통보` · 지연 · `2026.10.06`을 돌려주는 것을 본다.
  - 변이 확인: 상세의 `true`를 빼면 `App.test.tsx`의 새 테스트와 `ApplicantDetail.test.tsx`의 고친 테스트가 `Unable to find … role "heading" and name "다음 할 일"`로, `modalKey`를 `selectedId`로 되돌리면 `App.workflow.test.tsx`의 새 테스트가 `toContainElement`에서, 모델의 `!includeEnded &&`를 빼면 `App.test.tsx`의 새 테스트와 모델 테스트(`expected null to match object`)가 실패했다. 매번 수정본으로 복구했고 `cmp`로 같음을 확인했다.
  - 브라우저 검증은 앞 회차와 같은 방법이다(헤드리스 Chrome을 CDP로 조작, 개발 서버 5311 실패율 0과 5312 실패율 1, 끝난 뒤 모두 내렸다). 82가지가 통과했다.
  - 알림 자리(지적 2): 리뷰어처럼 저장된 값에서 김민지의 서류 평가를 제출 상태로 바꾸고 `?applicant=applicant-001`로 열었다. 1280px와 375px 모두 이동 전부터 알림 호스트의 부모가 상세 `dialog`였다. 확인 창 없이 이동해 실패시키자 실패 알림(`김민지님의 단계 저장에 실패해 이전 상태로 복원했습니다.`)이 패널 위에 떴고 알림 중심의 `document.elementFromPoint`가 알림 안이었다(1280px: 중심 1078,739 · 알림 좌우 900–1256 · 패널 좌우 480–1280. 375px: 중심 187.5,759 · 알림 좌우 16–359). 알림 네 모서리 안쪽도 알림이었고 저장된 단계는 서류검토로 돌아왔다. 패널이 열린 채 새로고침한 뒤에도 두 폭에서 같았다. 1280px에서 카드로 연 패널과 목록 행으로 연 패널도 같았다(회귀 없음).
  - 확인 창과 접수 창(지적 2): 주소로 연 패널에서 확인 창이 뜨면 알림 호스트가 확인 창으로, 취소하면 상세로 돌아왔고, 확인을 거친 이동의 실패 알림도 패널 위에 보였다. 접수 창을 열면 접수 창으로, 닫으면 body로 갔다. 떠 있는 알림은 패널을 닫아도 같은 노드로 남았다.
  - 종료된 지원자(지적 1): 시드에는 열린 후속 업무가 있는 종료 지원자가 없어, 저장된 값에서 강채원(불합격)에게 어제 기한의 `결과 통보`를, 정소윤(최종합격)에게 오늘 기한의 `입사 서류 안내`를 더했다. 두 폭에서 두 사람의 카드에는 할 일 띠가 없고, 상세에는 진행 중 지원자와 같은 구조(제목 · 버튼과 기한 줄 · 사유)의 `다음 할 일`이 있었다. 강채원은 `후속 업무 처리` · `2026.12.22`(지연 색) · `결과 통보`, 정소윤은 `후속 업무 처리` · `2026.12.23` · `입사 서류 안내`다. 버튼을 누르면 `후속 업무 관리`의 `편집할 업무` 선택 상자로 포커스가 갔고 문서는 가로로 넘치지 않았다. 1280px 목록 행의 `할 일` 칸은 비어 있었고(375px는 목록 주소에서도 카드가 그려진다), 이름 검색에 `급한 것만`을 켜면 두 사람 모두 나오지 않았다. 주소로 연 강채원의 상세에도 같은 블록이 있었다.
  - 저장된 값을 손대지 않은 경로(지적 1, 1280px): 김민지를 패널 바닥 줄에서 불합격으로 옮기자(확인 창에 불합격 사유 입력) 앱이 오늘 기한의 `종료 확인 통보`를 만들었고, 같은 패널에 `다음 할 일` · `후속 업무 처리` · `2026.12.23` · `종료 확인 통보`가 보였다. 버튼은 `후속 업무 관리`로 갔고 불합격 컬럼의 카드에는 띠가 없었다.
  - 남은 일이 없는 종료 지원자와 보관(1280px): 열린 업무가 없는 불합격 지원자(강채원, 시드 그대로)의 상세에는 `다음 할 일`이 없었다. 그 지원자를 패널의 `보관·복원` 폼으로 보관한 뒤 보관 탭에서 열자 상세에 `다음 할 일` · `보관 기록 확인` · `보관된 지원자입니다. 복원 여부를 확인하세요.`가 보였고 버튼은 `보관·복원` 폼으로 갔다. 보관 탭 목록 행의 `다음 할 일` 칸은 그대로 `—`였다.
  - 1회차의 순회 스크립트 63가지(가로 넘침, 움직임, 키보드, 패널 안 Tab·Shift+Tab 한 바퀴, Esc, 성공·실패·겹친 이동)와 패널 안 작업 23가지(배경막·닫기 버튼·Esc로 닫기, 패널 안 운영 폼)를 다시 돌려 모두 통과했고 콘솔 오류는 없었다. CSS를 바꾸지 않아 측정 비교표와 글자 크기 스크립트는 다시 돌리지 않았다.
  - 알려 둘 것 1: 상세가 종료 단계도 포함해 물으므로, 열린 후속 업무뿐 아니라 `getApplicantWork`가 종료 지원자에게 돌려주는 다른 할 일(보관된 지원자의 `보관 기록 확인`, 입사 예정인 최종합격자의 `입사 확인` 등)도 `origin/dev`처럼 상세에 다시 보인다(`보관 기록 확인`은 위에서 브라우저로 확인했고 나머지는 코드로 읽었다). 보관 탭 목록의 `다음 할 일` 칸은 지시대로 바꾸지 않아, 보관된 종료 지원자는 목록에서 `—`이고 상세에서 `보관 기록 확인`이다. `origin/dev`가 남은 일이 없는 종료 지원자에게 보이던 `지원 기록 확인`은 이 PR의 `9a7df85`가 없앤 것이고 이번에 되살리지 않았다(지적과 지시가 열린 업무가 있는 경우다).
  - 알려 둘 것 2: 종료된 지원자의 기한은 날짜만 보인다(지났으면 지연 색). `getApplicantWorkLine`이 `· N일 지연`·`오늘 마감`을 채용이 진행 중인 지원자에게만 붙이기 때문이고, 보류·보관된 지원자의 상세와 `오늘 할 일` 탭(`TodayView.tsx:42`)이 같은 규칙이다(코드로 읽었다). `origin/dev`의 상세는 기한이 있으면 늘 붙였다(`origin/dev`의 `ApplicantDetail.tsx:222`, 코드로 읽었다). 지적이 다음 할 일과 버튼이라 이 표시는 바꾸지 않았다.
  - 확인하지 않은 것(`미검증`): `origin/dev`를 실행해 나란히 비교하는 것(리뷰어가 했다), 실제 기기와 터치 조작, Safari·Firefox, 스크린리더 낭독, 1,000건 모드, 배포 화면.
  - 이번 `npm run lint`·`npm run test`·`npm run build`, 프롬프트 계약 테스트, `git diff --check` 결과는 PR 본문에 적는다. 사용자 수동 검증은 위에 적은 대로 대기다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(board-visual-system): 지원자 탭을 시안 6의 시각 체계·포지션 띠·카드 안 단계 이동·상세 패널 틀로 다시 구현

  - 글자·간격·높이·모서리·색·그림자·움직임을 토큰으로 정하고 Pretendard를 넣어, 제각각이던 간격·글자·색을 한 체계로 맞춤
  - 포지션 띠와 카드에 팀, 목표 대비 합격 수, 지금 할 일과 기한을 두어 어느 포지션의 전형이고 무엇이 급한지 설명 문장 없이 보이게 함
  - 카드에서 단계를 골라 옮기되 상세 패널과 같은 이동 경로를 써서 확인 창·중복 방지·해당 지원자만 롤백하는 규칙을 그대로 지킴
  - 상세 패널을 800px 두 단, 접힌 기록, 바닥의 이동 줄로 바꾸고 포커스가 패널 밖으로 나가지 않게 함
  - 1차 리뷰 지적(Space로 행 열기, 같은 이름 행의 ID 설명, 저장 중 투명도, 옛 ?role= 주소, 확인 창 문구)을 반영
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(board-visual-system): 오늘 마감 판정, 좁은 화면의 검색 결과 단계와 건수 0, 알림 글자 크기를 수정

  - 가장 오래된 열린 기한이 오늘이면 띠와 급한 것만이 오늘로 보게 해, 면접이 뒤 날짜인 지원자가 급한 것만에서 빠지던 문제를 고침
  - 760px 미만에서 이름 검색 결과가 다른 단계에만 있으면 그 단계를 보여, 결과가 있는데도 없음으로 보이던 문제를 고침
  - 단계 탭이 건수 0도 적게 하고 이동 결과 알림 글자를 13px에서 14px 토큰으로 맞춤
  - 독립 리뷰 2회차의 지적 네 건과 처리, 받아들이지 않은 세 건과 그 이유를 기록
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속 2):

  ```text
  fix(board-visual-system): 알림 글자가 낱말 가운데에서 끊기지 않게 하고 줄 높이를 20px로 맞춤

  - 글자를 14px로 올린 뒤 1280px 실패 알림이 낱말 가운데에서 줄이 바뀌던 것을 낱말 사이에서 바뀌게 함
  - 알림 제목의 줄 높이를 Sonner 기본 21px에서 14px 단계의 20px로 맞춤
  - 독립 리뷰 2회차 기록에 이 후속의 변경과 측정값을 더함
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속 3):

  ```text
  fix(board-visual-system): 종료된 지원자의 상세에 남은 할 일을 다시 보이고, 주소로 연 상세에서도 알림이 패널 위에 뜨게 수정

  - 불합격·최종합격 지원자에게 열린 업무가 있으면 상세의 다음 할 일에 그 업무와 바로가기 버튼이 다시 보이게 함(카드·목록·급한 것만은 그대로)
  - 주소나 새로고침으로 연 상세에서도 알림 자리가 패널 안으로 옮겨지게 해, 실패 알림이 모달 패널 뒤에 가려지던 문제를 고침
  - 독립 리뷰 3회차의 두 지적과 처리, 2회차 기록에 잘못 적은 판단의 정정을 기록
  ```

- 해시: 최종 동기화 대기

## [detail-profile] 상세 패널의 사람 정보 상자, 한 목록으로 합친 기록과 메모 입력, 다른 작업 메뉴

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 1~13번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- 불만 표현 1건은 사용자 확인 전까지 옮기지 않음. 에픽 #36에 따르면 1번 앞에 사용자의 불만 표현이 한 건 더 있었고, 옮길지는 사용자가 정한다.

### 프롬프트 1 — 최초 요청

```text
목록이 길고, 화면 카드가 열리는 억지 UI/UX. 색상. 전부.
```

### 프롬프트 2 — 진행 지시

조율 세션이 재설계 시안을 보여 주고 "이 시안 방향으로 보드·상세 화면부터 실제 앱에 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 3 — 상세 내용 점검 요청

#37 구현 중인 화면의 전후 스크린샷을 본 뒤 사용자가 한 말이다.

```text
상세 카드의 표나 입력 자체가 실제 ATS 쓰는 채용담당자에게 필요한 내용이 맞는지 확인이 필요해. 정말 필요한 건 없고, 불필요한 건 있는 거 아닌지.
```

### 프롬프트 4 — 진행 지시

조율 세션이 점검 결과와 다섯 가지 정리안을 보여 주고 "#37 다음 이슈로 진행할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 5 — 첫 구현 화면을 본 뒤

PR #40의 화면을 본 뒤 사용자가 한 말이다.

```text
보드, 목록, 지원자 정보를 불러오지 못했습니다 등 텍스트 UI가 쓸데없이 너무 많잖아.
```

### 프롬프트 6

```text
정말 UI/UX 전략을 따르는 화면이 맞냐???
```

### 프롬프트 7

```text
개선점 제안만 하고 #40은 아직 머지하지 말고 둬.
```

### 프롬프트 8 — 시안 3

조율 세션이 고친 시안 3을 보여 주자 사용자가 답한 문장이다.

```text
왼쪽에 치우쳐져 있고 문장 나열이 너무 많고 어떤 직무로 어떤 팀의 TO에 맞아서 서류,면접 보고 있고 이런 게 안 보이고, 어떤 게 직무 요건이랑 맞다는 건지도 안 보이고 문장들은 다 slop 느껴지고.. 가관임
```

### 프롬프트 9 — 시안 4

시안 4를 보여 주자 사용자가 답한 문장이다.

```text
제안 더 있어? Astra랑 토론해와봐
```

### 프롬프트 10 — 두 질문에 대한 답

조율 세션이 "평가하는 사람과 단계를 옮기는 사람이 같은가", "목표 인원 대비 무엇을 세는가"를 묻자 사용자가 답한 두 문장이다.

```text
같다고 두고, 추천대로
```

```text
ㄱㄱ
```

### 프롬프트 11 — 시안 5

시안 5를 보여 주자 사용자가 답한 문장이다.

```text
방향은 좋은데 여전히 UIUX 구린 건 어떡할 거니. 레퍼런스도 안 찾아오면서 gap도 폰트 체계도 뒤죽박죽. 색깔도 여전히 구리고.
```

### 프롬프트 12 — 시안 6 확정

조율 세션이 레퍼런스와 체계 표, 시안 6을 보여 주고 "이 체계(Pretendard + indigo)로 확정하고 구현으로 넘길까요?"라고 묻자 사용자가 답한 문장이다.

```text
확정하고 구현
```

### 프롬프트 13 — PR #40 머지 지시

조율 세션이 구현 화면의 전후 스크린샷 10장과 리뷰 결과를 보여 주고 "화면이 괜찮으면 PR #40을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/41 (에픽 #36)의 첫 범위 `detail-profile`. 상세 패널의 내용을 시안 6의 상세 화면에 맞춘다. 시안과 이슈 본문이 다르면 본문을 따르고, 패널의 틀과 토큰은 #37 그대로다.
- 오른쪽 상자: 맨 위에 `이력서`·`포트폴리오` 링크, 아래에 `경력`·`기술`·`희망 연봉`·`입사 가능`·`지원 경로`·`담당`. 머리 줄과 겹치는 줄(포지션·지원일·마감일·지원 상태·이메일·연락처)과 `단계 수정` 버튼, `포지션별 전형 기준`을 뺀다.
- 기록: 지원·단계 이동·불합격 사유·메모·연락을 날짜 내림차순 한 목록(`기록 N`, N은 줄 수)으로 보이고, 그 아래에 메모 입력 한 줄과 `연락 기록`을 둔다.
- `⋯`(다른 작업): 떠 있는 메뉴로 바꾼다. 항목은 모든 단계에서 같은 일곱 개이고, 고르면 그 폼 하나만 왼쪽 단 아래에 열린다. `단계 수정`은 이름이 `단계 정정`으로 바뀌어 이 메뉴에 들어간다.
- 모델과 시드: 지원자에 현 직장·희망 연봉·입사 가능 시기를 더하고, 시드의 모든 지원자에게 사람 정보와 이력서 링크를 넣는다. 팀 이름을 한글로 바꾸고 저장 키 버전을 올린다.
- 이 범위 앞에 `test(stage-move)` 커밋 하나를 둔다(이슈가 이름을 든 테스트 한 건의 제한 시간).

### AI 출력 요지

- 모델(`applicant.types.ts`): `Applicant`에 `currentCompany?`(현 직장), `desiredSalary?`(만 원 단위 숫자), `availableFrom?`(날짜)를 더했다.
- 시드(`seedApplicants.ts`): 직무마다 회사 다섯 곳과 기술 묶음(2~4개)을 두고 지원자마다 돌려 가며 넣는다. 지원 경로는 `직접 지원`·`채용 플랫폼`·`직원 추천`·`헤드헌터`이고 `헤드헌터`는 경력 5년 이상에게만 준다. 희망 연봉은 직무 기준액에 경력 1년마다 600만 원을 더한 값, 입사 가능 시기는 오늘부터 2~7주 뒤다. 이력서 링크는 모두에게, 포트폴리오 링크는 프론트엔드 개발자와 프로덕트 디자이너에게만 있고 주소는 `https://example.com/...`이다. 팀 이름은 `웹플랫폼팀`·`플랫폼팀`·`디자인팀`·`제품팀`·`데이터팀`·`품질팀`이다. 한 줄 메모이던 `note`는 비우고 그 내용을 작성자(담당자)와 날짜(마지막 이력의 날짜)가 있는 `notes[]`로 옮겼다. 첫 이력의 이름은 `지원 · {지원 경로}`이다. 서류검토 단계의 시드 메모 두 개는 직무와 무관하게 읽히도록 `이력서 확인 완료`·`경력 기술서 추가로 받음`으로 바꿨다(전에는 `포트폴리오 확인 완료`·`과제 전형 결과 양호`).
- 저장 키: `STORAGE_VERSION`을 `v2`에서 `v3`으로 올렸다. 지원자·포지션 저장 키와 폼 임시 저장 키가 함께 바뀐다. `README.md`, `docs/TECH_SPEC.md`, `docs/LOCAL_BROWSER_TESTING.md`의 키 이름을 맞췄다.
- 오른쪽 상자(`ApplicantDetail.tsx`): 위에 `이력서`·`포트폴리오` 링크(새 탭, 값이 없으면 링크 없음), 아래에 `경력`(`N년 · 현 직장`)·`기술`(` · `로 이음)·`희망 연봉`(`3,600만 원`)·`입사 가능`(`2027.01.06`)·`지원 경로`·`담당`. 값이 없는 줄은 없다. 포지션·지원일·마감일·지원 상태·이메일·연락처 줄, `단계 수정` 버튼, `포지션별 전형 기준`을 뺐다. 진행이 아닌 지원 상태(`보류`·`철회`·`오퍼 거절`, `보관됨`, 사유)는 전형 줄 아래 한 줄로 보인다. `이 지원자의 다른 지원`은 같은 사람의 다른 지원이 있을 때만 상자 아래에 있다.
- 기록: 새 순수 함수 `getRecordRows`(`applicantSelectors.ts`)가 이력·메모·연락을 한 목록으로 합친다. 최근 것이 위이고, 같은 시각이면 나중에 쓴 것이 위다. 줄은 `MM.DD` · 내용 · 작성자다. 이력 줄은 저장된 이름에 불합격 사유·메모·변경 사유를 ` · `로 잇고, 메모는 `메모 · {내용}`, 연락은 `{채널} · {예정|실행 완료} · {내용} · 응답 {값|대기}`다. 접힌 제목은 `기록 N`이고 N은 이 목록의 줄 수다. 목록 아래에 메모 입력 한 줄(`메모`, `추가`)이 있다. 저장 경로는 `담당 업무 편집 → 새 메모`와 같은 `work` 작업이고, 실패하면 입력한 글자가 남고 그 아래에 오류가 보인다. `연락 기록` 폼은 모든 단계에서 이 접힌 영역 안에 있다. 오퍼·입사·후속 업무의 저장된 기록 줄은 이 범위에서는 아직 여기에 남아 있다(`stage-fit-detail`에서 단계 블록으로 옮긴다).
- 메모만 남긴 저장은 이력에 `담당자·업무 변경`을 더하지 않는다(`operations.ts`). 메모가 그 자체로 기록 한 줄이어서 두 줄이 되지 않게 했다. 담당자·기한·다음 업무가 하나라도 바뀌면 전처럼 남는다.
- `⋯` 메뉴: 필터와 같은 떠 있는 상자를 `⋯` 버튼의 오른쪽 끝에 맞춰 띄운다(폭 160, 안쪽 여백 4, 테두리 없는 왼쪽 정렬 버튼). 항목은 `지원 정보 편집`·`포지션 배정 변경`·`담당 업무 편집`·`지원 상태 관리`·`단계 정정`·`보관·복원`·`지원 건 삭제`다. 고르면 메뉴가 닫히고 그 폼 하나만 왼쪽 단 맨 아래에 열리며 첫 입력으로 포커스가 간다. 다른 항목을 고르면 앞의 폼은 닫힌다. Esc와 바깥 누름은 메뉴만 닫고 포커스를 `⋯`로 돌린다. `단계 정정`은 예전 `단계 수정` 버튼과 같은 확인 창을 연다. 폼은 닫혀 있어도 화면에 남겨 두고 숨기기만 한다(임시 저장과 저장 중인 요청이 끊기지 않게).
- `지원 정보 편집` 폼에 `현 직장`·`희망 연봉`·`입사 가능 시기` 입력을 더했다. 비워 저장하면 그 값이 지워진다. 희망 연봉은 0 이상의 정수, 입사 가능 시기는 날짜여야 하고 어긋나면 기존 문구 `입력을 확인해 주세요.`로 막는다.
- 이 범위에서 바꾸지 않은 것: 왼쪽 단의 `다음 할 일`·`평가`·`일정`과 평가 폼(점수·코멘트), 바닥의 이동 줄. 그 단계의 작업 폼(`평가 계획·재평가`·`과제 관리`·`면접 일정 관리`·`오퍼 관리`·`입사 관리`·`후속 업무 관리`)은 전처럼 왼쪽 단에 접힌 채 있다. 이 둘은 뒤의 두 범위에서 바뀐다.
- 움직임: 메뉴는 필터 상자와 같은 `pop`(160ms)으로 뜨고, 패널에서 열리는 폼도 같은 움직임으로 나타난다. `transform`과 `opacity`만 쓰고 움직임 줄이기 설정에서는 꺼진다(#37의 전역 규칙).
- 지운 것: 패널 본문의 `다른 작업` 펼침 버튼과 그 묶음(`ApplicantOperations.tsx`), 이력 목록과 메모 목록의 옛 CSS(`.timeline*`, `.note`).
- 테스트: 순수 함수 `getRecordRows`, 지원 정보 편집의 세 필드(저장·비움·그대로 둠·잘못된 값), 메모만 남긴 저장, 시드의 사람 정보(30건과 1,000건)에 테스트를 더했다. 패널 테스트는 메뉴(모든 단계의 일곱 항목, 고른 폼 하나만 열림, Esc·바깥 누름과 포커스 복귀, `단계 정정`), 오른쪽 상자의 줄과 링크, 전형 줄 아래 지원 상태, 메모 추가와 실패, 모든 단계의 `연락 기록` 자리를 본다. 예전 `다른 작업` 묶음·`단계 수정` 버튼·`이력` 제목·영문 팀 이름·`v2` 키에 기대던 단언은 새 구조에 맞게 고쳤다. 이동·롤백·중복 방지 단언은 바꾸지 않았다.

### 리뷰 / 검증

- 아래 명령은 모두 이 worktree에서 내가 실행했고 Node v24.18.0이다.
- 앞선 커밋 `test(stage-move)`(`10ee1d4`): `src/App.test.tsx`의 `allows page navigation while pending, blocks the same ID, and rolls back only A after B succeeds on another page`에 제한 시간 15초를 줬다. 이슈가 이름을 든 한 건이고 단언은 바꾸지 않았다. 처음 만든 커밋(`0ff5c44`)의 메시지에 제목과 본문 사이 빈 줄이 빠져 있어, 조율 세션의 승인을 받고 푸시 전에 메시지만 한 번 고쳤다(파일 변경 없음).
- 그 커밋의 검증: `npm run lint` 종료 코드 0. `npm run test`는 직전 1분 load average 7.70에서 종료 코드 1이었다(425개 중 1개 실패. `ApplicantBoard.test.tsx > moves a card optimistically from its detail, keeps it after success, and returns focus to it`가 5000ms 시간 초과. 이슈가 이름을 든 테스트가 아니어서 제한 시간을 올리지 않았다). `npm run test -- --maxWorkers=1`은 11.54에서 종료 코드 0, 24파일 425개 통과(119.31초). `npm run build` 종료 코드 0.
- 이 범위의 `npm run lint`: 종료 코드 0.
- 이 범위의 `npm run test`: 마지막 코드 변경 뒤 종료 코드 0, 24파일 437개 통과(47.48초). 실행 직전 `uptime`의 1분 load average는 21.40.
- 그 앞의 실행 한 번은 실패했다. 1분 load average 94.73에서 종료 코드 1, 436개 중 3개가 5000ms 시간 초과였다(값 불일치 없음): `App.workflow.test.tsx`의 `Form sync R4`·`Form sync R6`과, 내가 쓴 `ApplicantDetail.test.tsx`의 메뉴 테스트. 그때 다른 작업이 이 기기의 CPU를 쓰고 있었다(1분 load average가 이어서 112, 141, 356까지 올랐다). 이 실행에는 `--maxWorkers=1` 재실행을 하지 않았다. 내 메뉴 테스트가 다섯 단계를 돌며 역할 조회를 많이 해 무거웠으므로 둘로 나누고 조회를 줄인 뒤, 위의 실행으로 다시 확인했다. 어떤 테스트의 제한 시간도 올리지 않았다.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`: 5개 통과(이 기록을 쓰기 전에 실행). `git diff --check`의 결과는 PR 본문에 적는다.
- 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 김민지 서류검토 패널, 1280px와 375px):
  - 오른쪽 상자: 링크 글자 14px / 500 / `rgb(67, 56, 202)`, 링크 사이 16px, 링크 줄 아래 16px, 라벨 칸 72px, 줄 간격 8px, 칸 간격 12px. 상자는 안쪽 여백 16px, 선 `rgb(228, 228, 231)`, 모서리 10px, 바탕 `rgb(250, 250, 250)`이다.
  - 기록: 줄의 칸이 40px / 나머지 / 작성자 폭, 칸 간격 12px, 줄 간격 8px이고 날짜와 작성자의 색이 `rgb(113, 113, 122)`다. 메모 입력과 `추가` 버튼의 높이는 32px, 간격은 8px이다.
  - 메뉴: 상자 폭 160px, 안쪽 여백 4px, 항목 일곱 개(높이 32px, 테두리 0, 글자 14px / 400)이고 상자의 오른쪽 끝이 `⋯` 버튼의 오른쪽 끝과 같다(1205px).
  - 두 폭 모두 문서와 패널의 `scrollWidth`가 `clientWidth`를 넘지 않았다(메뉴 열림, 폼 열림, 기록 펼침).
  - 조작(1280px, 13가지 통과): 메뉴가 일곱 항목으로 열림, Tab으로 첫 항목에 들어감, Esc가 메뉴만 닫고 포커스가 `⋯`로 감, 바깥 누름도 같음, Enter와 Tab으로 `담당 업무 편집`을 골라 그 폼 안으로 포커스가 감, 이어 고른 `지원 정보 편집`만 남고 앞의 폼은 닫힘, 현 직장과 희망 연봉을 바꿔 저장하자 오른쪽 상자가 `1년 · 파도소프트`·`4,200만 원`으로 바뀜, 메모를 넣자 목록 맨 위에 `12.23 | 메모 · 퇴사 가능일 1.15 | 김하나`가 생기고 `기록 4`가 `기록 5`로 바뀌며 입력이 비워짐, 콘솔 오류 없음.
- 브라우저에서 찾아 고친 것: (1) 메뉴가 `⋯` 버튼이 아니라 머리 줄의 오른쪽 끝에 떴다. 머리 줄의 첫 칸을 넓히는 규칙이 메뉴를 감싼 칸에도 걸려 그 칸이 늘어났기 때문이다. 규칙을 첫 칸에만 걸리게 고쳤고 다시 재서 위 값(1205px)을 확인했다. (2) `기술` 값이 낱말 가운데에서 줄이 바뀌었다(`웹 접` / `근성`). 오른쪽 상자의 값과 기록 줄에 `word-break: keep-all`을 더해 낱말 사이에서 바뀌게 했다. (3) 메뉴 항목에 투명한 1px 테두리가 남아 있어 0으로 했다.
- 이 커밋 시점의 화면으로는 하지 않은 것(`미검증`): 시안과의 측정 비교표, 글자 크기·굵기 수집, 모든 패널 상태의 가로 넘침, 키보드 한 바퀴와 포커스 가둠, 움직임 줄이기 설정, 실패율 1 서버의 롤백, 전후 스크린샷. 세 범위가 모두 들어간 화면으로 하고 결과를 `[stage-fit-detail]` 절에 적는다. 실제 기기와 터치 조작, Safari·Firefox, 스크린리더 낭독, 1,000건 모드, 배포 화면도 확인하지 않았다.
- 1차 리뷰 후속 1 — 메뉴와 작업 폼(`fix(detail-profile)` 커밋): 리뷰가 찾은 두 가지를 고쳤다.
  - 메뉴: 메뉴를 연 채 Tab으로 메뉴를 벗어난 뒤 Escape를 누르면 `aria-expanded`가 true인 채 패널이 닫혔다. 이제 메뉴가 열려 있으면 포커스가 어디에 있든 Escape가 메뉴만 닫고 포커스를 `⋯` 버튼으로 돌려주며, 포커스가 메뉴 밖의 다른 조작 요소로 가면(Tab, Shift+Tab, 클릭) 메뉴가 닫힌다. 다른 조작 요소를 눌러 닫은 경우 포커스는 누른 곳에 남는다(바꾸지 않은 동작이고 테스트에 단언을 더했다).
  - 작업 폼: `연락 기록`이 "한 번에 폼 하나" 규칙에서 빠져 있어 `지원 정보 편집`과 함께 열렸다. 이제 `연락 기록`을 펼치면 열려 있던 작업 폼이 닫히고, 다른 작업 폼을 열면 `연락 기록`이 접힌다. 닫힌 폼은 화면에서만 숨겨져 쓰던 내용이 남는다.
  - 테스트: `ApplicantDetail.test.tsx`에 `review 1:`로 시작하는 두 건을 더했다. `ApplicantDetail.tsx`만 고치기 전 내용으로 되돌리고 `npx vitest run src/features/recruitment-board/components/ApplicantDetail.test.tsx -t "review 1"`을 실행해 두 건 모두 실패하는 것을 확인한 뒤 되돌렸다(메뉴: Escape 뒤에도 `aria-expanded`가 `true`, 폼: `expected [ '지원 정보 편집', '연락 기록' ] to deeply equal [ '연락 기록' ]`).
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 1분 load average 5.37에서 `npm run test` 종료 코드 0, 24파일 471개 통과(41.29초). 그 앞의 구현은 React의 캡처 단계 속성(`onToggleCapture`)을 썼는데, 테스트는 통과했지만 `npm run build`가 타입 오류(TS2322)로 종료 코드 2였다. 폼의 `<details>`에 `onToggle`을 달아 패널에 알리는 방식으로 바꾸고 위 세 명령을 다시 실행했다.
  - 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 고민재 서류검토 패널, 1280px와 375px에서 같은 결과): 메뉴를 열고 Tab을 아홉 번 누르면 여덟 항목을 지나 `상세 패널 닫기`에 닿고, 그때 `aria-expanded`가 false이며 메뉴가 없다(열 위치 모두에서 `aria-expanded`와 메뉴 유무가 같음). 포커스가 `⋯` 버튼, 메뉴 항목, 패널 자체에 있을 때 Escape는 메뉴만 닫고 포커스가 `⋯`로 갔으며 패널은 열려 있었다. Shift+Tab으로 `전화` 링크에 가면 닫힌다. 근거 입력을 누르면 닫히고 포커스가 그 입력에 남으며, `기록` 제목을 누르면 닫히고 기록이 펼쳐지고, 이름 글자를 누르면 닫히고 포커스가 `⋯`로 돌아온다. `지원 정보 편집`을 연 뒤 `기록`의 `연락 기록`을 펼치면 보이는 폼이 `서류검토 피드백`과 `연락 기록`뿐이고, 메뉴에서 `담당 업무 편집`을 고르면 `연락 기록`이 접힌다. 두 폼에 쓰던 값(`초안 회사`, `전화`)은 다시 열었을 때 남아 있었다. 문서와 패널의 가로 넘침 0, 콘솔 오류 0.
  - 하지 않은 것(`미검증`): Safari·Firefox. 버튼을 눌러도 포커스가 버튼으로 가지 않는 브라우저에서 메뉴 항목 클릭이 먹는지는 확인하지 못했다(포커스가 패널 자체로 가는 경우는 메뉴를 닫지 않게 했다).
- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(detail-profile): 상세 패널에 사람 정보 상자, 한 목록으로 합친 기록과 메모 입력, 다른 작업 메뉴를 넣음

  - 오른쪽 상자를 이력서·포트폴리오 링크와 경력·기술·희망 연봉·입사 가능·지원 경로·담당으로 바꾸고 머리 줄과 겹치는 줄을 빼, 사람을 판단하는 정보가 먼저 보이게 함
  - 이력·메모·연락을 날짜순 한 목록(기록 N)으로 합치고 그 아래에서 메모를 바로 남기게 함
  - ⋯를 떠 있는 메뉴로 바꿔 일곱 작업을 어느 단계에서나 열고, 고른 폼 하나만 왼쪽 단 아래에 열리게 함
  - 시드에 현 직장·기술·지원 경로·이력서 링크·희망 연봉·입사 가능 시기와 한글 팀 이름을 넣고 저장 키를 v3으로 올림
  ```

- 해시: 최종 동기화 대기

## [requirement-judgement] 평가를 점수에서 요건별 판정과 평가 결과로: 포지션 요건, 요건 블록, 평가 폼

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 가운데 이 범위(직무 요건과 평가)를 정한 3·4·8·10·12번의 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호이고, 1~13번 전체는 `[detail-profile]` 절에 있다.
- 불만 표현 1건은 사용자 확인 전까지 옮기지 않음. 에픽 #36에 따르면 1번 앞에 사용자의 불만 표현이 한 건 더 있었고, 옮길지는 사용자가 정한다.

### 프롬프트 3 — 상세 내용 점검 요청

#37 구현 중인 화면의 전후 스크린샷을 본 뒤 사용자가 한 말이다.

```text
상세 카드의 표나 입력 자체가 실제 ATS 쓰는 채용담당자에게 필요한 내용이 맞는지 확인이 필요해. 정말 필요한 건 없고, 불필요한 건 있는 거 아닌지.
```

### 프롬프트 4 — 진행 지시

조율 세션이 점검 결과와 다섯 가지 정리안을 보여 주고 "#37 다음 이슈로 진행할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 8 — 시안 3

조율 세션이 고친 시안 3을 보여 주자 사용자가 답한 문장이다.

```text
왼쪽에 치우쳐져 있고 문장 나열이 너무 많고 어떤 직무로 어떤 팀의 TO에 맞아서 서류,면접 보고 있고 이런 게 안 보이고, 어떤 게 직무 요건이랑 맞다는 건지도 안 보이고 문장들은 다 slop 느껴지고.. 가관임
```

### 프롬프트 10 — 두 질문에 대한 답

조율 세션이 "평가하는 사람과 단계를 옮기는 사람이 같은가", "목표 인원 대비 무엇을 세는가"를 묻자 사용자가 답한 두 문장이다.

```text
같다고 두고, 추천대로
```

```text
ㄱㄱ
```

### 프롬프트 12 — 시안 6 확정

조율 세션이 레퍼런스와 체계 표, 시안 6을 보여 주고 "이 체계(Pretendard + indigo)로 확정하고 구현으로 넘길까요?"라고 묻자 사용자가 답한 문장이다.

```text
확정하고 구현
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/41 (에픽 #36)의 둘째 범위 `requirement-judgement`. 평가를 0~100점과 코멘트에서 포지션 요건별 판정과 평가 결과로 바꾼다.
- 모델: 포지션에 필수·우대 요건을 두고 평가 기준(`evaluationCriteria`)을 없앤다. 평가에서 점수·코멘트·기준별 점수를 없애고 요건별 판정(충족·미충족·미확인)과 근거, 평가 결과(합격·보류·불합격), 보류일 때 다음에 확인할 것을 둔다. 평가자는 현재 작업자다.
- 처우협의에는 평가를 두지 않는다(`FINAL` 평가와 그 단계의 "평가 미완료" 경고를 없앤다).
- 화면: 모든 단계의 왼쪽 단에 요건별 최신 판정을 읽는 블록을 두고, 평가 폼을 요건마다 라디오 세 개와 근거 입력, 평가 결과 라디오와 `평가 저장`으로 바꾼다. 지난 전형의 판정과 근거가 미리 채워진다.
- 시드와 모의 API, 포지션 편집 폼(`필수 요건`·`우대 요건`), `docs/PRD.md`·`docs/decision-log.md`·`DECISIONS.md`를 이 규칙에 맞춘다.

### AI 출력 요지

- 모델(`applicant.types.ts`): `Position.requirements?: { must; nice }`를 더하고 `evaluationCriteria`를 없앴다. `ApplicantEvaluation`에서 `score`·`comment`·`criteriaScores`를 없애고 `judgements`(요건·판정·근거), `result`(`PASS`·`HOLD`·`FAIL`), `nextCheck`를 더했다. 정정 이력(`revisions`)도 같은 값을 담는다. 평가 유형에서 `FINAL`을 없앴다.
- 규칙(`operations.ts`, `stages.ts`): 순수 함수 `getRequirements`가 포지션 요건을 읽는다(앞뒤 공백과 빈 줄, 겹친 이름을 빼고, 필수와 우대에 같은 이름이 있으면 필수로 둔다). `isValidEvaluation`은 평가 결과가 셋 중 하나인지, 요건마다 판정이 한 번씩인지(요건이 없으면 빈 배열), 보류면 다음에 확인할 것이 있는지를 본다. 처우협의는 평가 유형이 없어 그 단계로 들어갈 때 평가를 만들지 않고, 처우협의에서 최종합격으로 갈 때 "현재 전형 평가가 완료되지 않았습니다." 경고가 나오지 않는다. 제출된 평가를 고치면 사유가 필요한 규칙은 그대로다.
- 기록 줄: 평가를 저장하면 이력에 `서류검토 피드백 작성 · 보류 · 과제 결과 확인`처럼 평가 결과와 다음에 확인할 것이 붙는다. 정정은 `서류검토 피드백 수정 · 합격`이고 사유가 함께 남는다.
- 모의 API(`handlers.ts`, `mockDb.ts`): 평가 저장 요청을 지원자 포지션의 요건에 대어 `isValidEvaluation`으로 확인하고, 어긋나면 기존 문구 `피드백 입력이 올바르지 않습니다.`로 400을 돌려준다. 점수·코멘트 검증은 없앴다. 포지션 저장은 요건을 `getRequirements`로 정리해 넣는다.
- 요건별 최신 판정: 순수 함수 `getLatestJudgements`(`applicantSelectors.ts`)가 제출된 평가를 제출 시각순으로 훑어 요건마다 가장 나중의 판정과 그 전형을 돌려준다.
- 요건 블록(`RequirementList.tsx`, 새 파일): 제목 `요건` 아래 `필수` 묶음과 접을 수 있는 `우대 {n}` 묶음(펼쳐 둠). 한 줄은 요건 이름 · 판정(`서류 · 충족`처럼 전형과 판정, 아이콘) · 근거다. 평가가 없는 요건은 `—`이고 접근 이름은 `미평가`다. 760px 미만에서는 근거가 다음 줄로 내려간다. 모든 단계에서 보인다.
- 평가 폼(`FeedbackForm.tsx`, 다시 씀): 머리 줄 `충족 · 미충족 · 미확인 · 근거`, 요건마다 이름과 라디오 세 개(각 줄이 `radiogroup`, 접근 이름은 요건 이름), `근거` 입력. `우대 {n}`은 접어 둔다. 지난 판정이 있는 요건은 이름 옆에 그 전형(`서류`·`면접`)이 작게 붙고 판정과 근거가 미리 채워진다. 아래에 평가 결과 라디오(`합격`·`보류`·`불합격`, `radiogroup` 접근 이름 `평가 결과`, 필수)와 `평가 저장`이 있고, `보류`를 고르면 필수 입력 `다음에 확인할 것`이 그 왼쪽에 나온다. 평가 결과가 없거나 보류인데 다음에 확인할 것이 비면 저장하지 않는다. 점수·코멘트·기준별 점수·평가자 선택은 없다. 임시 저장(`feedbackDraftKey`)과 복원은 새 값으로 그대로 동작한다.
- 내가 정한 것: (1) 폼에서 고르지 않은 요건은 `미확인`으로 저장한다(요건마다 판정이 한 번씩 있어야 한다는 규칙을 지키면서, 저장을 막는 것은 평가 결과와 보류의 확인할 것뿐이게). (2) 제출된 이 단계 평가는 요건 블록 아래 `평가 수정` 버튼으로 다시 열고, 기존 규칙대로 `수정 사유`가 필수다. (3) 예전 폼의 안내 문장 `작성 중인 내용은 자동 저장됩니다.`는 새 폼에 두지 않았다. (4) 다음 할 일의 평가 안내 문장에서 평가자·점수·코멘트 언급을 빼 `현재 전형의 평가를 작성해 주세요.`로 줄였다.
- 평가자: 폼에 평가자 선택이 없고, 저장 요청의 `reviewer`는 머리말에서 고른 현재 작업자다(`ApplicantDetail.tsx`).
- 포지션 편집 폼(`RecruitmentManagement.tsx`): 평가 기준 입력을 `필수 요건`·`우대 요건`(한 줄에 하나)으로 바꿨다.
- 시드(`seedApplicants.ts`): 여섯 포지션에 필수 3개와 우대 1~2개를 넣었다. 제출된 서류·면접 평가에 요건별 판정과 평가 결과가 있다. 서류 평가는 이력서만 본다(경력 연수가 모자라면 `미충족`과 `경력 N년`, 기술이 이력서에 있으면 `충족`과 `이력서 · {기술}`, 없으면 `미확인`). 면접 평가는 미확인으로 남은 필수 요건을 `면접 확인`으로 채운다. 다음 단계로 넘어간 평가는 합격, 서류나 면접에서 떨어진 지원자의 그 단계 평가는 불합격이고 미충족인 필수 요건이 하나는 있다. 처우협의 평가와 점수·코멘트는 없다. 서류를 통과한 지원자의 경력 연수는 그 직무의 경력 요건 이상이 되게 올렸다(합격 평가에 미충족인 경력 요건이 없도록).
- 시드에서 내가 정한 것: 처우협의에서 불합격한 지원자의 마지막 평가(면접)는 합격으로 뒀다. 그 단계에는 평가가 없고, 면접을 통과해 처우협의까지 간 사람이기 때문이다. 이슈의 "불합격자의 마지막 평가는 FAIL"과 "다음 단계로 넘어간 사람의 지난 평가는 PASS"가 이 경우에 겹친다.
- 문서: `docs/PRD.md`(상세 표시 정보, FR-12, 데이터 표)와 `docs/decision-log.md`(D-015, D-021의 G17)의 점수 규칙을 요건별 판정과 평가 결과로 고쳤다. `DECISIONS.md`에 6번 절을 더해 이슈가 든 네 가지를 적었다.
- 지운 것: 점수 입력, 기준별 점수, 평가자 선택, 폼 안의 `평가 수정` 전환, 패널의 옛 평가 목록(`N점`, `작성 필요`, 이전 단계 기록)과 그 CSS(`.evaluationList` 등), `getEvaluationCriteria`·`getCriteriaScoreIssue`, `FINAL` 평가 유형과 이름표.
- 움직임: 라디오 상자는 누를 때 살짝 줄고 색이 160ms로 바뀐다. 요건 블록과 평가 폼, 펼친 우대 줄, `다음에 확인할 것` 입력은 옅게 나타난다. `transform`과 `opacity`만 쓰고 움직임 줄이기 설정에서는 꺼진다(#37의 전역 규칙).
- 이 범위에서 바꾸지 않은 것: 왼쪽 단의 `다음 할 일`·`일정` 구역과 바닥의 이동 줄, 단계별 작업 폼의 자리. 평가 결과 라디오와 `평가 저장`은 이 범위에서는 폼 맨 아래에 있고, 바닥 줄로 옮기는 것과 평가 뒤 단계 선택이 골라지는 것은 `stage-fit-detail`에서 한다. `요건` 제목은 이 범위에서는 다른 구역 제목과 같은 크기(16/24)다.
- 테스트: 순수 함수 `getRequirements`·`isValidEvaluation`·`getLatestJudgements`, 평가 저장과 정정 이력(`stages.test.ts`), 처우협의의 평가 없음과 경고 없음, 모의 API의 400 아홉 가지와 포지션 요건 대조, 시드의 요건·판정·평가 결과(30건과 1,000건), 포지션 폼의 두 입력, 패널의 요건 블록과 평가 폼(점수·평가자 없음, 저장 조건, 고르지 않은 요건의 `미확인`, 지난 판정 채움, `평가 수정`과 사유)에 테스트를 더하거나 고쳤다. 점수·코멘트·평가자 선택·`FINAL`에 기대던 단언은 새 구조에 맞게 고쳤다. 평가자 재배정을 폼이 따라가는지 보던 두 테스트는 평가자 선택이 없어져, "저장하면 평가자가 현재 작업자다"와 "평가 계획을 바꿔도 초안이 남는다"로 바꿨다.

### 리뷰 / 검증

- 아래 명령은 모두 이 worktree에서 내가 실행했고 Node v24.18.0이다.
- `npm run lint`: 종료 코드 0, 경고 없음.
- `npm run test`: 마지막 코드 변경 뒤 종료 코드 0, 24파일 451개 통과(39.52초). 실행 직전 `uptime`의 1분 load average는 3.95. 어떤 테스트의 제한 시간도 올리지 않았다.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다(이 기록을 쓴 뒤 실행).
- 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 1280px와 375px, 폭마다 새 프로필):
  - 평가 폼(김민지, 서류검토): 머리 줄 12px/16px `rgb(113, 113, 122)`, 줄 높이 40px에 위 선 1px `rgb(228, 228, 231)`, 라디오 칸 폭 40px에 상자 28×28px(선 `rgb(212, 212, 216)`, 모서리 6px), 근거 입력 128×28px, 평가 결과 버튼 높이 32px(안쪽 여백 0 16px, 14px/500), `평가 저장` 높이 32px에 바탕 `rgb(79, 70, 229)`.
  - 고른 값: 미충족 상자 바탕 `rgb(185, 28, 28)`에 흰 아이콘, 충족 `rgb(5, 150, 105)`. `보류`는 바탕 `rgb(238, 242, 255)`, 선 `rgb(79, 70, 229)`, 글자 `rgb(67, 56, 202)`이고, `다음에 확인할 것` 입력이 그 왼쪽에 나온다(375px에서는 윗줄 전체 폭).
  - 저장: `다음에 확인할 것`을 비운 채 `평가 저장`을 누르면 저장되지 않고 포커스가 그 입력으로 간다. 채워서 저장하면 알림 `김민지님의 피드백을 저장했습니다.`가 뜨고 폼이 요건 블록으로 바뀌며, 기록 맨 위에 `12.23 서류검토 피드백 작성 · 보류 · 과제 결과 확인 김하나`가 생긴다.
  - 요건 블록: 줄 높이 40px(위 선 1px), 판정 칸 104px, 판정 글자 12px/16px, 아이콘은 충족 `rgb(5, 150, 105)`, 미충족 `rgb(185, 28, 28)`, 미확인 `rgb(113, 113, 122)`, 미충족 글자 굵기 500. 375px에서는 근거가 다음 줄 전체 폭이다.
  - `평가 수정`: 저장한 판정·근거·평가 결과·다음에 확인할 것이 채워져 열리고 `수정 사유`가 필수다.
  - 면접 평가 폼(한가은): 서류 평가의 판정과 근거(`경력 10년`, `이력서 · 지표 설계`)가 채워지고 이름 옆에 `서류`가 붙는다.
  - 포지션 탭의 편집 폼에 `필수 요건`·`우대 요건` 입력이 있다.
  - 두 폭 모두 문서와 패널의 `scrollWidth`가 `clientWidth`를 넘지 않았고 콘솔 오류가 없었다.
- 브라우저에서 찾아 고친 것: 요건 블록의 필수 줄 사이가 48px이었다(줄이 구역 그리드의 직접 자식이어서 간격 8px이 끼었다). 블록 하나로 감싸 40px로 맞추고 다시 쟀다(줄의 위쪽이 363, 403, 443px).
- 그 밖에 고친 것: 전형 이름표를 컴포넌트 파일에서 내보내 생긴 lint 경고(`react-refresh/only-export-components`) 1건은 `viewLabels.ts`로 옮겨 없앴다. 패널 테스트끼리 평가 폼 초안(세션 저장소)이 넘어가 한 테스트가 실패했고, 테스트마다 세션 저장소를 비우게 했다.
- 이 커밋 시점의 화면으로는 하지 않은 것(`미검증`): 시안과의 측정 비교표, 글자 크기·굵기 수집, 모든 패널 상태의 가로 넘침, 키보드 한 바퀴와 포커스 가둠, 움직임 줄이기 설정, 전후 스크린샷. 세 범위가 모두 들어간 화면으로 하고 결과를 `[stage-fit-detail]` 절에 적는다. 375px에서 근거 입력의 글자는 16px이다(모바일 입력 공통 크기, 시안은 12px). 실제 기기와 터치 조작, Safari·Firefox, 스크린리더 낭독, 1,000건 모드, 배포 화면도 확인하지 않았다.
- 1차 리뷰 후속 1 — 시드 판정(`fix(requirement-judgement)` 커밋): 리뷰가 찾은 모순 두 가지를 고쳤다. 신지훈은 기술에 `웹 접근성`이 있는데 그 요건이 미충족이었고, 배지우는 이력서에 없는 기술이 서류 단계에서 미충족이었다.
  - 고친 뒤: 서류에서 떨어진 지원자는 경력이 요건 연수에 못 미친다(신지훈·배지우 `React 3년 이상 · 미충족 · 경력 2년`, 문준영 `PM 5년 이상 · 미충족 · 경력 2년`). 면접에서 떨어진 지원자의 기술에는 필수 요건 하나가 없다(강채원은 `대시보드 구축`, 장예린은 `Kubernetes`를 기술에서 뺐고, 그 요건이 서류에서 미확인, 면접에서 `미충족 · 실무 경험 확인 안 됨`이다). 이력서에 없는 기술은 서류에서 미확인이고, 지원자의 기술이나 경력이 채우는 요건은 미충족이 아니다. 강동현(처우협의에서 불합격, 마지막 평가는 면접 합격)은 바꾸지 않았다.
  - 테스트: `seedApplicants.test.ts`가 30명과 1,000명의 제출된 평가마다 모든 판정을 지원자의 경력·기술과 대조한다. 시드를 고치기 전에 이 테스트만 먼저 넣고 `npx vitest run src/mocks/seedApplicants.test.ts`를 실행해 실패를 확인했다(19개 중 2개 실패, `expected 'UNMET 실무 경험 확인 안 됨' to be 'MET 이력서 · 대시보드 구축'`). 강동현의 마지막 평가와 사유 `처우 조건 불일치`를 단언하는 테스트를 더했다.
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 3.86에서 `npm run test` 종료 코드 0, 24파일 469개 통과(41.52초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 브라우저 확인은 후속 커밋이 모두 들어간 화면으로 하고 `[stage-fit-detail]` 절에 적는다.
- 1차 리뷰 후속 1 — 지난 평가의 열람과 수정(`fix(requirement-judgement)` 커밋): 블록이 현재 단계의 평가만 골라서, 단계를 옮기거나 다시 평가한 뒤에는 앞서 제출한 평가를 읽을 곳도 `평가 수정`도 없었다.
  - 고친 뒤: 제출된 평가는 단계·회차와 상관없이 `기록`의 한 줄이다(날짜, `서류검토 · 합격`처럼 단계 이름과 결과, 평가자). 줄은 펼침 버튼이고, 펼치면 `요건` 블록과 같은 컴포넌트로 요건별 판정과 근거가, 보류였으면 `확인할 것`이, 수정 전 내용마다 `이전 평가: 결과 · 평가자 · 수정 사유: 사유`와 그때의 판정이 나온다. 그 아래 `평가 수정`은 그 평가의 폼을 왼쪽 블록에 연다(기존 수정 흐름 그대로이고 수정 사유가 필수다). 평가를 저장할 때 생기는 이력 줄은 그 평가의 마지막 저장분만 이 줄로 바뀌어 한 줄만 나오고, 수정 전 저장의 이력 줄은 그대로 남는다.
  - 새 문구는 없다. 단계 이름, `합격`·`보류`·`불합격`, `평가 수정`, `확인할 것`, `필수`·`우대`, 판정 낱말, `origin/dev`의 `이전 평가: … · 수정 사유: …`를 썼다(`origin/dev`에서 점수와 코멘트가 있던 자리에 결과와 요건별 판정이 온다).
  - 테스트: `ApplicantDetail.test.tsx`의 `review 1: a submitted evaluation of an earlier stage is a row of 기록 …`과 `applicantSelectors.test.ts`의 `review 1, record rows: …`. 구현 전에 테스트만 넣고 실행해 둘 다 실패하는 것을 확인했다(`Unable to find an accessible element with the role "button" and name /서류검토 · 합격/`, 기록 줄 수 5와 6의 불일치).
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `npm run test`는 세 번 실행했다. 첫 실행은 1분 load average 16.88에서 시작해 실행 중 510까지 올랐고(다른 프로세스의 부하) 종료 코드 1이었다: 24파일 중 4파일, 473개 중 40개 실패(37개는 `Test timed out`, 3개는 `App.workflow.test.tsx`에서 요소를 찾지 못함), 257.01초. load가 9.89로 내려간 뒤 코드를 바꾸지 않고 같은 명령을 다시 실행해 종료 코드 0, 24파일 473개 통과(61.53초). 테스트 파일에서 무관한 줄바꿈 한 곳을 되돌린 뒤 load 4.73에서 다시 종료 코드 0, 473개 통과(51.36초). `--maxWorkers=1` 실행은 하지 않았고 어떤 테스트의 제한 시간도 올리지 않았다.
  - 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 1280px와 375px에서 같은 결과):
    - 강채원(면접에서 불합격, 블록 없음): `기록 7`의 `12.11 면접 1회차 · 불합격 이서준`과 `11.29 서류검토 · 합격 김하나`가 버튼이다. Enter로 펼치고 Space로 접는 동안 포커스가 줄에 남고 `aria-expanded`가 true, false로 바뀐다. 펼친 줄에서 Tab은 `우대 1`, `평가 수정` 순으로 간다. `평가 수정`을 누르면 왼쪽 블록에 `면접 1회차 피드백` 폼이 열리고(포커스는 첫 판정, 바닥 줄은 `불합격`이 골라져 있음, `수정 사유`는 필수이고 비어 있음) 줄의 `평가 수정`은 폼이 열린 동안 사라진다. 수정 사유 없이 `평가 저장`을 누르면 저장되지 않는다. 사유 `근거 보완`을 쓰고 근거를 바꿔 저장하면 알림이 뜨고 `기록 7` 그대로이며, 줄이 `12.23 면접 1회차 · 불합격 김하나`로 바뀌고 펼친 안에 `이전 평가: 불합격 · 이서준 · 수정 사유: 근거 보완`과 수정 전 판정(`대시보드 구축 · 미충족 · 실무 경험 확인 안 됨`)이 나온다.
    - 이하은(면접, 면접 평가 작성 전): `서류검토 · 합격` 줄의 `평가 수정`을 누르면 블록의 폼이 `서류검토 피드백`으로 바뀌고, 저장하면 `면접 1회차 피드백` 폼으로 돌아오며 `기록 5` 그대로다.
    - 김민지(서류검토): 앱에서 `보류`로 평가를 쓰면 `기록 3`이 `기록 4`가 되고 `12.23 서류검토 · 보류 김하나` 한 줄만 생기며, 펼치면 `확인할 것` `과제 결과 확인`이 나온다.
    - 측정: 평가 줄 버튼은 일반 줄과 칸이 같고(1280px `40px 635.688px 36.3125px`, 375px `40px 211.688px 36.3125px`) 높이 20px, 14px/20px 400, 테두리와 안쪽 여백 0이다. 펼친 내용의 왼쪽은 글자 칸의 왼쪽과 같다(542px, 69px). 글자 크기 {12, 14, 16, 20}px, 굵기 {400, 500, 600}, 문서와 패널의 가로 넘침 0, 기록 목록에서 패널 밖으로 나간 요소 0. 펼칠 때 움직이는 속성은 `opacity`와 화살표의 `transform`뿐이고, 움직임 줄이기 설정에서는 실행 중인 애니메이션이 0이며 내용은 그대로 나온다. 콘솔 오류 0.
  - 브라우저에서 찾아 고친 것: 펼친 안의 요건 이름이 기록 줄의 날짜·작성자 색(회색)을 물려받았다. 기록 칸의 선택자를 줄의 직접 자식으로 좁혀 `요건` 블록과 같은 색이 되게 하고 다시 확인했다.
  - 알려 둘 것: 수정한 평가의 날짜와 평가자는 수정한 날과 수정한 사람으로 바뀐다(기존 수정 흐름의 동작). 지난 평가를 수정하는 동안에는 블록의 폼이 그 평가의 폼이고, 작성 전인 평가의 폼은 수정을 저장하거나 패널을 다시 열면 돌아온다(다시 평가 폼에 취소를 두지 않는다는 결정을 따랐다). 작성 전 폼에 쓰던 내용은 평가별 세션 저장소 초안이라 남는다(`FeedbackForm.tsx`의 초안 읽기·쓰기, 이 경우의 브라우저 확인은 `[stage-fit-detail]` 절에 적는다).
  - 하지 않은 것(`미검증`): Safari·Firefox, 스크린리더 낭독.
- 2차 리뷰 후속 2 — 평가 하나는 기록에서 한 줄(`fix(requirement-judgement)` 커밋): 평가를 고치면 그 앞 저장의 이력 줄(`서류검토 피드백 작성 · …`, `… 피드백 수정 · …`)이 따로 남아, 같은 내용이 펼친 줄 안의 `이전 평가`와 기록 줄 양쪽에 나왔다(한 번 고치면 `기록 5`가 `기록 6`). 위 후속 1 기록의 "수정 전 저장의 이력 줄은 그대로 남는다"는 이제 맞지 않는다.
  - 고친 뒤: 제출된 평가는 몇 번을 고쳐도 한 줄이다. 그 평가의 저장·수정 이력 줄은 줄로 나오지 않고(마지막 저장의 이력 줄 자리에 평가 줄이 온다), 고치기 전 내용은 펼친 안의 `이전 평가`에서 읽는다. 평가를 고쳐도 `기록 N`이 바뀌지 않는다.
  - 이력 줄을 평가에 붙이는 기준: 이력 줄에는 평가 ID가 없다. 그래서 그 저장이 쓴 문구(평가 유형, 작성·수정, 결과, 확인할 것), 저장한 날, 수정 사유가 모두 같은 줄을 그 평가의 저장으로 본다. 앞선 저장의 값은 평가의 `revisions`에서 읽는다. 같은 유형의 두 평가(면접 1·2회차, 재평가)를 같은 날 같은 결과·확인할 것·수정 사유로 저장하면 두 이력 줄을 구별할 수 없다. 이때도 평가마다 저장 횟수만큼만 줄을 가져가서 줄 수와 내용은 같고, 두 평가 줄 가운데 어느 쪽이 위인지만 실제 순서와 다를 수 있다. 저장일이 없는 `revisions`(앱이 만든 데이터에는 없다)의 이력 줄은 어느 평가 것인지 정하지 않고 줄로 둔다.
  - 테스트: `applicantSelectors.test.ts`에 `review 2, record rows: an evaluation stays one row however often it is corrected …`를 더했다(같은 평가를 두 번 고침, 면접 두 회차를 한 번씩 고침, 두 수정을 구별할 수 없는 경우). 남는 줄을 단언하던 `review 1, record rows: every submitted evaluation …`의 기대값도 고쳤다. 구현 전에 테스트만 바꾸고 `npx vitest run src/features/recruitment-board/model/applicantSelectors.test.ts -t "record rows"`를 실행해 둘 다 실패하는 것을 확인했다(`expected [ …(6) ] to deeply equal [ …(5) ]`에 `면접 피드백 작성 · 보류 · 과제 확인` 줄이 남음, `expected [ …(3) ] to deeply equal [ …(2) ]`).
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 5.32에서 `npm run test` 종료 코드 0, 24파일 476개 통과(41.48초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 브라우저 확인은 후속 2의 커밋이 모두 들어간 화면으로 하고 `[stage-fit-detail]` 절에 적는다.
- 2차 리뷰 후속 2 — 근거를 자르지 않음(`fix(requirement-judgement)` 커밋): `요건` 블록과 기록에서 펼친 평가의 읽기 줄이 긴 근거를 말줄임으로 잘랐고(`text-overflow: ellipsis`), 전체를 읽을 방법이 없었다.
  - 고친 뒤: 근거는 자기 칸 안에서 줄을 바꾼다(낱말 사이에서, 한 낱말이 칸보다 길 때만 낱말 안에서). 줄은 근거의 줄 수만큼 높아지고, 760px 이상에서 요건 이름과 판정은 근거의 첫 줄 높이에 그대로 있다(760px 미만에서는 근거가 원래 다음 줄이다). 근거가 한 줄인 줄은 고치기 전과 같은 값이다.
  - 자동 테스트는 없다. 바뀐 것이 CSS뿐인데 이 저장소의 테스트(jsdom)는 스타일시트를 읽지도 배치하지도 않아 잘림을 볼 수 없다. 대신 같은 브라우저 측정 스크립트를 고치기 전 코드(앞 커밋)와 고친 뒤 코드에 실행해 비교했다(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 1280px와 375px, 폭마다 새 프로필, 콘솔 오류 0).
    - 대상: 시드 그대로인 정소윤의 `요건` 블록과 펼친 `면접 1회차 · 합격` 줄(짧은 근거). 강채원의 면접 평가를 `평가 수정`으로 고쳐 `SQL` 근거에 공백이 있는 130자, `실험 설계` 근거에 공백이 없는 130자를 넣은 것(지금 내용). 그것을 짧은 근거로 한 번 더 고친 것(긴 근거가 `이전 평가` 아래로 간다).
    - 고치기 전: 긴 근거 두 개가 `text-overflow: ellipsis`, `white-space: nowrap`으로 한 줄에 잘렸다(1280px 블록에서 칸 151px에 글 1,113px와 769px, 줄 높이 40px).
    - 고친 뒤 1280px: 블록에서 9줄과 6줄(줄 높이 168px, 120px), 펼친 기록 줄에서 5줄과 4줄(104px, 88px). 이름과 판정의 글자 위치는 한 줄짜리 줄과 같다(줄 위에서 이름 12.5px, 판정 13.5px, 아이콘 12.5px). 375px: 블록 4줄·4줄(109px), 펼친 기록 줄 5줄·4줄(125px, 109px). `이전 평가` 아래의 긴 근거도 같은 줄 수로 나온다. 잘린 폭 0, 문서와 패널의 가로 넘침 0, 패널 밖 상자 0.
    - 짧은 근거의 줄: 두 폭의 블록과 펼친 기록 줄에서 줄 높이(1280px 40px, 375px는 근거가 있으면 61px·없으면 40px), 이름·판정·아이콘·근거의 위치, 판정 칸(폭 104px)과 근거 칸의 자리, 근거의 글자(12px/16px, 색)가 고치기 전 측정값과 모두 같았다.
    - 글자 크기 {12, 14, 16, 20}px, 굵기 {400, 500, 600}.
  - 브라우저에서 찾아 고친 것: 수정 사유에 공백 없는 130자를 넣었더니 375px에서 펼친 줄의 `이전 평가: … · 수정 사유: …` 문장이 칸(260px)을 넘어(글 481px) 패널에 가로 넘침 205px이 생겼다. 그 문장도 기록 줄의 글자와 같은 줄바꿈 규칙을 받게 했고, 다시 재서 넘침 0과 다섯 줄로 접히는 것을 확인했다. `확인할 것`의 값은 원래 그 규칙을 받고 있다.
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 3.90에서 `npm run test` 종료 코드 0, 24파일 477개 통과(41.99초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만).
  - 하지 않은 것(`미검증`): Safari·Firefox(줄 높이 단위 `lh`를 쓴 규칙은 Chrome에서만 확인했다), 스크린리더 낭독.
- 3차 리뷰 후속 3 — 평가 저장 줄이 자기 평가를 적는다(`fix(requirement-judgement)` 커밋): 3차 리뷰 지적 1. 후속 2는 이력 줄이 어느 평가의 저장인지를 줄의 문구·날짜·사유로 맞혔다. 면접 2회차의 앞선 수정과 1회차의 마지막 수정이 같은 날 같은 결과·사유이면 먼저 훑는 2회차가 1회차의 마지막 줄을 가져가 숨겼고, 1회차 줄은 더 오래된 줄 자리로 내려갔다(리뷰어 재현: `면접 1회차 · 합격 → 담당자·업무 변경 → 면접 2회차 · 불합격`이어야 할 것이 `담당자·업무 변경 → 면접 2회차 · 불합격 → 면접 1회차 · 합격`).
  - 고친 뒤: 평가 저장이 쓰는 이력 줄에 그 평가의 ID를 남긴다(`ApplicantTimelineEvent.evaluationId`, `submitApplicantEvaluation`). `getRecordRows`는 ID가 적힌 줄을 그 평가에만 준다(마지막 줄이 평가 줄의 자리이고 앞선 줄은 줄로 나오지 않는다). 문구로 맞히는 방식은 ID가 없는 줄(이 변경 전에 저장된 줄)에만 전과 같이 쓰고, ID가 있는 줄은 문구가 같아도 다른 평가가 가져가지 못한다. 화면 문구는 바뀌지 않았다.
  - 저장 형식: 이력 줄에 선택 필드 하나가 늘었을 뿐이라 저장소 버전은 올리지 않았다. `mockDb`의 `isApplicant`는 최상위 형식만 검사하고 읽은 객체를 그대로 쓰므로 새 필드는 다시 읽어도 남고, ID가 없는 예전 줄은 전과 같은 방식으로 읽힌다.
  - 앞 기록에서 달라진 것: 위 후속 2의 "이력 줄에는 평가 ID가 없다 … 두 이력 줄을 구별할 수 없다 … 어느 쪽이 위인지만 실제 순서와 다를 수 있다"는 이제 ID가 없는 줄에만 해당한다.
  - 테스트: `review 2, record rows: an evaluation stays one row …`의 같은 사유 사례를 줄을 정렬해 비교하던 것에서 순서 그대로 단언하게 고쳤고, `review 3, record rows: an evaluation takes the lines its own saves wrote …`를 더했다(리뷰어 사례: 2회차를 두 번 고치고 업무 변경 줄 뒤에 1회차를 같은 날 같은 사유로 고침 / 두 회차를 같은 결과·확인할 것·사유로 고침 / 저장이 줄에 남긴 ID / ID를 지운 예전 줄은 줄 수와 내용이 같음 / ID가 있는 줄과 없는 줄이 같은 문구로 섞인 두 방향). `stages.test.ts`는 저장 줄의 ID를 단언한다. 구현 전에 테스트만 넣고 `npx vitest run src/features/recruitment-board/model/applicantSelectors.test.ts src/features/recruitment-board/model/stages.test.ts`를 실행해 3개 실패를 확인했다(종료 코드 1, 3 failed | 35 passed. 리뷰어 사례는 `expected [ [ '담당자·업무 변경', undefined ], …(3) ] to deeply equal [ [ '면접 1회차 · 합격', 1 ], …(3) ]`, 같은 사유 사례는 `면접 2회차 · 합격`이 먼저 나옴). 구현 뒤 구현을 한 군데씩 바꾼 7가지(ID가 있는 줄도 문구로 가져감, 자기 줄이 있는 저장이 문구로 한 줄을 더 가져감, 앞선 저장의 줄도 평가 줄로 둠, 자기 줄이 있어도 줄 없는 기록으로 한 번 더 넣음, ID 없는 앞선 저장이 평가 줄 자리를 가져감, 가장 오래된 자기 줄을 자리로 삼음, 저장이 ID를 남기지 않음)에서 각각 1개 이상 실패했다. 처음 두 가지는 처음에 통과해, ID가 있는 줄과 없는 줄이 섞인 사례 두 방향을 더한 뒤 실패를 확인했다.
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 5.89에서 `npm run test` 종료 코드 0, 24파일 482개 통과(42.53초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 앱의 저장 흐름으로 한 브라우저 확인은 아래 커밋의 기록에 적는다.
- 3차 리뷰 후속 3 — 평가 저장 줄이 저장 시각을 남긴다(`fix(requirement-judgement)` 커밋): 위 커밋 뒤 리뷰어 사례를 앱의 저장 흐름(폼 → 모의 API → 저장)으로 만들어 보니 여전히 `담당자·업무 변경 → 면접 2회차 일정 예정 … → 면접 1회차 · 합격 → 면접 2회차 · 불합격`이었다. 원인이 하나 더 있었다. 앱이 쓰는 이력 줄 가운데 평가 저장 줄만 날짜(`2026-12-24`)로 찍히고, 단계 이동과 작업 줄은 시각(ISO)으로 찍힌다. `기록`은 `[detail-profile]` 커밋부터 줄을 시각으로 정렬하면서 날짜만 있는 줄을 그날 0시로 치므로, 평가 줄은 같은 날 시각이 찍힌 줄 아래로 내려갔다(리뷰어의 데이터는 모델 함수에 날짜만 넘겨 만든 것이라 드러나지 않았다).
  - 고친 뒤: `submitApplicantEvaluation`의 넷째 인자는 저장 시각이다. 이력 줄에는 그 시각을, 평가의 `submittedAt`에는 전과 같이 그날 날짜를 남긴다(단계 이동이 `transitionAt`을 다루는 방식과 같다). 모의 DB는 `new Date().toISOString()`을 넘긴다. 기록의 평가 줄은 가져간 이력 줄의 시각으로 자리를 잡는다. 화면에 보이는 날짜(`12.24`)와 문구는 그대로다.
  - 지시에 없어 정한 것: 지시는 ID 저장만 요구했다. 지시의 기대 결과("앱의 저장 함수가 쓴 데이터에서 순서가 정확히 시간순")와 브라우저 확인 항목이 이 원인을 두고는 성립하지 않아 같은 후속에서 고쳤다. 저장 형식을 두고 `getRecordRows`가 같은 날의 이력 줄을 저장된 순서로 놓는 방법도 있었는데, 이력 줄이 없는 메모와의 앞뒤는 맞출 수 없어 택하지 않았다.
  - 남는 한계: 이 변경 전에 저장된 평가 줄은 날짜만 있어 같은 날 시각이 찍힌 줄 아래에 있다(전과 같다). 날짜만 있는 줄도 전과 같이 읽히므로 저장소 버전은 올리지 않았다.
  - 테스트: `stages.test.ts`(시각을 넘기면 평가는 날짜, 줄은 시각), `mockDb.test.ts`(앱의 저장은 줄에 시각, 평가에 그날 날짜), `review 3, record rows: …`에 앱이 찍는 형태의 사례(작업 줄, 평가 저장, 메모, 수정, 업무 변경, 다른 회차의 저장이 한 날에 섞인 순서)를 더했다. 구현 전에 테스트만 넣고 `npx vitest run src/features/recruitment-board/model/applicantSelectors.test.ts src/features/recruitment-board/model/stages.test.ts src/mocks/mockDb.test.ts`를 실행해 3개 실패를 확인했다(종료 코드 1, 3 failed | 52 passed. `expected '2026-12-24' to match /^\d{4}-\d{2}-\d{2}T/`, 평가의 `submittedAt`에 시각이 남음). 구현 뒤 한 군데씩 바꾼 4가지(평가 줄이 날짜로 자리를 잡음, 줄에 날짜를 찍음, 모의 DB가 날짜를 넘김, 평가에 시각을 남김)에서 각각 1개 이상 실패했다.
  - 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 후속 3의 변경이 모두 들어간 화면, 1280px와 375px에서 같은 결과, 콘솔 오류 0, 문서와 패널의 가로 넘침 0). 권수아(면접)에서 모든 저장을 폼으로 했다.
    - 리뷰어 사례: `면접 일정 관리`에서 2회차 일정을 저장하고(`기록 6` → `기록 8`: 일정 줄과 1회차 일정의 이력 줄), 2회차 평가를 보류로 쓰고(`기록 9`), 합격(사유 `근거 보완`)과 불합격(사유 `재검토`)으로 두 번 고치고(`기록 9` 그대로), `담당 업무 편집`을 저장하고(`기록 10`), 1회차를 기록 줄의 `평가 수정`으로 같은 사유 `근거 보완`의 합격으로 고쳤다(`기록 10` 그대로). 위에서부터 `면접 1회차 · 합격`, `담당자·업무 변경`, `면접 2회차 · 불합격`, `면접 2회차 일정 예정 · 2026-12-24 16:00–17:00`이다.
    - 두 회차를 같은 결과·확인할 것·사유로: 이어서 2회차를 보류·`레퍼런스 확인`·사유 `동일 사유`로 고치고, `담당 업무 편집`을 한 번 더 저장하고(`기록 11`), 1회차를 같은 값으로 고쳤다. 위에서부터 `면접 1회차 · 보류`, `담당자·업무 변경`, `면접 2회차 · 보류`, `담당자·업무 변경`, 일정 줄이다.
    - 그동안 평가 줄은 셋(서류검토, 면접 1·2회차)이고 `피드백 작성`·`피드백 수정` 줄은 없다. 저장된 이력의 평가 저장 줄 6건에는 모두 평가 ID와 시각이 있고, 새로 고친 뒤에도 줄이 같다.
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 5.64에서 `npm run test` 종료 코드 0, 24파일 482개 통과(42.20초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만).
  - 하지 않은 것(`미검증`): Safari·Firefox, 실제 기기. 이 변경 전에 저장된 데이터를 브라우저에서 여는 확인(단위 테스트의 ID 없는 줄 사례로만 확인).
- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(requirement-judgement): 평가를 점수에서 포지션 요건별 판정과 평가 결과로 바꾸고 상세 패널에 요건 블록과 평가 폼을 넣음

  - 점수·코멘트·기준별 점수 대신 요건마다 충족·미충족·미확인과 근거, 평가 결과(합격·보류·불합격)를 받아, 무엇이 직무 요건에 맞는지 보이게 함
  - 포지션에 필수·우대 요건을 두고 여섯 포지션과 제출된 서류·면접 평가의 시드에 요건별 판정을 넣음
  - 평가자는 현재 작업자로 두고, 처우협의의 평가(FINAL)와 그 단계의 평가 미완료 경고를 없앰
  - 상세 패널에 요건별 최신 판정 블록을 두고, 평가 폼에 지난 전형의 판정과 근거가 미리 채워지게 함
  ```

- 해시: 최종 동기화 대기

## [stage-fit-detail] 상세 패널 왼쪽 단을 단계에 맞는 지금 할 일 블록으로: 면접·오퍼·입사 블록, 바닥 줄의 평가 결과와 단계 이동

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 가운데 이 범위(단계에 맞는 왼쪽 단과 화면 체계)를 정한 3·4·8·11·12번의 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호이고, 1~13번 전체는 `[detail-profile]` 절에 있다.
- 불만 표현 1건은 사용자 확인 전까지 옮기지 않음. 에픽 #36에 따르면 1번 앞에 사용자의 불만 표현이 한 건 더 있었고, 옮길지는 사용자가 정한다.

### 프롬프트 3 — 상세 내용 점검 요청

#37 구현 중인 화면의 전후 스크린샷을 본 뒤 사용자가 한 말이다.

```text
상세 카드의 표나 입력 자체가 실제 ATS 쓰는 채용담당자에게 필요한 내용이 맞는지 확인이 필요해. 정말 필요한 건 없고, 불필요한 건 있는 거 아닌지.
```

### 프롬프트 4 — 진행 지시

조율 세션이 점검 결과와 다섯 가지 정리안을 보여 주고 "#37 다음 이슈로 진행할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 8 — 시안 3

조율 세션이 고친 시안 3을 보여 주자 사용자가 답한 문장이다.

```text
왼쪽에 치우쳐져 있고 문장 나열이 너무 많고 어떤 직무로 어떤 팀의 TO에 맞아서 서류,면접 보고 있고 이런 게 안 보이고, 어떤 게 직무 요건이랑 맞다는 건지도 안 보이고 문장들은 다 slop 느껴지고.. 가관임
```

### 프롬프트 11 — 시안 5

시안 5를 보여 주자 사용자가 답한 문장이다.

```text
방향은 좋은데 여전히 UIUX 구린 건 어떡할 거니. 레퍼런스도 안 찾아오면서 gap도 폰트 체계도 뒤죽박죽. 색깔도 여전히 구리고.
```

### 프롬프트 12 — 시안 6 확정

조율 세션이 레퍼런스와 체계 표, 시안 6을 보여 주고 "이 체계(Pretendard + indigo)로 확정하고 구현으로 넘길까요?"라고 묻자 사용자가 답한 문장이다.

```text
확정하고 구현
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/41 (에픽 #36)의 셋째 범위 `stage-fit-detail`. 상세 패널 왼쪽 단의 `다음 할 일`·`평가`·`일정` 구역을 "지금 할 일 블록 하나 + 요건 블록"으로 바꾼다.
- 블록: 제목과 기한은 카드·목록과 같은 값이고, 단계에 따라 평가 폼, 보류 뒤의 `확인할 것`과 `다시 평가`, 면접 일정, 오퍼, 입사를 보인다. 블록의 버튼은 그 작업의 폼 하나를 블록 아래에 연다.
- 바닥 줄: 평가를 쓰는 동안 평가 결과와 `평가 저장`이 바닥 줄에 있고, 저장하면 단계 선택 + `이동`으로 바뀐다(합격이면 다음 단계, 불합격이면 `불합격`이 골라짐). 평가 저장은 단계를 옮기지 않는다. 평가 없이 옮기려면 `⋯ → 단계 이동`을 쓴다.
- 면접 일정에 장소 또는 화상 링크(`location`)를 더하고, 시드에 처우협의의 오퍼와 최종합격의 입사 예정일을 넣는다.
- 단계 이동의 낙관적 갱신, 실패 시 그 지원자만 되돌림, 중복 이동 방지, 이동 결과 알림과 다른 탭의 모양은 바꾸지 않는다.

### AI 출력 요지

- 블록의 내용(`applicantSelectors.ts`): 순수 함수 `getStageBlock`이 제목·기한, 줄, 남은 후속 업무, 버튼 목록을 돌려준다. 제목과 기한은 카드·목록의 상태 띠와 같은 함수(`getApplicantStatus`)의 값이라 글자와 색이 같다(종료된 지원자의 남은 일은 패널에서만 보이게 인자를 하나 더했다).
- 블록의 줄: 보류 뒤 `확인할 것`. 면접은 `일시`(날짜, 시간, 진행 상태), `방식`(`화상`·`대면`과 장소, 링크면 `참여 링크`), `면접관`. 처우협의는 `제안`, `회신 기한`, `응답`, 입사 예정일이 있으면 `입사`. 최종합격은 `입사 예정일`, 있으면 `실제 입사일`. 불합격은 줄이 없고, 남은 후속 업무가 있으면 그 할 일과 버튼만 보인다. 남은 일도 없으면 블록이 없다.
- 블록의 버튼: 다음 할 일이 가리키는 작업, 보류 뒤 `다시 평가`, 그 단계의 작업(서류 `평가 계획·재평가`와 포지션에 과제가 있으면 `과제 관리`, 면접 `면접 일정 관리`·`평가 계획·재평가`, 처우협의 `오퍼 관리`·`입사 관리`, 최종합격 `입사 관리`·`후속 업무 관리`), 합격·불합격 평가 뒤 `평가 수정`. 누르면 그 폼 하나만 블록 아래에 열리고 포커스가 첫 입력으로 간다. 다른 버튼이나 `⋯` 메뉴 항목을 누르면 그 폼으로 바뀐다.
- 패널(`ApplicantDetail.tsx`): 왼쪽 단은 블록과 `요건`뿐이다. 평가를 쓰는 동안에는 평가 폼이 요건 읽기 블록 자리를 쓴다. 패널을 연 직후 보이는 입력은 평가 폼의 것이거나 단계 선택 하나다.
- 바닥 줄: 평가 폼이 있으면 평가 결과 라디오와 `다음에 확인할 것`, `평가 저장`이 바닥 줄에 있다(`FeedbackForm.tsx`가 포털로 넣고 `form` 속성으로 폼에 묶는다. Enter 제출과 필수 입력 검사가 그대로 동작한다). 저장하면 단계는 그대로이고 바닥 줄이 단계 선택 + `이동`으로 바뀐다. 합격과 보류면 다음 단계, 불합격이면 `불합격`이 골라져 있다. 손으로 고른 단계는 그 평가가 다시 저장될 때까지 남는다.
- `⋯` 메뉴: 평가 폼이 바닥 줄을 쓰는 동안 맨 위에 `단계 이동`이 생긴다(8개, 그 밖에는 7개). 누르면 바닥 줄이 단계 선택 + `이동`으로 바뀌고 포커스가 단계 선택으로 간다. 평가 줄은 남아 있고, 값을 다시 고치면 바닥 줄이 평가로 돌아온다. "평가 미완료" 경고와 사유 입력은 기존 확인 창 그대로다.
- `다시 평가`·`평가 수정`: 제출된 이 단계 평가를 저장한 값으로 다시 열고 `수정 사유`가 필수다(기존 정정 규칙). 폼이 열린 동안 그 버튼은 숨는다.
- 면접 일정의 장소: `InterviewSchedule.location?`을 더했다. `면접 일정 관리` 폼에 `장소 또는 링크` 입력이 하나 있고, 저장(`operations.ts`)은 앞뒤 공백을 떼고 빈 값은 넣지 않는다. `http`로 시작하면 새 탭으로 여는 `참여 링크`로, 아니면 글자로 보인다.
- 작업 폼(`ApplicantOperations.tsx`): 폼은 모두 그대로 두고 고른 하나만 보인다(쓰던 초안과 저장 중인 요청이 남는다). `연락 기록` 폼은 기록 안에 그대로 있다. 기록 구역에 따로 늘어놓던 오퍼·입사·후속 업무 줄은 없앴다. 지금 값은 블록이 보이고, 저장할 때마다 남는 이력은 `기록`의 줄로 보인다.
- 시드(`seedApplicants.ts`): 면접 일정에 화상이면 링크, 대면이면 회의실을 넣었다. 처우협의 지원자에게 오퍼를 넣었다(작성 중과 제안 완료가 번갈아. 작성 중이면 지원자의 기한이 제안할 날, 제안 완료면 회신 기한). 최종합격 지원자는 수락한 오퍼와, 입사 가능 시기 이후의 입사 예정일이 있다. 카드의 다음 할 일과 기한이 이 값과 같다는 것을 테스트로 고정했다.
- 캘린더(`workspaceSelectors.ts`): 제안한 오퍼는 회신 기한으로 한 번만 나온다(지원자 기한으로 한 번 더 나오던 것을 뺐다). 작성 중인 오퍼는 전처럼 지원자 기한으로 나온다. 시드에 입사 예정일이 생겨 캘린더에 입사 일정이 보인다.
- 내가 정한 것: (1) 제목과 기한은 이슈가 든 `getApplicantWorkLine`이 아니라 카드가 쓰는 `getApplicantStatus`로 냈다. 앞의 함수는 카드와 글자가 다르고 "오늘" 색이 없다. (2) 면접 블록은 평가 폼 위와 `확인할 것` 아래에서도 일정 줄을 보인다(평가를 쓰면서 일시와 링크를 보게). (3) 그 단계의 작업 버튼은 평가가 대기 중일 때도 블록에 둔다(대기 중인 평가의 평가자·기한을 바꾸는 `평가 계획·재평가`로 갈 길이 남게). (4) 면접 진행 상태는 새 이름표 없이 `일시` 값 뒤에 붙였다. (5) 패널에서 이동한 직후에는 낙관적으로 바뀐 단계의 화면이 바로 보이고, 실패하면 이전 단계의 이동 줄로 돌아온다.
- 알림 위치(`App.module.css`): 패널에 바닥 줄이 있으면 알림이 바닥 줄 위에 뜬다. 평가를 저장한 직후 알림이 단계 선택과 `이동`을 가려서다. 알림의 글과 뜨는 조건은 그대로다.
- 지운 것: 왼쪽 단의 `다음 할 일`·`평가`·`일정` 구역과 그 CSS(`.workLine`, `.evaluationFoot` 등), 폼을 구역에 나누던 `getOperationSection`·`OPERATION_SECTIONS`, `isCurrentInterviewSchedule`, `getApplicantWorkLine`의 종료 단계 인자, 폼 위의 오퍼·입사·후속 업무 줄.
- 움직임: 블록의 줄과 요건, 평가 폼, 바닥 줄에 새로 들어온 것은 옅게 나타나고, 블록 아래에 연 폼과 펼친 기록은 메뉴처럼 살짝 내려오며 나타난다. `transform`과 `opacity`만 쓰고 움직임 줄이기 설정에서는 꺼진다(#37의 전역 규칙).
- 문서: `docs/PRD.md`의 상세 표시 정보, FR-12(평가 저장은 단계를 옮기지 않음), 데이터 표(면접 일정의 장소 또는 화상 링크)를 맞췄다. 이 범위에 이슈가 든 `DECISIONS.md` 항목은 없다.
- 테스트: 순수 함수 `getStageBlock`(단계별 줄과 버튼, 보류, 종료), 면접 장소 저장, 캘린더의 오퍼 한 번, 시드의 오퍼·입사 예정일·면접 장소(30건과 1,000건)에 테스트를 더했다. 패널 테스트는 블록 제목과 기한, 단계별 버튼, 버튼으로 여는 폼과 포커스, 바닥 줄의 평가 결과와 저장, 저장 뒤 골라지는 단계, 보류와 `다시 평가`, `⋯ → 단계 이동`, 면접·오퍼·입사 블록을 본다. `App.test.tsx`·`App.workflow.test.tsx`·`ApplicantBoard.test.tsx`의 옛 구역·옛 폼 자리에 기대던 단언은 새 자리에 맞게 고쳤다.

### 리뷰 / 검증

- 아래 명령은 모두 이 worktree에서 내가 실행했고 Node v24.18.0이다.
- `npm run lint`: 종료 코드 0, 경고 없음.
- `npm run test`: 마지막 변경 뒤 종료 코드 0, 24파일 468개 통과(42.00초). 실행 직전 `uptime`의 1분 load average는 3.26. 어떤 테스트의 제한 시간도 올리지 않았다.
- `npm run build`: 종료 코드 0. 청크 500kB 초과 경고만 있었다.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다(이 기록을 쓴 뒤 실행).
- 브라우저 확인은 헤드리스 Chrome을 CDP로 조작했다. 1280×800과 375×812, 실행마다 새 프로필, 개발 서버는 점검 명령마다 켜고 껐다(5341 포트 실패율 0). 아래는 세 범위가 모두 들어간 마지막 코드의 결과다.
- 측정 비교표(1280px, 시안 6과 구현의 같은 요소를 `getComputedStyle`·`getBoundingClientRect`로 잼): 108줄 가운데 104줄이 같다. 다른 4줄은 이슈가 시안과 다르게 정한 곳이다. 미충족 색 두 줄(고른 라디오와 읽기 아이콘. 시안 `#dc2626`, 이슈와 구현 `#b91c1c`), 오퍼 블록의 줄 이름(시안 `제안·입사·응답`, 이슈와 구현 `제안·회신 기한·응답`), 면접 블록의 줄 이름(시안 `방식·면접관`, 이슈와 구현 `일시·방식·면접관`). 표 전체는 PR 본문에 있다.
- 비교표의 주요 값(시안과 구현이 같음): 블록 제목 16px/24px·600, 제목과 기한 알약 사이 8px, 제목 아래 12px. 알약 높이 24px, 안쪽 여백 8px, 모서리 6px, 12px/16px·500, 색은 지연 `#fef2f2`/`#b91c1c`, 오늘 `#fffbeb`/`#92400e`, 그 밖 `#f4f4f5`/`#52525b`. 블록 줄의 라벨 칸 72px, 칸 사이 12px, 줄 사이 8px. 바닥 줄 안쪽 여백 12px 24px, 위 선 1px `#e4e4e7`, 평가 결과 버튼과 `평가 저장` 높이 32px, 단계 선택 160×32px. 떠 있는 메뉴 최소 폭 160px, 항목 높이 32px, 버튼 아래 4px. `요건` 제목 14px/20px·600.
- 글자와 넘침(두 폭, 보드·목록과 패널 상태 17가지: 서류 평가 폼, 메뉴 열림, `단계 이동` 뒤, 보류 고름, 메뉴 폼 열림, 면접 평가 폼, 예정된 면접, 면접 일정, 블록 폼 열림, 오퍼 제안 완료, 오퍼 작성 중, 기록 펼침, 최종합격, 불합격, 서류 평가 완료, 보류 저장 뒤, 다시 평가): 글자 크기는 12·14·16·20px, 굵기는 400·500·600뿐이다. 문서와 패널의 `scrollWidth`가 `clientWidth`를 넘지 않고, 패널 밖으로 나간 상자와 서로 겹친 형제가 없고, 콘솔 오류가 없다. 폼을 열었거나 기록을 펼친 상태에서는 폼 제목 줄을 담은 안쪽 상자의 `scrollWidth`가 8px 크게 나온다. `dev`에도 있던 제목 줄의 좌우 -8px 여백 때문이고, 그 상자는 패널 안에 있어 가로 스크롤이 생기지 않는다.
- 키보드(두 폭): 카드에서 Enter로 열면 포커스가 닫기 버튼에 온다. Tab은 패널 안 17곳을 돌고 밖으로 나가지 않으며, 첫 곳에서 Shift+Tab은 마지막 곳으로 간다. `⋯`는 Enter로 열리고 Escape는 메뉴만 닫으며 포커스가 `⋯`로 돌아온다. 메뉴 항목에서 Enter를 누르면 그 폼이 열리고 포커스가 첫 입력에 온다. 요건 라디오는 Space와 화살표로 고른다. 평가 결과 없이 근거 입력에서 Enter를 누르면 저장되지 않고 포커스가 평가 결과로 간다. 보류를 고르고 `다음에 확인할 것`을 비우면 저장되지 않고 포커스가 그 입력으로 간다. 채우고 Enter를 누르면 저장되고 포커스가 단계 선택으로 간다. Escape로 닫으면 포커스가 연 카드로 돌아간다.
- 움직임(두 폭, 열기·메뉴·폼·기록 펼침·다시 평가·닫기 여섯 시점에 도는 애니메이션을 `getAnimations`로 읽음): 패널 열림·닫힘, 메뉴, 블록 아래 폼, 기록 펼침, 평가 폼과 바닥 줄은 `transform`·`opacity`만 바꾼다. 그 밖에 잡힌 것은 색 전환 둘(보드 카드의 테두리, 버튼의 바탕)이고 둘 다 이 범위 전부터 있던 것이다. 움직임 줄이기 설정에서는 여섯 시점 모두 애니메이션이 없고 패널이 바로 닫힌다.
- 작업 한 바퀴(두 폭 모두 69단계, 결과 같음): 평가 합격 저장(단계 그대로, 바닥 줄 `면접` + `이동`) → `평가 수정`으로 불합격 저장(바닥 줄 `불합격`) → 이동(사유 없이는 `불합격 사유를 입력해 주세요.`, 사유를 쓰면 불합격) → `단계 정정`으로 서류검토 복귀. `평가 계획·재평가`로 재평가 등록(평가 폼이 다시 나옴). `⋯ → 단계 이동`과 "현재 전형 평가가 완료되지 않았습니다." 경고, 사유 입력 뒤 이동. 면접 일정 등록(링크 → `참여 링크`, 새 탭)과 변경(회의실 → 글자). 연락 기록과 메모(기록 맨 위에 생김). 오퍼 제안 완료(제목이 `오퍼 응답 확인`으로). 지원 정보 편집, 담당 업무 편집, 포지션 배정 변경(상자와 머리에 반영). 입사 관리, 후속 업무 관리(블록에 할 일이 생김). 지원 상태 보류와 재개. 보관, 복원, 지원 건 삭제. 과제 관리(시드 포지션에는 과제가 없어, 저장된 포지션에 과제를 써 넣고 확인). 오늘 할 일·캘린더·포지션·리포트·보관 탭이 오류와 가로 넘침 없이 열린다.
- 실패 처리(5342 포트 실패율 0.5 서버에서, 조회는 성공하고 저장은 실패하게 모의 API의 난수만 페이지에서 고정. 지연은 800ms): 패널에서 이동하면 카드가 바로 다음 열로 가고 `저장 중`이 되며, 버튼이 꺼져 두 번째 누름이 안 되고 요청은 한 번만 나간다. 실패하면 그 카드만 원래 열로 돌아오고 알림이 뜨며, 패널은 이전 단계의 이동 줄로 돌아오고 포커스가 단계 선택에 온다. 저장된 단계는 30건 모두 그대로다. 카드 두 장을 연달아 이동하면 둘 다 낙관적으로 옮겨지고 요청이 한 번씩 나가며, 실패 뒤 각각 돌아온다(다른 카드는 그대로). 평가 저장이 실패하면 `피드백을 저장하지 못했습니다. 다시 시도해 주세요.`가 폼에 나오고 고른 값과 쓴 글이 남는다.
- 알림 위치(두 폭): 평가 저장 직후 알림의 아래쪽이 바닥 줄 위쪽보다 12px 위에 있고(1280px에서 731과 743, 375px에서 743과 755), 바닥 줄의 단계 선택과 `이동`을 누를 수 있다. 375px에서 `다음에 확인할 것`이 나와 바닥 줄이 두 줄일 때도 겹치지 않는다(703과 715).
- 브라우저에서 찾아 고친 것:
  - 평가를 저장한 날에 다시 고쳐 저장하면 폼이 닫히지 않았다. 제출 시각이 날짜뿐이라 같은 날의 수정을 구분하지 못했다. 정정 횟수를 함께 보게 고치고, 같은 날 수정하는 경우를 테스트에 넣었다.
  - 평가 저장 직후 알림이 바닥 줄의 단계 선택과 `이동`을 가렸다. 바닥 줄이 있는 패널에서는 알림을 그 위로 올렸다.
  - 패널에서 이동이 실패하면 포커스가 닫기 버튼에 남았다. 이동 줄이 돌아오면 포커스도 단계 선택으로 가게 하고 테스트를 더했다.
  - 기록을 펼칠 때의 나타남이 재생되지 않았다(패널을 열 때 보이지 않는 채로 한 번 돌고 끝났다). 펼친 상태에 붙여 펼칠 때 돌게 했다.
  - `요건` 제목이 16.38px로 나왔다(브라우저 기본값). 14px/20px로 맞췄다.
  - 패널의 글자 버튼 좌우 여백이 10px이었다. 시안의 12px로 맞췄다.
- 스크린샷(두 폭, 조율 세션 checkout의 `.codex-handoff/shots/`): 변경 전 `detail-before-{document-review,interview,offer,hired,rejected}-{1280,375}.png`, 변경 후 `detail6-{document-evaluation,hold,interview-schedule,interview-evaluation,offer,hired,rejected,menu,records}-{1280,375}.png`. 변경 후 18장을 마지막 코드로 다시 찍어 한 장씩 보았다.
- `미검증`: 실제 기기와 터치 조작, Safari·Firefox, 스크린리더 낭독, 1,000건 모드의 화면, 배포 화면. 알림을 올리는 규칙은 `:has()` 선택자를 쓰고 Chrome에서만 확인했다. 시드에는 보류 평가와 과제가 있는 포지션이 없어, 그 화면은 브라우저에서 직접 저장하거나 저장된 값을 바꿔서 보았다.
- 1차 리뷰 후속 1 — 지난 면접 일정·오퍼·입사 계획과 끝난 후속 업무(`fix(stage-fit-detail)` 커밋): 블록은 지금 것만 보여서 `origin/dev`가 목록으로 보이던 값(지난 일정의 회차·일시·방식·면접관·상태, 지난 오퍼의 조건·회신 기한·상태·사유, 지난 입사 계획, 끝난 후속 업무의 이름·기한·완료)이 화면 어디에도 없었다. 시드의 첫 일정과 오퍼는 이력 줄도 없다.
  - 고친 뒤(규칙 하나): 면접 일정·오퍼·입사 계획은 저장될 때마다의 내용 하나하나가, 후속 업무는 끝난 것(완료·종료) 하나하나가 `기록`의 한 줄이다. 블록이 지금 보이는 것은 줄을 따로 만들지 않는다. 그 저장이 남긴 이력 줄이 있으면 그 줄이 그 한 줄이고, 줄에 없던 값을 싣는다. 일정 줄에는 방식과 면접관(`면접 1회차 일정 확정 · 2026-12-23 16:00–17:00 · 대면 면접 · 박민지`), 오퍼 줄에는 응답 기한(`오퍼 제안 완료 · 연봉 7,000만 원 · 응답 기한 2026-12-30`, 사유는 한 번만), 업무 완료 줄에는 기한(`후속 업무 완료 · 결과 통보 · 2026.12.23`)이 붙는다. 입사 줄과 과제 제출 줄은 값이 다 있어 그대로다. 이력 줄이 없으면(시드, 단계 이동이나 종료로 닫힌 것) `origin/dev` 목록의 문구로 줄을 만든다: `이전 면접 일정: 1회차 · 2026.12.15 11:00–12:00 · 화상 면접 · 최유진 · 실시`, `일정 이력: …`, `오퍼: 연봉 6,400만 원 · 지원자 수락 · 응답 기한 2026-12-17`, `이전 오퍼: …`, `종료된 오퍼 이력: …`, `이전 입사 계획 …`, `종료된 입사 계획 …`, `입사 인계 · 2026.12.23 · 종료된 업무 이력`. 만든 줄의 날짜는 그 값의 날짜(면접일, 제안일, 입사 예정일, 업무 기한)이고 작성자 칸은 비어 있으며, 같은 날의 이력 줄 아래에 놓인다. `기록 N`은 줄 수 그대로다.
  - 블록이 보이는 것과 기록이 싣는 것을 한 함수(`getBlockRecords`)가 정한다. 같은 값이 블록과 만든 줄 양쪽에 나오거나 양쪽에서 빠지지 않는다.
  - 새 문구는 없다. 이력 줄의 기존 문구와 `origin/dev` 목록의 문구(`일정 이력:`, `이전 면접 일정`, `화상 면접`·`대면 면접`, `오퍼:`·`이전 오퍼:`·`종료된 오퍼 이력:`, `응답 기한`, `입사 예정`·`이전 입사 계획`·`종료된 입사 계획`, `실제`·`미입사`, `완료`·`대기`·`종료된 업무 이력`)를 썼고, `origin/dev`의 줄에 없던 값(종료 시각, 방식, 면접관, 응답 기한, 사유)은 같은 가운뎃점으로 이었다.
  - 테스트: `applicantSelectors.test.ts`의 `review 1, record rows: an interview, an offer, a start plan or a follow-up the block does not show …`(이력 줄이 없는 데이터)와 `review 1, record rows: what was saved in the app is read on the history line of that save …`(실제 저장 함수 `applyApplicantOperation`·`applyStageTransition`으로 만든 데이터, 철회와 오퍼 거절 두 경로 포함). 구현 전에 테스트만 넣고 `npx vitest run src/features/recruitment-board/model/applicantSelectors.test.ts -t "review 1, record rows"`를 실행해 둘 다 실패하는 것을 확인했다(`expected [] to deeply equal [ [ '2026-10-05', …(2) ] ]`, 줄 수 14와 15의 불일치).
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `npm run test`는 같은 코드로 세 번 실행했다. 첫 실행은 1분 load average 5.31에서 종료 코드 1: 24파일 중 2파일, 475개 중 3개 실패, 64.69초. 셋 다 `Test timed out in 5000ms`였다(`App.workflow.test.tsx` 2개, `ApplicantDetail.test.tsx` 1개). 타임아웃만 실패했으므로 `npm run test -- --maxWorkers=1`로 다시 실행해 load 8.80에서 종료 코드 0, 24파일 475개 통과(112.45초). 그 뒤 기본 설정으로 한 번 더 실행해 load 6.46에서 종료 코드 0, 475개 통과(41.56초). 어떤 테스트의 제한 시간도 올리지 않았다. `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다(이 기록을 쓴 뒤 실행).
  - 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 1280px와 375px에서 같은 결과, 폭마다 새 프로필):
    - 시드 그대로: 이하은(면접)은 블록에 `일시·방식·면접관`이 있고 `기록 5`에 일정 줄이 없다. 최현우(처우협의)는 블록에 `제안·회신 기한·응답`, `기록 8`에 `12.15 이전 면접 일정: 1회차 · 2026.12.15 11:00–12:00 · 화상 면접 · 최유진 · 실시`. 정소윤(최종합격)은 블록에 `입사 예정일`, `기록 10`에 `12.10 오퍼: 연봉 6,400만 원 · 지원자 수락 · 응답 기한 2026-12-17`과 `12.08 이전 면접 일정: …`. 강채원(면접에서 불합격)과 강동현(처우협의에서 불합격)은 블록이 없고 `이전 면접 일정:` 줄이 있다. 다섯 명 모두 `기록 N`이 줄 수와 같다.
    - 앱에서 손댄 지원자(이하은): 일정을 16:00–17:00·대면·확정으로 바꾸면 그 저장의 줄에 `· 대면 면접 · 박민지`가 붙고 시드 일정이 `일정 이력: 1회차 · 2026.12.23 10:00–11:00 · 대면 면접 · 박민지 · 예정`으로 남는다. 실시로 바꾸면 블록에서 일정이 빠지고 그 저장의 줄이 생긴다. 평가 합격 뒤 처우협의로 옮기고 오퍼를 제안(`연봉 7,000만 원`)했다가 다른 조건(`연봉 7,200만 원`, 사유 `사이닝 보너스 합의`)으로 수락 저장하면 오퍼 줄이 둘이고 각각 응답 기한이 있다. 최종합격으로 옮기고 입사 예정일을 두 번 저장하면 블록은 마지막 날짜만, 기록은 두 줄이다. `결과 통보`를 완료하면 블록의 업무에서 빠지고 `후속 업무 완료 · 결과 통보 · 2026.12.23` 줄이 된다. 이 상태의 `기록 16`에서 `연봉 7,000만 원`·`연봉 7,200만 원`·`2027-01-11`·`2027-01-18`·`일정 이력: 1회차`·`결과 통보`가 한 줄씩이고, 블록에 있는 `입사 인계`는 기록에 없다. 철회로 끝내면 `기록 18`: 지원 상태 줄과 `입사 인계 · 2026.12.23 · 종료된 업무 이력`이 늘고, 오퍼와 입사 계획은 이미 있던 줄 그대로다(겹치는 줄 없음).
    - 긴 줄은 375px에서 가운데 칸 안에서 두세 줄로 접힌다(가장 높은 줄 60px). 글자 크기 {12, 14, 16, 20}px, 굵기 {400, 500, 600}, 문서와 패널의 가로 넘침 0, 패널 밖 상자 0, 겹친 줄 0. 첫 1280px 실행에서 콘솔 오류 1건(`Failed to update a ServiceWorker … Not found`)이 났다. 첫 화면이 모의 서비스 워커를 등록하는 도중에 점검 스크립트가 다음 화면으로 넘어간 탓이었고, 워커가 화면을 맡을 때까지 기다리게 한 뒤 두 폭을 다시 실행해 콘솔 오류 0과 같은 줄을 확인했다.
  - 후속 1의 다섯 항목이 모두 들어간 마지막 코드로 다시 한 확인(두 폭):
    - 스크린샷: `detail6-records-{1280,375}.png`를 다시 찍고 `detail6-records-evaluation-{1280,375}.png`(최현우의 `면접 1회차 · 합격` 줄을 Enter로 펼침)를 더했다. 네 장을 한 장씩 보았다. 그 두 상태의 전체 점검: 글자 크기와 굵기는 위와 같고 문서·패널 넘침 0, 패널 밖 상자 0, 겹친 형제 0. `연락 기록` 접힘 상자 안쪽의 `scrollWidth`만 8px 큰 것은 처음 보고와 같다(`dev`에도 있는 폼 제목 줄의 -8px 여백). 움직임 줄이기 설정에서 줄을 펼치면 실행 중인 애니메이션이 0이고 화살표 전환 시간도 0s이며 내용은 그대로 나온다.
    - 평가 줄(항목 1)의 시나리오를 다시 실행해 앞의 결과와 달라진 것이 강채원의 `이전 면접 일정:` 줄 하나(`기록 7`이 `기록 8`)뿐임을 확인했다. 작성 전인 면접 평가 폼의 근거에 `면접 초안 메모`를 쓰고, 기록에서 서류 평가를 수정해 저장한 뒤 돌아온 면접 평가 폼에 그 글이 남아 있었다.
    - 메뉴와 작업 폼(항목 3·4)의 시나리오를 다시 실행해 앞의 결과와 전부 같았다. 블록이 없는 불합격 지원자(강채원)에서 `연락 기록`을 펼쳐도 빈 블록이 생기지 않고, 메뉴의 `지원 정보 편집`을 열면 `연락 기록`이 접히고 블록 자리에 그 폼이 나오며, `연락 기록`을 다시 펼치면 블록이 다시 숨는다.
    - 시드 판정(항목 5)을 화면에서 대조했다(1280px). 신지훈은 기술에 `웹 접근성`이 있고 그 요건이 `서류 · 충족 · 이력서 · 웹 접근성`, 불합격 근거는 `React 3년 이상 · 미충족 · 경력 2년`이다. 배지우는 기술이 `Vue · TypeScript`이고 `웹 접근성`·`디자인 시스템`이 `미확인`이다. 문준영·강채원·장예린·송지은도 기술·경력과 어긋나는 판정이 없고, 강동현은 서류·면접 모두 `합격`에 머리 줄이 `처우에서 불합격 · 12.20 · 처우 조건 불일치`다.
  - 알려 둘 것: 만든 줄의 날짜가 미래일 수 있다(예: 닫힌 입사 계획은 입사 예정일로 정렬됨. 예정인 연락 줄도 같은 방식이다). `지원 상태 관리`로 오퍼 거절을 기록하면 저장 로직이 `오퍼 …` 이력 줄을 쓰지 않으므로 거절된 오퍼는 `종료된 오퍼 이력:` 줄로 나온다. 지난 일정의 장소·링크는 `origin/dev`도 보이지 않던 값이라 싣지 않았다. 끝났다가 닫힌(완료 뒤 비활성) 업무는 완료 줄 하나로 나오고 `종료된 업무 이력` 표시는 따로 붙지 않는다.
  - 하지 않은 것(`미검증`): Safari·Firefox, 스크린리더 낭독, 실제 기기. 과제가 있는 포지션의 과제 줄은 테스트로만 확인했다(시드에 과제가 있는 포지션이 없다).
- 1차 리뷰 후속 1 보완 — 닫힌 오퍼와 입사 계획의 줄(`fix(stage-fit-detail)` 커밋): 보고서에 넣을 "`origin/dev`가 보이던 값 → 지금 자리" 표를 브라우저에서 대조하다 찾았다. 앱에서 저장한 오퍼와 입사 계획이 철회나 오퍼 거절로 닫히면(`active: false`) 그 저장의 이력 줄이 `입사 예정 2027-01-18 · 실제 미입사`, `오퍼 지원자 수락 · …` 그대로여서, `origin/dev`가 `종료된 입사 계획 …`·`종료된 오퍼 이력: …`으로 보이던 "닫혔다"는 상태가 화면 어디에도 없었다. 이력 줄이 없는 경우에는 앞 커밋에서 이미 그 문구였다.
  - 고친 뒤: 닫힌 오퍼와 입사 계획의 줄은 이력 줄이 있든 없든 `origin/dev` 목록의 문구로 읽힌다. `종료된 입사 계획 2027.01.18 · 실제 미입사`, `종료된 오퍼 이력: 연봉 7,200만 원 · 지원자 수락 · 응답 기한 2026-12-30 · 사이닝 보너스 합의`. 줄 수와 그 줄의 날짜·작성자는 그대로다. 오퍼 거절은 오퍼 폼으로 기록하든 `지원 상태 관리`로 기록하든 같은 문구가 된다. 그 앞 저장의 줄(`입사 예정 2027-01-11 · 실제 미입사`, `오퍼 제안 완료 · …`)과 진행 중인 값의 줄은 바꾸지 않았다. 새 문구는 없다.
  - 앞 기록에서 달라진 것: "입사 줄은 값이 다 있어 그대로다"와 "철회로 끝내면 오퍼와 입사 계획은 이미 있던 줄 그대로다"는 닫힌 값에는 더 맞지 않는다(줄은 그대로 한 줄이고 문구가 위처럼 바뀐다).
  - 테스트: `applicantSelectors.test.ts`의 `review 1, record rows: what was saved in the app …`에서 철회 뒤의 줄과 오퍼 폼 거절의 줄 기대값을 먼저 고치고 `npx vitest run src/features/recruitment-board/model/applicantSelectors.test.ts -t "what was saved in the app"`를 실행해 실패를 확인했다(기대 `종료된 입사 계획 2026.11.09 · 실제 미입사`, 받은 값 `입사 예정 2026-11-09 · 실제 미입사`). 구현 뒤 그 파일 21개 통과.
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `npm run test`는 1분 load average 3.42에서 종료 코드 0, 24파일 475개 통과(42.26초). `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다(이 기록을 쓴 뒤 실행).
  - 브라우저 확인(앞과 같은 방식, 1280px와 375px에서 같은 결과). 자정을 넘겨 실행해서 날짜가 앞 기록보다 하루씩 뒤다(시드는 실행한 날을 기준으로 만들어진다).
    - 기록 줄 시나리오를 다시 실행했다. 철회 뒤 `기록 18`에서 위 두 줄이 그 문구로 나오고, 나머지 줄과 블록, `기록 N`, 글자 크기와 굵기, 넘침 0, 가장 높은 줄(375px 60px)은 앞과 같다.
    - `origin/dev` 패널이 보이던 값을 저장된 지원자 데이터에서 하나씩 뽑아 지금 패널의 어느 자리에 있는지 찾았다. 대상은 시드 그대로인 정소윤(최종합격)과 강채원(불합격), 앱에서 손댄 이하은(일정 변경 뒤, 최종합격까지 진행하고 연락·메모·전화번호·마감일을 저장한 뒤, 철회 뒤)이다. 머리·블록·요건·오른쪽 상자·기록 줄(평가 줄은 하나씩 펼쳐서)·바닥 줄·`⋯` 메뉴·편집 폼의 값을 모았다. 어디에도 없는 값은 `지원 ID`(다른 지원이 없는 지원자)와 `포지션별 전형 기준`뿐이고 둘 다 이슈가 뺀 것이다. 문구가 바뀐 이력 줄은 평가 저장 줄(평가 줄이 됨), 오퍼 줄(응답 기한이 붙음), 닫힌 오퍼·입사 계획 줄(위 문구)이다. 표는 후속 보고서에 있다.
    - 스크린샷 네 장(`detail6-records-{1280,375}.png`, `detail6-records-evaluation-{1280,375}.png`)을 이 코드로 다시 찍어 한 장씩 보았고, 그 상태의 전체 점검과 메뉴·작업 폼, 평가 줄, 시드 판정 시나리오를 다시 실행해 날짜 말고는 앞의 결과와 같았다.
  - 콘솔 오류에 대해 앞 기록을 바로잡는다. `Failed to update a ServiceWorker … Not found`가 기다림을 넣은 뒤에도 기록 줄 시나리오의 1280px 실행에서 한 번 더 났고, 같은 코드로 다시 실행했을 때와 다른 실행들에서는 0이었다. 그러니 "등록 도중에 넘어간 탓"이라는 앞의 설명은 맞지 않거나 모자라다. 확인한 것: `public/mockServiceWorker.js`는 마지막 화면이 닫히면 스스로 등록을 해제하고, `msw` 2.15.0은 다음 화면에서 등록 갱신을 기다리지 않고 요청한다. 두 파일 모두 이 PR이 바꾸지 않았다. 점검 스크립트가 주소로 화면을 통째로 바꿀 때 두 동작이 겹쳐서 난다는 것은 추측이다(일부러 다시 일으키지는 못했다).
  - 알려 둘 것: 닫힌 뒤에도 완료된 업무의 줄은 `후속 업무 완료 · 결과 통보 · 2026.12.24` 그대로다(이름·기한·완료가 있고 `종료된 업무 이력` 표시는 없다). 앱에서 마감일을 12.28로 저장한 최종합격 지원자는 블록의 기한 알약이 `오늘`(후속 업무 기한)이고, 12.28은 `담당 업무 편집` 폼의 `마감일` 칸에서만 보였다. 이슈가 지원 정보 상자의 마감일 줄을 뺀 결과다.
- 2차 리뷰 후속 2 — 블록이 보이는 일정·오퍼의 저장 줄(`fix(stage-fit-detail)` 커밋): 후속 1이 일정 저장 줄에 방식·면접관을, 오퍼 저장 줄에 응답 기한을 붙였는데, 그 일정이나 오퍼를 블록이 지금 보이는 동안에도 붙여서 같은 값이 블록과 기록 양쪽에 나왔다.
  - 고친 뒤: 블록이 지금 보이는 일정과 오퍼의 저장 줄은 저장할 때 쓰인 문구 그대로다(`면접 1회차 일정 확정 · 2026-10-08 14:00–15:00`, `오퍼 제안 완료 · 연봉 6,000만 원 · `. 사유가 비면 끝에 가운뎃점이 남는 것까지 저장된 이력 문구 그대로다). 그 값이 블록에서 사라진 뒤(다른 저장으로 바뀜, 단계 이동, 종료)에만 줄에 방식·면접관이나 응답 기한이 붙는다. 저장 줄 자체는 지우지 않았다(누가 언제 저장했는지가 그 줄에 있다). 입사 줄은 원래 문구 그대로라 손대지 않았다.
  - 앞 기록에서 달라진 것: 후속 1의 "그 저장이 남긴 이력 줄이 있으면 … 줄에 없던 값을 싣는다"는 블록이 보이지 않는 값에만 맞다. "일정을 … 확정으로 바꾸면 그 저장의 줄에 `· 대면 면접 · 박민지`가 붙고"는 그 일정이 블록에서 사라진 뒤의 일이다.
  - 테스트: `applicantSelectors.test.ts`에 `review 2, record rows: the line of a save keeps its own words while the block shows that interview or offer …`를 더했다(실제 저장 함수로 일정 저장, 일정 변경, 처우협의 이동, 오퍼 제안, 다른 조건으로 수락, 최종합격 이동을 거치며 단계마다 블록과 줄을 대조한다). 구현 전에 테스트만 넣고 `npx vitest run src/features/recruitment-board/model/applicantSelectors.test.ts -t "review 2, record rows: the line of a save"`를 실행해 실패를 확인했다(기대 `면접 1회차 일정 확정 · 2026-10-08 14:00–15:00`, 받은 값은 그 뒤에 ` · 대면 면접 · 박민지`가 붙음).
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 5.15에서 `npm run test` 종료 코드 0, 24파일 477개 통과(44.57초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 브라우저 확인은 후속 2의 커밋이 모두 들어간 화면으로 하고 아래에 적는다.
- 2차 리뷰 후속 2 — 평가를 고치는 동안의 제목과 `취소`(`fix(stage-fit-detail)` 커밋): 제출된 평가를 고치는 동안(`다시 평가`, 블록과 기록 줄의 `평가 수정`) 블록 제목이 다음 할 일(`면접 일정 등록`, `입사 확인`) 그대로라 어느 평가를 고치는지 화면에 보이지 않았고, 패널을 닫는 것 말고는 돌아갈 길이 없었다.
  - 고친 뒤: 고치는 동안 블록 제목은 `{단계 이름[ n회차]} 평가 수정`이다(`서류검토 평가 수정`, `면접 1회차 평가 수정`. 기록 줄과 폼의 접근 이름 `… 피드백`이 쓰는 `stageLabelForEvaluation`을 같은 평가에 쓴다). 다음 할 일의 기한 알약, 값 줄, 후속 업무 줄, 작업 버튼은 보이지 않고 저장하거나 취소하면 돌아온다. 바닥 줄 맨 왼쪽에 `취소`가 있다(확인 창의 `취소`와 같은 낱말, 같은 `outline` 버튼). 누르면 저장하지 않고 고치기 전 화면으로 돌아가고, 쓰던 값은 그 평가의 초안으로 남고, 포커스는 폼을 연 버튼으로 간다(기록 줄이 펼쳐져 있으면 그 줄의 `평가 수정`, 접혔으면 그 줄. `기록`이 접혔으면 다시 편다. 블록에서 열었으면 블록의 `다시 평가`·`평가 수정`). 이 단계의 평가를 처음 쓰는 폼은 그대로다(제목 그대로, `취소` 없음). Esc는 전과 같이 패널을 닫는다.
  - 이슈에 없어 정한 것: (1) 후속 업무 줄도 다음 할 일의 줄이라 함께 숨겼다. (2) `⋯ → 단계 이동`으로 바닥 줄이 이동 줄인 화면에서 지난 평가를 고치다 취소하면 이동 줄이 돌아온다(고치는 폼에 값을 써도 그렇다). (3) 고치는 도중 `⋯ → 단계 이동`을 고르면 `취소`와 같이 고치기를 떠나(초안은 남는다) 이동 줄로 간다. 전에는 고치던 폼의 줄이 남고 바닥 줄만 이동 줄이 됐는데, 그대로 두면 `취소`가 없는 고치기 화면이 생긴다. 처음 쓰는 평가에서 `단계 이동`은 전과 같다(폼의 줄이 남는다). (4) 760px 미만에서는 결과 세 칸이 `취소`와 같은 모양으로 붙어 보여 `취소` 오른쪽을 8px 더 띄웠다. (5) 결과 글자가 칸 안에서 줄바꿈되지 않게 했다(`취소`가 들어가 칸이 좁아진 320px에서 `불합격`이 두 줄로 꺾였다).
  - 앞 기록에서 달라진 것: `[requirement-judgement]` 절 후속 1의 "작성 전인 평가의 폼은 수정을 저장하거나 패널을 다시 열면 돌아온다(다시 평가 폼에 취소를 두지 않는다는 결정을 따랐다)"는 이제 맞지 않는다. 2차 리뷰 뒤 조율 세션이 그 결정을 바꿨고 `취소`로 돌아온다. 이 절 `AI 출력 요지`의 "폼이 열린 동안 그 버튼은 숨는다"는 이제 블록의 작업 버튼 전부에 해당한다.
  - 테스트: `ApplicantDetail.test.tsx`에 `review 2: …` 4개를 더했다(`다시 평가`로 연 고치기의 제목·숨는 내용·바닥 줄 순서·취소 뒤 화면·초안·포커스, 블록의 `평가 수정`과 면접 회차 제목, 처음 쓰는 폼에는 `취소`가 없고 기록 줄에서 연 고치기의 포커스 세 경우, 이동 줄의 복원과 고치는 중 `단계 이동`). 구현 전에 테스트만 넣고 `npx vitest run src/features/recruitment-board/components/ApplicantDetail.test.tsx -t "review 2"`를 실행해 4개 모두 실패를 확인했다(종료 코드 1. 제목이 `후속 업무 처리`·`2일 지연` 그대로이고 값 줄·후속 업무 줄·버튼이 남으며 바닥 줄에 `취소`가 없음). 구현 뒤 같은 파일 37개 통과. 이어서 구현을 한 군데씩 되돌린 12가지(포커스를 돌려주지 않음, 고치기를 열 때 이동 줄을 지움, 고치는 값 입력이 이동 줄을 지움, `단계 이동`이 고치기를 떠나지 않음, 후속 업무 줄·값 줄·버튼·다음 할 일 제목을 남김, 포커스를 늘 줄로 보냄, `기록`을 다시 펴지 않음, `취소`를 폼에 넘기지 않음, 취소가 초안을 지움)에서 각각 1개 이상 실패했다. 다음 할 일 제목을 남긴 경우는 처음에 통과해, 테스트가 블록의 제목을 모두 읽게 고친 뒤 4개 실패를 확인했다. 바닥 줄의 배치(CSS)는 jsdom이 스타일시트를 읽지 않아 아래 브라우저 측정으로만 확인했다.
  - 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 1280px와 375px에서 같은 결과, 콘솔 오류 0):
    - 김민지(서류검토, 보류로 저장한 뒤 `다시 평가`): 제목이 `전형 진행 검토`+`2일 지연`에서 `서류검토 평가 수정`으로 바뀌고(같은 자리, 16px/24px 600), `확인할 것` 줄과 버튼 둘(`다시 평가`, `평가 계획·재평가`)이 사라지며, 바닥 줄은 `취소`, `다음에 확인할 것`, 결과 셋, `평가 저장`이다. 결과를 `합격`으로 바꾸고 수정 사유와 근거를 쓴 뒤 `취소`를 누르면 제목·알약·줄·버튼·이동 줄이 고치기 전과 같고 포커스는 `다시 평가`에 있다. 다시 열면 쓴 값이 그대로이고, Esc로 패널을 닫은 뒤 주소로 다시 열어도 그대로다. 저장하면 `기록 4` 그대로이고 블록이 돌아와 `평가 수정` 버튼이 생긴다.
    - 조상우(서류검토 합격, 키보드만): Tab 두 번에 블록의 `평가 수정`, Enter로 열리고 포커스는 첫 판정, Tab 열 번(나머지 판정과 근거 입력, `우대 1`, `수정 사유`, `이력서`, `기록 4`)에 `취소`, Enter로 닫히고 포커스는 `평가 수정`. Space로 눌러도 같다.
    - 이하은(면접, 면접 평가 작성 전, 일정 있음): 처음 쓰는 폼은 제목 `평가 작성`+`오늘`이고 바닥 줄에 `취소`가 없다. `서류검토 · 합격` 줄을 Enter로 펴고 Tab 두 번(`우대 1`, `평가 수정`) 뒤 Enter를 누르면 제목이 `서류검토 평가 수정`이 되고 일정 줄 셋과 버튼 둘이 사라진다. Tab 여덟 번에 `취소`, Enter를 누르면 면접 폼·제목·일정 줄이 돌아오고 포커스는 그 줄의 `평가 수정`이다. 고치는 동안 줄을 접었으면 포커스는 그 줄, `기록`을 접었으면 `기록`이 펴지고 줄의 `평가 수정`이다. `단계 이동`으로 이동 줄을 띄운 뒤 고치다(값도 씀) 취소하면 이동 줄 그대로다. 고치는 중 메뉴의 `단계 이동`을 고르면 고치기가 끝나고 이동 줄에 포커스가 가며, 다시 열면 쓴 사유가 그대로다.
    - 오유나(처우협의)의 `면접 1회차 · 합격` 줄: 제목 `면접 1회차 평가 수정`, 폼 이름 `면접 1회차 피드백`. 취소하면 `오퍼 응답 확인`+`01.04`, 오퍼 줄 셋, 버튼 둘, 이동 줄이 돌아온다. 정소윤(최종합격, 바닥 줄 없음): 고치는 동안만 바닥 줄이 있고 취소하면 없어지며 포커스는 줄의 `평가 수정`이다.
    - 바닥 줄 측정: 1280px는 한 줄 57px이고 `취소`(50.2×32px, 14px/500, 테두리 1px `rgb(212, 212, 216)`)가 안쪽 여백 왼쪽 끝에, 결과(194.7px)와 `평가 저장`(77.8px)이 오른쪽 끝에 있다. `보류`의 입력(404.3px)은 그 사이를 채우고, `보류`를 고르고 풀어도 `취소`의 자리는 같다. 375px는 `합격`일 때 한 줄 57px(`취소` 50.2px, 16px 띄고 결과 160px, 8px 띄고 `평가 저장` 77.8px), `보류`일 때 입력(312px)이 윗줄인 두 줄 97px다. 처음 쓰는 폼의 바닥 줄(결과 194.7px·226.2px, `평가 저장` 77.8px)은 기준 커밋과 찍은 화면이 같다. 겹침과 글자 잘림 0, 문서와 패널의 가로 넘침 0, 패널 밖으로 나간 요소 0, 글자 크기 {12, 14, 16, 20}px, 굵기 {400, 500, 600}. 360px와 320px에서도 줄 수가 375px와 같고 넘침 0이다(320px의 결과 칸은 글자 너비까지 줄어든다).
    - 움직임: 고치기를 열 때와 취소할 때 도는 애니메이션은 `fade`(`opacity`) 넷뿐이고 끝난 뒤 0이다. 움직임 줄이기 설정에서는 0이고 화면과 포커스는 같다.
  - 후속 2의 나머지 브라우저 확인(같은 서버, 두 폭에서 같은 결과, 콘솔 오류 0):
    - 평가 한 줄(권수아, 면접): `면접 1회차`를 두 번(합격 → 보류 → 합격), `서류검토`를 한 번 고치는 동안 `기록 6` 그대로이고 평가 줄은 둘, `피드백 작성`·`피드백 수정` 줄은 없다(저장된 이력에는 수정 이벤트 3건이 있다). 펼친 `면접 1회차 · 합격` 줄 안에 `이전 평가: 합격 · 박민지 · 수정 사유: 보류로 정정`과 `이전 평가: 보류 · 김하나 · 수정 사유: 합격으로 정정`이 있다. 강채원의 면접 평가를 두 번 고쳐도 `기록 8` 그대로다.
    - 저장 줄(같은 지원자): 일정을 16:00–17:00 확정으로 저장하면 블록이 그 일정을 보이는 동안 줄은 `면접 1회차 일정 확정 · 2026-12-22 16:00–17:00`(저장된 이력 문구와 같음)이고, 처우협의로 옮긴 뒤에는 뒤에 ` · 대면 면접 · 박민지`가 붙는다. 오퍼를 제안 완료로 저장하면 `오퍼 제안 완료 · 연봉 7,000만 원 · `(저장된 문구와 같음)이다. 수락으로 다시 저장하면 새 줄 `오퍼 지원자 수락 · 연봉 7,000만 원 · 사이닝 보너스 합의`가 문구 그대로이고, 블록이 더는 보이지 않는 앞 저장의 줄에는 `응답 기한 2026-12-31`이 붙는다. 최종합격으로 옮기면 수락 줄에도 응답 기한이 붙는다.
    - 근거 줄바꿈: `[requirement-judgement]` 절의 측정을 이 커밋의 코드로 다시 해 같은 값을 얻었다(근거가 짧은 줄 40px, 130자 근거의 말줄임과 넘침 0).
  - 스크린샷: 지난 평가를 고치는 화면 `detail6-evaluation-revise-{1280,375}.png`를 더했다. 기존 `detail6-*` 20장은 2차 리뷰 기준 커밋(`96f5257`)과 이 커밋의 코드를 같은 날 같은 절차로 찍어 픽셀을 비교했다. 375px 10장은 차이 0, 1280px 10장은 색 레벨 차 5 이하(대부분 1)의 렌더링 차이뿐이고 기록 줄의 글자도 같아서 다시 찍지 않았다.
  - 알려 둘 것: 같은 단계·회차의 평가가 둘이면(재평가) 제목이 같다. 어느 것인지는 펼친 기록 줄의 날짜와 결과로 구분된다.
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 2.85에서 `npm run test` 종료 코드 0, 24파일 481개 통과(41.51초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만).
  - 하지 않은 것(`미검증`): Safari·Firefox, 스크린리더 낭독, 실제 기기.
- 2차 리뷰 후속 2 — 측정 비교표를 다시 잼(기록만 바꾼 `docs(stage-fit-detail)` 커밋): 후속 2의 커밋이 모두 들어간 코드(`0c96347`)에서 위의 측정 비교표를 같은 스크립트로 다시 쟀다(헤드리스 Chrome을 CDP로 조작, 1280px, 개발 서버 5341 실패율 0, 콘솔 오류 0).
  - 결과: 108줄 가운데 103줄이 같고 5줄이 다르다. 위의 "108줄 가운데 104줄이 같다. 다른 4줄은 …"에서 다른 줄이 하나 늘었다. 늘어난 줄은 `근거 넘침`(시안 `ellipsis nowrap`, 구현 `clip normal`)이고, 2차 리뷰 뒤 이슈가 긴 근거를 자르지 않고 줄을 바꾸기로 정한 곳이다(`[requirement-judgement]` 절의 "근거를 자르지 않음"). 앞의 4줄은 그대로다.
  - 나머지 107줄은 시안과 구현의 값이 12월 23일에 잰 출력과 글자까지 같다(두 출력을 `diff`로 비교해 `근거 넘침` 한 줄만 달랐다). 읽기 줄 높이 40px, 판정 칸 104px, 칸 사이 8px, 바닥 줄의 안쪽 여백·정렬과 평가 결과 버튼의 값, 블록 제목과 알약의 값이 여기에 든다.
  - 검증: 코드는 바꾸지 않았다. `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다(이 기록을 쓴 뒤 실행).
- 3차 리뷰 후속 3 — 초안을 저장하지 못한 고치기는 떠나기 전에 묻는다(`fix(stage-fit-detail)` 커밋): 3차 리뷰 지적 2. `sessionStorage`가 초안을 받지 않으면 폼에 `임시 저장에 실패했습니다. 창을 닫기 전에 저장해 주세요.`가 뜨고 패널 닫기는 버리기 전에 묻는데(`canLeave`), 후속 2가 넣은 `취소`와 고치는 중의 `⋯ → 단계 이동`은 묻지 않고 폼을 닫아 쓴 내용이 사라졌다.
  - 고친 뒤: 고치던 평가 폼의 초안이 저장되지 않은 채로 `취소`나 `⋯ → 단계 이동`을 누르면 패널 닫기와 같은 확인 창(`작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?`, 기존 문구)이 먼저 뜬다. 거절하면 고치기가 그대로 남고(쓴 값, 제목, 바닥 줄), 수락하면 전과 같이 떠난다. 초안이 저장됐으면 전과 같이 묻지 않는다.
  - 이슈에 없어 정한 것: (1) 묻는 기준은 떠나는 폼, 곧 평가 폼의 초안 실패다. 패널의 다른 작업 폼이 초안을 저장하지 못했어도 그 폼은 `취소`·`단계 이동` 뒤에 화면에 남으므로 묻지 않는다(패널 닫기는 전과 같이 모든 폼을 본다). (2) `단계 이동`을 거절하면 메뉴는 닫히고 포커스는 고치던 폼의 첫 입력으로 간다. 누른 메뉴 항목이 메뉴와 함께 사라져 포커스를 둘 곳이 필요했고, 고치기를 열 때 포커스가 가는 자리와 같다. `취소`를 거절하면 포커스는 `취소`에 그대로 있다. (3) 이 단계의 평가를 처음 쓰는 폼에서 고른 `단계 이동`은 폼이 화면에 남으므로 전과 같이 묻지 않는다.
  - 앞 기록에서 달라진 것: 위 후속 2의 "쓰던 값은 그 평가의 초안으로 남고"와 "(3) … 고치기를 떠나(초안은 남는다)"는 초안이 저장될 때의 일이다. 저장되지 않았으면 이제 떠나기 전에 묻는다.
  - 범위 밖이라 만들지 않고 보고한 것: 폼에 쓴 내용이 있는 채로 기록의 다른 평가 줄에서 `평가 수정`을 누르면(고치던 평가에서 다른 평가로, 또는 처음 쓰는 폼에서 지난 평가로) 폼이 바뀌는데 이 경로도 묻지 않는다. 초안을 저장하지 못한 상태면 쓴 내용이 사라진다(임시 테스트로 확인하고 테스트는 지웠다: 확인 창 0회, 돌아오면 수정 사유가 비고 처음 쓰던 폼의 근거가 저장된 값으로 돌아감). 후속 1의 `84bd3e5`부터 있던 경로이고 지적 2가 정한 두 경로가 아니라 손대지 않았다.
  - 테스트: `ApplicantDetail.test.tsx`에 `review 3: …` 3개를 더했다(`취소`: 거절하면 화면·값·포커스 그대로, 수락하면 고치기 전 화면과 포커스이고 다시 열면 값이 없음, 초안이 저장되면 묻지 않고 초안이 남음 / `단계 이동`: 거절하면 메뉴가 닫히고 고치기는 그대로이며 포커스는 폼 안, 수락하면 이동 줄과 그 포커스, 처음 쓰는 폼에서는 묻지 않음 / 다른 폼의 초안 실패에는 묻지 않음). 구현 전에 앞의 둘만 넣고 `npx vitest run src/features/recruitment-board/components/ApplicantDetail.test.tsx -t "review 3"`를 실행해 둘 다 실패를 확인했다(종료 코드 1, `expected "bound " to be called 1 times, but got 0 times`). 셋째는 묻는 범위를 좁힌 것을 고정하는 테스트라 고치기 전 코드에서는 통과하고, 변이로 확인했다. 구현 뒤 한 군데씩 바꾼 7가지(`취소`가 묻지 않음, `단계 이동`이 묻지 않음, 처음 쓰는 폼에서도 물음, 거절 뒤 포커스를 옮기지 않음, `취소`가 모든 폼을 봄, `단계 이동`이 모든 폼을 봄, 확인이 좁힌 범위를 무시함)에서 각각 1개 실패했다. 포커스를 옮기지 않는 경우는 처음에 통과했다(고치기를 열 때 예약된 포커스 이동이 뒤늦게 들어와 가렸다). 여는 포커스가 자리 잡은 뒤 메뉴 항목에 포커스를 두고 누르게 테스트를 고친 뒤 실패를 확인했다.
  - 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 1280px와 375px에서 같은 결과, 콘솔 오류 0, 문서와 패널의 가로 넘침 0). 페이지에서 `sessionStorage.setItem`만 실패하게 하고, 브라우저의 실제 확인 창을 CDP로 거절·수락했다. 권수아(면접).
    - `취소`(블록의 `평가 수정`으로 연 `면접 1회차 평가 수정`에 수정 사유와 근거를 씀. 폼에 `임시 저장에 실패했습니다. …`가 뜨고 저장된 초안은 0건): 마우스로 눌러 거절하면 확인 창 1회, 화면과 쓴 값이 그대로이고 포커스는 `취소`다. Enter로 눌러 거절해도 같다. 수락하면 고치기 전 화면(제목 `전형 진행 검토`+`12.26`, 이동 줄)이고 포커스는 블록의 `평가 수정`이며, 다시 열면 수정 사유가 비고 근거는 저장된 값이다.
    - `⋯ → 단계 이동`(기록의 `서류검토 · 합격` 줄에서 연 고치기에 수정 사유를 씀): 거절하면 확인 창 1회, 메뉴가 닫히고 화면과 쓴 값이 그대로이며 포커스는 폼의 첫 판정(`충족`)에 있고 바닥 줄에 가리지 않는다. 수락하면 폼이 없어지고 바닥 줄이 이동 줄이며 포커스는 `이동할 단계`다.
    - 초안이 저장될 때: `취소`는 확인 창 없이 닫히고 포커스는 그 줄의 `평가 수정`이며, 다시 열면 쓴 사유가 그대로다. `단계 이동`도 확인 창 없이 이동 줄로 간다.
    - 패널 닫기(Esc)는 전과 같이 묻고, 거절하면 패널과 쓴 값이 남는다.
  - 스크린샷: 화면이 바뀌지 않아 `detail6-*`를 다시 찍지 않았다(확인 창은 브라우저의 기본 창이다).
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 5.62에서 `npm run test` 종료 코드 0, 24파일 485개 통과(43.01초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만).
  - 하지 않은 것(`미검증`): Safari·Firefox(확인 창이 닫힌 뒤의 포커스는 브라우저마다 다를 수 있다), 스크린리더 낭독, 실제 기기.
- 3차 리뷰 후속 3b — 기록의 다른 평가 줄에서 누른 `평가 수정`도 떠나기 전에 묻는다(`fix(stage-fit-detail)` 커밋): 위 후속 3에서 범위 밖이라 보고만 한 셋째 경로다. 조율 세션이 고치기로 정했다. 평가 폼에 쓴 내용의 초안이 저장되지 않은 채로 `기록`의 다른 평가 줄에서 `평가 수정`을 누르면 `revise`가 묻지 않고 폼을 바꿔 쓴 내용이 사라졌다.
  - 고친 뒤: 그때 `취소`·`⋯ → 단계 이동`과 같은 확인 창(`작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?`, 기존 문구)이 먼저 뜬다. 거절하면 지금 폼이 쓴 값과 함께 그대로 남고, 수락하면 전과 같이 그 평가의 고치기로 바뀐다. 초안이 저장됐으면 전과 같이 묻지 않는다. 고치던 평가에서 다른 평가로 갈 때도, 이 단계의 평가를 처음 쓰는 폼에서 지난 평가로 갈 때도 묻는다(뒤의 것도 조율 세션이 의도한 것이다). 새 화면 문구는 없다.
  - 구현: `revise`가 첫 줄에서 `canLeave(EVALUATION)`를 거친다. 블록의 `다시 평가`·`평가 수정`도 `revise`를 지나지만 그 버튼은 평가 폼이 화면에 없을 때만 나온다(대기 중인 평가가 있으면 블록이 그 버튼을 내지 않고, 고치는 중에는 블록에 버튼이 없다). 그래서 거기서는 묻는 일이 없다. 이 문장은 코드를 읽어 확인한 것이다.
  - 이슈에 없어 정한 것: 거절하면 포커스는 누른 `평가 수정`에 그대로 있다(그 버튼은 화면에 남는다. `취소`를 거절했을 때와 같다). 묻는 일이 무엇을 바꾸기보다 먼저라, 거절한 뒤에도 고치던 평가의 `취소`는 그 평가를 연 줄로 돌아간다.
  - 앞 기록에서 달라진 것: 위 후속 3의 "범위 밖이라 만들지 않고 보고한 것"은 이 커밋부터 맞지 않다. 그 경로도 이제 묻는다.
  - 조율 세션이 그대로 두기로 한 것: 후속 3의 저장 시각(`bb86da9`), ID 없이 날짜만 있는 예전 이력 줄(같은 날의 순서를 따로 맞추지 않는다. 저장 키가 이 PR에서 새로 생겨 그런 줄은 로컬 테스트 데이터에만 있다), 후속 3에서 정한 (1)~(3), `2c07493`의 커밋 메시지.
  - 테스트: `ApplicantDetail.test.tsx`에 `review 3b: …` 1개를 더했다. 서류검토와 면접 1회차를 제출했고 면접 2회차를 처음 쓰는 지원자다(처음 쓰는 폼에서: 거절하면 확인 창 1회, 화면과 쓴 근거 그대로, 포커스는 누른 버튼. 수락하면 `서류검토 평가 수정`과 그 폼 안의 포커스 / 고치던 평가에서 다른 평가로: 거절하면 화면과 수정 사유 그대로, 수락하면 `면접 1회차 평가 수정` / 거절한 뒤 `취소`하면 포커스가 그 평가를 연 줄로 감 / 초안이 저장되면 묻지 않고 바뀜). 구현 전에 `npx vitest run src/features/recruitment-board/components/ApplicantDetail.test.tsx -t "review 3b"`를 실행해 실패를 확인했다(종료 코드 1, `expected "bound " to be called 1 times, but got 0 times`). 구현 뒤 `revise`를 한 군데씩 바꾼 4가지(묻지 않음, 연 줄을 적어 둔 뒤에 물음, 모든 폼을 봄, 거절하면 포커스를 폼으로 옮김)에서 각각 1개 실패했다. 묻지 않는 경우는 `bd838d1`의 `revise`와 같은 코드이고 위와 같은 메시지로 실패했다. 모든 폼을 보는 경우는 후속 3의 `review 3: the question is about the form being left …`가 잡는다.
  - 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 개발 서버 5341 실패율 0, 1280px와 375px에서 같은 결과, 콘솔 오류 0, 문서와 패널의 가로 넘침 0). 페이지에서 `sessionStorage.setItem`만 실패하게 하고, 브라우저의 실제 확인 창을 CDP로 거절·수락했다. 권수아(면접).
    - 고치던 평가에서 다른 평가로(기록의 `서류검토 · 합격` 줄에서 연 고치기에 수정 사유를 씀. 폼에 `임시 저장에 실패했습니다. …`가 뜨고 저장된 초안은 0건): `면접 1회차 · 합격` 줄의 `평가 수정`을 마우스로 눌러 거절하면 확인 창 1회, 화면과 쓴 값이 그대로이고 포커스는 누른 버튼이다. Enter로 눌러 거절해도 같다. 수락하면 제목이 `면접 1회차 평가 수정`이고 포커스는 그 폼의 첫 판정(`충족`)이다. 그 뒤 서류검토 고치기를 다시 열면 수정 사유가 비어 있다.
    - 거절한 뒤의 `취소`: 면접 1회차 고치기에 수정 사유를 쓰고 서류검토 줄의 `평가 수정`을 거절한 다음 `취소`를 수락하면, 고치기 전 화면이고 포커스는 `면접 1회차 · 합격` 줄이다.
    - 초안이 저장될 때: 확인 창 없이 다른 평가의 고치기로 바뀌고, 돌아오면 쓴 사유가 그대로다.
    - 처음 쓰는 폼에서(`면접 일정 관리`로 2회차를 등록해 `면접 2회차 피드백`을 쓰는 상태에서 근거를 고쳐 씀): 서류검토 줄의 `평가 수정`을 거절하면 확인 창 1회, 화면과 쓴 근거가 그대로이고 포커스는 누른 버튼이다. 수락하면 `서류검토 평가 수정`이고, `취소`로 돌아오면(확인 창 없음) 처음 쓰는 폼의 근거는 쓰기 전 값이다.
  - 스크린샷: 화면이 바뀌지 않아 다시 찍지 않았다(확인 창은 브라우저의 기본 창이다).
  - 이 커밋의 검증: `npm run lint` 종료 코드 0. 1분 load average 3.81에서 `npm run test` 종료 코드 0, 24파일 486개 통과(42.36초). `npm run build` 종료 코드 0(청크 500kB 초과 경고만).
  - 하지 않은 것(`미검증`): Safari·Firefox(확인 창이 닫힌 뒤의 포커스는 브라우저마다 다를 수 있다), 스크린리더 낭독, 실제 기기.
- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(stage-fit-detail): 상세 패널 왼쪽 단을 단계에 맞는 지금 할 일 블록 하나로 바꾸고 평가 결과와 저장을 바닥 줄로 옮김

  - 다음 할 일·평가·일정 구역 대신 제목과 기한, 그 단계의 면접 일정·오퍼·입사 예정일, 작업 버튼을 한 블록에 두어, 패널을 열면 지금 할 일 하나만 보이게 함
  - 평가 결과와 평가 저장을 바닥 줄에 두고, 저장하면 단계는 그대로 둔 채 바닥 줄이 단계 선택과 이동으로 바뀌며 결과에 맞는 단계가 골라지게 함
  - 면접 일정에 장소 또는 화상 링크를 더하고, 처우협의·최종합격 시드에 오퍼와 입사 예정일을 넣음
  - 패널의 알림이 바닥 줄을 가리지 않게 올리고, 캘린더가 제안한 오퍼를 한 번만 보이게 함
  ```

- 해시: 최종 동기화 대기

## [test-timeout] 테스트 기본 제한 시간을 15초로 늘림

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 사용자가 실제로 보낸 원문만 그대로 옮긴다.

### 프롬프트 1 — 사용자 원문 (배포 실패 원인을 보고하고 "테스트 시간 제한을 15초로 늘리는 PR을 올릴까요?"라고 물은 뒤)

```text
PR 올려
```

### 작업 지시

- https://github.com/callu9/recruitment-pipeline-board-fe/issues/43 (에픽 #36)

### AI 출력 요지

- `vite.config.ts`의 `test`에 `testTimeout: 15_000`을 넣었다. 테스트 본문·단언, 앱 코드, 워크플로, 의존성은 바꾸지 않았다.
- `[workflow-test-timeout]`에서는 걸린 테스트 2건에만 15초를 주고 전역 설정은 두었다. 이번에 다른 테스트가 걸려 그 결정을 바꿨다. 이미 있는 테스트별 `15_000`은 그대로 두었다.
- `README.md`의 알려진 문제 "테스트 시간 초과"를 이번 실패와 새 제한에 맞게 고쳤다.

### 리뷰 / 검증

- 원인(CI 로그에서 읽음): `dev` 푸시 실행 51482084675의 1차에서 486개 중 `Form sync R6: a reopened memo draft does not restore work fields changed by a stage move` 1개가 5049ms로 5000ms 제한을 넘겼다. 값 불일치는 없었다. 통과한 PR 실행 3번에서 같은 테스트는 4706ms, 3921ms, 3974ms였다. 머지 커밋 `86faa92`와 통과한 head `b5f55ba`의 트리는 같고, 코드 변경 없이 재실행한 2차는 통과해 배포됐다.
- 설정 적용 확인: 6초를 기다리는 임시 테스트가 새 설정에서는 통과했고(종료 코드 0), `--testTimeout=5000`으로 덮으면 `Test timed out in 5000ms`로 실패했다(종료 코드 1). 임시 파일은 지웠다.
- 실행(Node v24.18.0, 직전 1분 load average 3.76): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 24파일 486개 통과(59.98초). `npm run build`는 처음에 종료 코드 1이었다. 본 checkout의 `node_modules`에 `pretendard`가 설치돼 있지 않아서였고, `npm ci` 뒤 종료 코드 0이었다(청크 500kB 초과 경고만).
- 남은 위험: `src/App.test.tsx`의 `keeps failure A after success B expires …`는 CI에서 12424ms, 12889ms가 걸려 15초에도 여유가 적다. 알림이 사라지기를 실제로 기다리는 테스트이며 이번 범위에서 바꾸지 않았다.
- 확인하지 않은 것(`미검증`): 이 설정이 앞으로의 CI 시간 초과를 없애는지. CI 한 번의 통과는 증거가 되지 않는다.
- 사용자 수동 검증: 대기. 화면 변경은 없다.

### 연결 커밋

- 예정 메시지:

  ```text
  test(test-timeout): 테스트 기본 제한 시간을 15초로 늘림

  - 느린 CI 러너에서 화면 테스트가 기본 5초를 49ms 넘겨 dev 배포가 막혔음
  - 테스트별로 제한을 늘려도 매번 다른 테스트가 걸려 전역 testTimeout으로 바꿈
  - 테스트 본문과 단언, 앱 코드는 바꾸지 않음
  ```

- 해시: 최종 동기화 대기

## [report-redesign] 리포트 탭을 포지션별 충원·체류 표와 단계별 통과 막대로 바꿈

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 14~16번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.

### 프롬프트 14 — 배포 화면을 본 뒤

PR #42가 배포된 뒤 배포 화면을 보고 사용자가 한 말이다.

```text
야 리포트 개별로다~
```

### 프롬프트 15 — 리포트 시안 1

조율 세션이 리포트 시안 1을 보여 주고 "리포트를 이 시안대로 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
시안대로 구현해
```

### 프롬프트 16 — 리포트 구현 화면을 본 뒤

리포트 구현 화면을 본 뒤, 조율 세션이 합격 인원에 철회·오퍼 거절이 남는 문제를 설명하고 "리포트 다음 작업으로 이것부터 고칠까요?"라고 묻자 사용자가 답한 문장이다. 앞부분은 그 질문의 답이고, 그 문제는 이슈 #47이 따로 다룬다. 이 절은 뒷부분의 순서·제목 요청만 다룬다.

```text
ㅇㅇ... 그리고 리포트 화면도 단계별 현황, 포지션별 현황으로 순서와 제목을 바꿔줘
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/45 (에픽 #36). 사용자가 고른 리포트 시안 1(`.codex-handoff/report-mock-v1.html`)을 리포트 탭에 옮긴다. 시안과 이슈 본문이 다르면 본문을 따른다.
- 포지션 표: 포지션마다 한 행(마감이 이른 순). 마감일 또는 포지션 탭의 상태 말, 목표 인원만큼의 칸과 `합격 / 목표`, 단계마다 지금 인원과 가장 오래 머문 일수를 둔다. 30일을 넘으면 지연 색이고, 포지션 이름을 누르면 포지션 탭의 `지원자 보기`와 같은 곳으로 간다.
- 단계 표: 서류검토·면접·처우협의마다 그 단계에 들어온 지원자를 통과·진행·종료로 나눈 막대, 통과율, 평균 기간, 종료 사유를 둔다. 제목 옆에 지원부터 합격까지 평균 일수를 쓴다.
- 지우는 것: 설명 문장과 `데이터 없음`, 접수 → 입사 평균, 쓰는 곳이 없어진 집계와 그 테스트, `.reportCards`. 재개한 지원자의 지난 종료 사유는 세지 않는다.
- 화면 규칙: 확정된 토큰만 쓰고 새 색은 막대의 진행 조각 하나(`#a5b4fc`)다. 두 표는 `<table>`이고 막대는 숫자와 스크린리더용 문장을 가진다. 375px에서 가로 스크롤이 없다.
- 리뷰 뒤 이슈에 더해진 규칙 둘: 목표가 8명을 넘으면 칸을 그리지 않고 숫자만 쓴다(1차 리뷰에서 10명으로 더했고, 2차 리뷰 뒤 1280px에서 한 줄에 들어가는 8명으로 바꿨다). 지원부터 합격까지 평균은 지금 최종합격 단계인 사람만, 정정이 아니고 출발 단계가 있는 마지막 `→ 최종합격` 변경까지의 날짜로 계산하고 합격자가 없으면 쓰지 않는다(출발 단계 조건은 2차 리뷰에서 더했다).
- 구현 화면을 본 뒤 이슈에 더해진 0절(프롬프트 16): 첫 카드가 단계 표이고 제목은 `단계별 현황`, 둘째 카드가 포지션 표이고 제목은 `포지션별 현황`이다. 1280px와 375px 모두 같다. `지원부터 합격까지 평균 21일`과 범례는 그대로 단계 카드 머리에 있고, 표 안의 열 이름(화면에 안 보이는 `단계`, `포지션` 포함)은 바꾸지 않는다. 시안 1과는 카드 순서와 두 제목이 달라지고 카드 안의 크기·간격·색은 시안과 같다. 위의 포지션 표·단계 표 항목은 이슈의 1·2절 순서이고 화면 순서가 아니다.

### AI 출력 요지

- 집계(`recruitmentInsights.ts`의 순수 함수 둘): `getPositionInsights(positions, applicants, today)`는 `getPositionSummaries`의 결과를 마감일·제목 순으로 놓고, 포지션마다 목표 인원만큼의 칸(`seats`, 합격 인원만큼 채움. 목표가 `MAX_SEATS = 8`을 넘으면 칸이 없다)과 단계별 인원·가장 오래 머문 일수·지연 여부를 돌려준다. 머문 일수는 지금 단계로 들어온 마지막 이력의 날짜부터 오늘까지의 날짜 차이이고, 그 이력이 없으면 서류검토만 지원일부터 센다. 지연 기준은 `LATE_STAGE_DAYS = 30` 하나다. `getStageInsights(applicants)`는 단계마다 통과·진행·종료 인원, 막대 길이(가장 많은 단계가 1), 통과율(통과 / (통과 + 종료), 정수 %), 평균 기간(정수 일), 종료 사유와 건수(많은 순), 그리고 지금 최종합격 단계인 사람의 지원부터 합격까지 평균 일수를 돌려준다.
- 단계 표의 세는 규칙은 이슈 그대로다. 지금 단계가 S면 철회·오퍼 거절은 S의 종료, 그 밖(보류 포함)은 S의 진행이고 앞 단계는 건너뛴 단계까지 통과다. 불합격자는 정정이 아닌 마지막 `→ 불합격` 이력의 출발 단계에서 종료이고, 그 이력이 없으면 어느 단계에도 넣지 않는다. 보관한 지원자도 센다. 종료 사유는 지금 종료된 사람의 `rejectionReason`·`lifecycleReason`만 쓴다. 체류 일수를 재는 방식은 예전 코드와 같다(정정은 체류로 세지 않는다). 합격까지 일수는 지금 최종합격 단계인 사람의 지원일부터 정정이 아니고 출발 단계가 있는 마지막 `→ 최종합격` 이력까지다(1차 리뷰 뒤 바꿨고 출발 단계 조건은 2차 리뷰 뒤 더했다. 처음 커밋은 예전 코드처럼 정정이 아닌 `→ 최종합격` 이력마다 한 번씩 셌다).
- 지운 것: `getRecruitmentInsights`와 그 안의 `transitions`·`startDays`·`invalidStarts`·`correctionCount`·`measuredApplicants`, 이력 라벨과 오퍼 기록에서 지난 종료 사유를 되찾던 코드, 그 테스트(`recruitmentInsights.test.ts`의 예전 테스트와 `seedApplicants.test.ts`의 `gives the report tab transitions and non-negative dwell days`), CSS `.reportCards`. `countReasons`는 그대로 쓴다. 이력 이벤트에 `lifecycle`·`reason`을 남기는 코드는 손대지 않았다.
- 화면(`RecruitmentInsights.tsx`): 화면에서 숨긴 `h2` `리포트` 아래에 카드 둘이 있다. 포지션 표의 행 머리는 포지션 이름 버튼과 팀이고, 이어서 마감(`MM.DD`, `일시 중지`, `마감`), 칸과 `0 / 3`, 단계 칸(`4` `최장 42일`, `1` `7일`, `–`)이다. 단계 표는 단계 이름, 막대, 통과율, 평균 기간, 종료 사유이고 제목 옆에 `지원부터 합격까지 평균 21일`과 범례(통과·진행·종료)가 있다. 인원이 0인 조각은 그리지 않고, 합격자가 없으면 평균 문장을 쓰지 않는다. 빈 머리글의 접근성 이름은 `포지션`, `단계`, `지원자 수`이고 막대 칸에는 화면에 안 보이는 `통과 18명, 진행 9명, 종료 3명`이 있다.
- `App.tsx`: 리포트 탭이 포지션 조회를 기다린다. 포지션을 불러오는 중이거나 실패하면 포지션 탭이 쓰던 안내(`포지션 정보를 불러오는 중입니다.`, `포지션 정보를 불러오지 못했습니다.`와 `다시 시도`)를 그대로 보인다. 새 문구는 없다. 이름 버튼은 `navigateToPosition`을 그대로 부른다.
- 모양(`App.module.css`, `index.css`): 토큰 `--color-brand-soft: #a5b4fc` 하나를 더했다. 간격·글자·높이·모서리·색은 토큰이고, 토큰이 아닌 값은 1px 선, 칸·막대·범례 표식의 2px 틈과 모서리, 열 너비다. 막대 길이와 조각 비율은 CSS 변수(`--share`, `--count`)로 넘긴다(컴포넌트의 인라인 스타일은 lint가 막는다). 760px 미만에서는 마감 열과 칸을 숨기고 팀 옆에 `· 01.03`을 붙이며, 일수가 인원 아래로 내려가고, 단계 행은 이름·`통과 86%`·`평균 12일` 한 줄과 막대, 사유로 쌓인다.
- 움직임: 탭에 들어오면 카드 둘이 `rise`로 올라오고(300ms, 둘째는 50ms 뒤) 막대가 왼쪽부터 그려진다(행마다 50ms 차). 포지션 행은 가리키면 배경이 바뀌고, 이름은 밑줄이 나타나며 누르는 동안 1px 내려간다. `prefers-reduced-motion`에서는 전역 규칙이 모두 끈다.
- 문서: `README.md`의 리포트 설명을 고쳤고 `docs/decision-log.md` D-021의 G18 아래에 바뀐 사실 한 줄을 더했다(기존 문장은 그대로다). `DECISIONS.md`는 바꾸지 않았다.
- 그 밖의 변경: `applicantSelectors.ts`의 `dayNumber`를 export했다(한 단어). 의존성과 `package-lock.json`, 시드 값, 다른 탭의 화면은 바꾸지 않았다.
- 순서와 제목(프롬프트 16 뒤 바꿨다): `RecruitmentInsights.tsx`에서 두 카드의 `<section>`을 통째로 자리만 바꿔 단계 카드가 먼저, 포지션 카드가 다음이다. CSS `order`가 아니라 DOM 순서를 바꿨으므로 읽는 순서와 Tab 순서가 화면과 같다. 제목은 `단계별 현황`, `포지션별 현황`이다(처음 커밋은 포지션 카드가 먼저였고 제목은 `포지션`, `단계`였다). 표의 접근성 이름은 제목을 가리키므로 함께 바뀌었고, 열 머리글과 카드 안의 마크업·CSS 규칙은 그대로다. 평균 문장과 범례는 단계 카드 머리에 그대로 있다. `README.md`의 리포트 줄과 `App.module.css`의 주석 한 줄에서 순서 설명을 맞췄다.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 시드 값: 시드 30명에서 서류검토 18/9/3 · 86% · 12일, 면접 8/7/3 · 73% · 9일, 처우협의 3/4/1 · 75% · 6일, 지원부터 합격까지 21일이고 포지션 표 여섯 행도 시안과 같다. 시드는 만든 날을 기준으로 날짜를 거꾸로 세므로 2026-12-24, 2027-01-01, 2026-03-01, 2028-02-29, 2026-07-15 다섯 날짜로 만들어 같은 값이 나오는 것을 테스트로 고정했다.
- 순수 함수 테스트 20개(`recruitmentInsights.test.ts`): 보류, 철회, 오퍼 거절, 불합격 단계, 불합격 이력 없음, 정정 세 경우, 단계 건너뜀, 되돌림, 같은 단계에 두 번 들어온 경우와 보관, 사유 순서와 재개 전 사유, 평균의 반올림, 0명, 포지션 순서, 목표 초과, 마지막 이동부터의 일수, 이력이 없을 때, 30일과 31일, 빈 포지션. 화면 테스트 3개(`RecruitmentInsights.test.tsx`)는 시드로 두 표의 글자·지연 배지·칸·막대 조각을, 이름 클릭이 포지션 ID로 `onNavigate`를 부르는 것을, 0명일 때의 `–`를 본다. 앱 테스트 2개는 리포트에서 포지션 조회가 실패했을 때의 안내와 다시 시도(`App.test.tsx`), 저장하지 못한 초안이 있을 때 이름을 누르면 먼저 묻고 취소하면 남고 확인하면 `?position=…&mine=0`으로 가는 것(`App.workflow.test.tsx`)을 본다.
- 변이 확인: 규칙을 하나씩 틀리게 바꾼 26가지(집계 17, 화면 7, 앱 2)를 차례로 넣고 해당 테스트를 돌렸다. 첫 실행에서 25가지가 실패했고, 오늘보다 뒤 날짜의 이동을 음수 일수로 세는 변이 하나를 놓쳤다. 그 경우의 단언을 더한 뒤 26가지가 모두 실패했다. 매번 원본으로 되돌렸고 `shasum`이 같았다.
- 시간대: 날짜 차이를 세는 테스트가 실행 환경의 시간대에 기대는지 보려고 `TZ`를 `Pacific/Honolulu`, `Pacific/Auckland`, `UTC`, `Asia/Seoul`, `America/Los_Angeles`로 바꿔 집계·화면 테스트 23개를 돌렸고 모두 통과했다. 지원일을 UTC 시각으로 둔 픽스처 하나가 서쪽 시간대에서 하루 어긋날 수 있어 날짜만 쓰게 고친 뒤의 결과다.
- 실행(Node v24.18.0, 코드와 이 기록을 쓴 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 24파일 500개 통과(42.25초, 직전 1분 load average 4.47). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 그 뒤에는 이 기록의 결과 숫자만 고쳤다. 기록을 쓰기 전 실행도 같았다(500개 통과, 63.78초, load average 5.40).
- 측정 비교(헤드리스 Chrome 159를 CDP로 조작, 개발 서버 실패율 0): 1280px에서 시안과 앱의 같은 요소를 `getBoundingClientRect`와 `getComputedStyle`로 재 252행을 비교했다. 242행이 ±1px 안이고 색·글자 값이 같았다. 나머지 10행은 이슈가 바꾸라고 한 글자(`마감됨`→`마감`, `보류`→`일시 중지`, `불합격`→`종료`, `불합격 사유`→`종료 사유`)의 너비 차이와 그 때문에 오른쪽 정렬된 범례가 10.4px 오른쪽에서 시작하는 것이다. 어긋난 행은 없다. 375px에서 같은 252행은 249행이 같고 3행이 다르다(범례의 `종료` 글자 너비, 그리고 시안이 지우는 단계 표 머리글을 앱은 스크린리더용으로 1px에 잘라 둔 것 2행). 빌드 산출물(`vite preview`)에서도 두 폭의 결과가 같았다. 표는 PR 본문에 있다.
- 가로 넘침: 1280px와 375px에서 `scrollWidth − clientWidth`가 0이다. 1,000건 모드(`vite --mode performance`)의 두 폭에서도 0이고 세 자리 숫자가 칸과 조각 안에 들어갔다.
- 브라우저에서 한 조작(실제 마우스·키 입력, 1280px): 포지션 이름을 누르면 마감된 포지션(QA 엔지니어), 일시 중지된 포지션(프로덕트 매니저), 채용 중인 포지션(프론트엔드 개발자) 모두 `?position=<id>&mine=0`으로 갔고 포지션 탭의 `지원자 보기`가 여는 주소와 같았다. Tab은 탭 여섯 개 → 사용자 선택 → 포지션 이름 여섯 개 순이고, 이름에 2px 포커스 링이 보이며 Enter와 Space로 열렸다. 지원 접수 폼에서 초안 저장을 실패시킨 뒤 리포트에서 이름을 누르자 `작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?`가 떴고 취소하면 리포트에 남고 확인하면 이동했다. 포지션 조회를 늦추고 실패시키자 `포지션 정보를 불러오는 중입니다.`, 이어서 `포지션 정보를 불러오지 못했습니다.`와 `다시 시도`만 보였고(표 0개) `다시 시도` 뒤 두 표가 보였다. 콘솔 오류는 없었다.
- 움직임: 탭에 들어온 직후 `rise` 2개(300ms, 0·50ms)와 `reveal` 3개(300ms, 0·50·100ms)가 실행 중이었고 0.9초 뒤 실행 중인 애니메이션이 0개, 카드가 불투명도 1·변형 없음, 막대의 `clip-path`가 `none`이었다. 이름을 가리키면 밑줄 색이 글자색이 되고 행 배경이 `#fafafa`가 됐으며 누르는 동안 `translate: 0 1px`였다. `prefers-reduced-motion: reduce`에서는 애니메이션 0개, 전환 0초, 누르는 동안의 이동 없음이고 화면의 글자 수가 평소와 같았다.
- 접근성 트리(1280px, 375px): 두 표 모두 `table` 아래 `row`·`columnheader`·`rowheader`·`cell`로 읽혔다. 375px에서 단계 표의 머리글 다섯 개(`단계`, `지원자 수`, `통과율`, `평균 기간`, `종료 사유`)가 남아 있고 칸은 `통과 86%`, `평균 12일`로 읽혔다. 제목은 `h1 채용 관리`, `h2 리포트`, `h3 포지션`, `h3 단계`다(프롬프트 16 뒤에는 `h3 단계별 현황`, `h3 포지션별 현황` 순이다).
- 만들면서 찾아 고친 것: (1) 375px에서 지연 배지가 인원 숫자를 덮었다. 폰 규칙에 배지 선택자를 함께 적자 인원 아래로 내려갔다. (2) 375px 단계 행의 통과율·평균이 행마다 따로 놓여 시안처럼 세로로 맞지 않았다. 행을 `tbody` 한 그리드의 `subgrid`로 바꿨다. (3) 좁은 조각의 양옆 여백 때문에 375px 처우협의 막대가 시안과 1.75px 어긋났다. 숫자를 가운데 두는 폰에서는 여백을 뺐다. (4) 띄어쓰기 없는 긴 이름·팀·사유를 넣으면 375px에서 103px 넘쳤다. 표에 `overflow-wrap: break-word`를 줬고 다시 재니 0이었다. (5) 접근성 트리에서 인원과 일수가 `442일`처럼 붙어 있었다. 인원 뒤에 화면에 안 보이는 `명`을 넣어 `4명42일`이 됐다.
- 이슈가 정하지 않아 구현하며 정한 것(바꿀지는 사람이 정한다): (1) 포지션 표 단계 칸의 인원은 지금 그 단계에 있고 철회·오퍼 거절이 아닌 사람이다(보류 포함). 단계 표의 진행과 같은 사람이고, 시안 숫자의 단계별 합(9·7·4)이 이 기준과 맞는다. (2) 리포트 탭 전체가 포지션 조회를 기다린다. 단계 표만 먼저 보이지 않는다. (3) 폰 배치의 기준은 앱의 760px이고(시안은 640px), 폰에서 카드 위 여백은 다른 탭과 같은 24px이다(시안은 16px). (4) 사유가 여럿이면 한 줄에 하나씩 쓴다. 사유가 비어 있는 종료는 목록에 넣지 않는다. (5) 조각이 좁아도 숫자가 잘리지 않게, 조각은 숫자와 그 양옆 8px(폰에서는 숫자 너비)보다 좁아지지 않는다. (6) 칸이 열 너비를 넘으면 여러 줄로 접힌다(이슈가 1차 리뷰 뒤 10명, 2차 리뷰 뒤 8명까지만 칸을 그리게 정했다. 8칸은 1280px와 1200px에서 한 줄이고 1024px부터 그 아래에서는 두 줄 이상이다). (7) 인원 뒤의 `명`, 빈 머리글의 이름 셋은 화면에 보이지 않는 글자다. (8) 포지션 이름은 `button`이다(시안은 `a href="#"`). (9) 예전 집계를 보던 시드 테스트는 고쳐 쓰지 않고 지웠다. 시드 값은 집계 테스트가 숫자로 고정한다. (10) 정정으로 되돌아온 단계의 머문 일수는 정정한 날부터 센다. 지금 단계로 들어온 마지막 이력이 정정이어도 그 날짜를 쓴다.
- 확인하지 않은 것(`미검증`): 실제 기기와 터치 조작, Safari·Firefox(`subgrid`와 `clip-path` 애니메이션 포함), 스크린리더의 실제 낭독, 배포 화면.
- `node --test .agents/skills/prompt-record/prompt-record.test.mjs`와 `git diff --check`의 결과는 PR 본문에 적는다(이 기록을 쓴 뒤 실행).
- 독립 리뷰 1회차 (head a096549, PR 전체). 아래 지적은 리뷰어의 것이고 조율 세션이 코드에서 확인해 전달했다. 리뷰어의 재실행 결과는 전달받지 않았다.
  - 리뷰어 지적 1: `recruitmentInsights.ts:45`가 목표 인원만큼 배열 항목과 DOM 노드를 만드는데 목표에는 상한이 없다(`RecruitmentManagement.tsx:183`, `operations.ts:916`). 저장된 목표가 4294967296이면 `RangeError: Invalid array length`로 탭 전체가 실패하고 100000이면 화면이 멈춘다.
  - 리뷰어 지적 2: 최종합격으로 옮겼다가 정정으로 되돌린 지원자가 합격 평균에 남아, 합격자가 없는데 제목 옆에 평균이 보인다.
  - 리뷰어 지적 3: PR 본문 비교표 32행에서 칸 안의 값 사이 `|`가 이스케이프되지 않아 GitHub이 시안·앱·판정 열을 잘랐다. 이 기록에도 같은 글이 있으면 고치라고 했다.
  - 바꾸지 않기로 한 것(조율 세션): 760px 전환과 폰에서 첫 카드 위 24px. 앱의 다른 화면을 따르는 값이라 그대로 두고 PR 본문에 시안과 다른 점으로 남긴다.
- 위 세 지적의 처리(후속 커밋, 아래는 내가 한 것):
  - 칸: 상수 `MAX_SEATS = 10`을 두고(2차 리뷰 뒤 8로 바꿨다), 목표가 그보다 크면 `seats`를 빈 배열로 돌려준다(배열을 만들지 않는다). 화면은 칸이 없으면 칸 상자 없이 `0 / 11`만 표 칸에 쓴다. 그래서 긴 숫자는 다른 글자처럼 줄을 바꾼다. node에서 `Array.from({ length: 4294967296 })`이 `RangeError: Invalid array length`를 던지는 것을 확인했다. 고치기 전 코드에서 100000이 화면을 멈추는 것은 재현하지 않았다(`미검증`).
  - 합격 평균: 지금 단계가 최종합격인 사람만, 지원일부터 정정이 아닌 마지막 `→ 최종합격` 이력까지 센다. 정정만으로 최종합격이 된 사람은 셀 날짜가 없어 평균에 넣지 않는다.
  - 테스트 3개를 더했다. 집계 2개(`recruitmentInsights.test.ts`, 이제 22개): 목표 10이면 10칸, 11과 4294967296이면 0칸이고 숫자는 그대로다(2차 리뷰 뒤 8·9·4294967296으로 바꿨다). 합격 뒤 정정으로 되돌리면 평균이 없고, 다른 합격자가 있으면 그 사람만 세고(20일), 다시 합격하면 마지막 날짜로 한 번만 세며(17일), 정정만으로 최종합격이 된 사람은 세지 않는다. 화면 1개(`RecruitmentInsights.test.tsx`, 이제 4개): 목표 10·11·4294967296의 칸 수(10·0·0)와 글자 `0 / 10`·`0 / 11`·`0 / 4294967296`, 큰 목표의 표 칸에 자식 요소가 0개인 것. 시드 값은 그대로다(다섯 날짜에서 21일).
  - 변이 확인: 새 규칙의 변이 8가지(상한 없음, `>=`, 상한 11, 지금 단계 조건 없음, 첫 합격 날짜, 정정으로 들어온 합격을 셈, 큰 목표에 빈 칸 상자, 화면 테스트만 돌린 상한 없음)를 더해 34가지(집계 23, 화면 9, 앱 2)를 돌렸고 모두 해당 테스트가 실패했다(최종 코드에서 한 번 더 돌린 결과도 같다). 원본으로 되돌린 뒤 `shasum`이 같았다. 시간대 다섯 곳(앞의 목록)에서 집계·화면 테스트 26개가 모두 통과했다.
  - 실행(Node v24.18.0, 코드와 이 기록을 쓴 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 24파일 503개 통과(73.49초, 직전 1분 load average 2.61). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 그 뒤에는 이 기록의 결과 숫자만 고쳤다. 기록을 쓰기 전 실행도 같았다(503개 통과, 44.33초, load average 3.28). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
  - 브라우저(헤드리스 Chrome 159를 CDP로 조작, 개발 서버 실패율 0), 큰 목표: 저장된 포지션의 목표를 4294967296, 100000, 11, 10으로 바꾸고 리포트를 다시 불러왔다. 1280px는 971ms, 375px는 861ms 만에 두 표가 그려졌고 콘솔 오류 0건, 문서 전체의 요소 328개, `scrollWidth − clientWidth` 0이었다. 칸은 11·100000·4294967296에서 0개, 10에서 10개였다. 숫자는 다음 열과 겹치지 않았고, 375px에서 `0 / 100000`과 `0 / 4294967296`은 표 칸 안에서 줄을 바꿨다(행 높이 85px, 다른 행 65px. 여섯 자리부터는 숫자 중간에서 줄이 바뀐다).
  - 브라우저, 합격 평균: 저장된 시드 합격자 세 명(지원부터 20.63일·8.63일·33.63일)을 앱의 `applyStageTransition`으로 정정했다. 시드 `지원부터 합격까지 평균 21일`과 프로덕트 매니저 `3 / 2` → 두 명을 처우협의로 정정하면 `평균 9일`과 `1 / 2` → 세 명 모두 정정하면 평균 문장이 없고 `0 / 2` → 한 명을 다시 최종합격으로 옮기면(이력에 `→ 최종합격` 2번) `평균 28일`. 처우협의 막대는 차례로 통과 3·1·0·1명이었고 콘솔 오류는 없었다.
  - 측정 비교를 최종 코드로 다시 했다. 1280px 252행 중 일치 242·이슈 지시 10·불일치 0, 375px 일치 249·이슈 지시 3·불일치 0으로 처음 커밋과 같다. 시드 화면의 스크린샷을 같은 절차로 다시 찍어 처음 커밋의 변경 후 두 장과 `cmp`로 비교하니 바이트까지 같았다. 시드에서는 화면이 바뀌지 않았으므로 스크린샷을 다시 내지 않았다.
  - 지적 3: 이 절에는 표가 없었다(처음 커밋의 이 절에 `|`가 있는 줄은 0개다). 그래서 이 기록에서는 고칠 글이 없었고 PR 본문의 표만 칸 안의 값을 쉼표로 나눠 다시 만들었다. 고친 뒤 렌더된 본문의 표 줄마다 칸 수가 머리글과 같은지 본 결과는 PR에 남긴다.
  - 같은 종류를 더 찾아 본 것(저장된 값에 따라 늘어나는 개수): 한 값이 개수를 정하는 곳은 칸뿐이었다. 종료 사유는 서로 다른 사유마다 한 줄이고 사유는 자유 입력이라 줄 수에 상한이 없다(예전 리포트도 같았다). `Math.max(...known)`은 한 포지션·한 단계의 지원자 수만큼 인자를 넘긴다. 이 node에서 인자 12만 개는 되고 12만 5천 개에서 실패했다. 앱의 가장 큰 자료는 1,000건이라 그대로 뒀다.
  - 같은 종류를 더 찾아 본 것(정정이 되돌린 것을 계속 세는 숫자, 고치지 않고 알린다): 단계 표의 평균 기간은 정정으로 되돌린 이동이 끝낸 체류를 그대로 세고, 되돌아온 뒤의 실제 체류는 재지 않는다(예전 `getRecruitmentInsights`와 같은 방식이고 테스트가 그 값을 고정한다). 포지션 표의 머문 일수는 정정으로 되돌아온 날부터 다시 세어, 잘못 옮겼다가 바로잡으면 지연 표시가 사라질 수 있다(이슈 문장 그대로다). 최종합격 단계에서 철회·오퍼 거절이 된 사람은 `합격 / 목표`와 합격 평균에 모두 남는다(두 숫자는 서로 맞는다. `hiredCount`는 포지션 탭과 함께 쓰는 예전 코드다. 코드로만 읽었고 화면에서 재현하지 않았다).
- 독립 리뷰 2회차 (a096549..baf66d8, 수정분만). 아래 지적은 리뷰어의 것이고 조율 세션이 전달했다. 1회차의 세 수정은 확인됐다고 전달받았다. 리뷰어의 재실행 결과는 전달받지 않았다.
  - 리뷰어 지적 1: `recruitmentInsights.ts:107`의 합격 이력 찾기가 `fromStage`가 없는 이력도 받는다. `a096549`의 반복문은 그런 이력을 건너뛰었으므로 1회차 수정이 조건 하나를 빠뜨렸다. 앱은 이동마다 두 단계를 함께 쓰므로 손상된 저장 자료에서만 일어난다.
  - 지적 2(조율 세션의 결정): 내가 1280px에서 10칸이 두 줄로 접힌다고 보고했으므로 `MAX_SEATS`를 8로 바꾼다.
- 위 두 지적의 처리(후속 커밋 2, 아래는 내가 한 것):
  - 합격 이력 찾기에 `event.fromStage` 조건을 더했다. 테스트 1개를 더했다(집계, 이제 23개): 출발 단계 없는 `→ 최종합격` 이력만 있으면 평균이 없고(조건이 없으면 19일이 된다), 12일의 정상 합격 뒤에 20일의 그런 이력이 있으면 정상 합격까지의 11일이다.
  - `MAX_SEATS`를 8로 바꾸고 테스트 둘을 고쳤다. 집계는 목표 8이면 8칸, 9와 4294967296이면 0칸이고, 화면은 `0 / 8`·`0 / 9`·`0 / 4294967296`이다.
  - 측정(헤드리스 Chrome 159를 CDP로 조작, 개발 서버 실패율 0, 저장된 목표와 합격자를 바꿈): 1280px에서 목표 8·합격 0은 칸 8개가 한 줄(142×8px)이고 `0 / 8`(28.92px) 뒤로 표 칸 안에 25.83px가 남았다. 목표 8·합격 12는 채운 칸 8개가 한 줄이고 `12 / 8`(37.52px) 뒤로 17.23px가 남았다. 두 행의 높이는 다른 행과 같은 61px이고 목표 9는 칸 없이 `0 / 9`였다. 가로 넘침 0, 콘솔 오류 0건.
  - 다른 폭(같은 측정): 1440px와 1200px는 두 경우 모두 한 줄이다. 1140px는 `0 / 8`이 한 줄, `12 / 8`이 두 줄이다. 1024·900·800px는 둘 다 두 줄이고 760px는 `0 / 8`이 두 줄, `12 / 8`이 세 줄이다. 어느 폭에서도 행 높이는 61px, 가로 넘침은 0이었다.
  - 변이 확인: 출발 단계 조건 삭제와 상한 7을 더해 36가지(집계 25, 화면 9, 앱 2)를 최종 코드에서 돌렸고 모두 해당 테스트가 실패했다. 원본으로 되돌린 뒤 `shasum`이 같았다. 시간대 다섯 곳에서 집계·화면 테스트 27개가 모두 통과했다.
  - 시드 화면은 그대로다. 측정 비교는 1280px 일치 242·이슈 지시 10·불일치 0, 375px 일치 249·이슈 지시 3·불일치 0이고, 같은 절차로 다시 찍은 두 장이 기존 변경 후 스크린샷과 `cmp`로 같아 다시 내지 않았다.
  - 실행(Node v24.18.0, 코드와 이 기록을 쓴 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test`는 종료 코드 1로, 24파일 504개 중 503개 통과와 1개 실패였다(108.43초, 직전 1분 load average 28.35, 끝난 직후 174.36). 실패는 `App.test.tsx`의 `keeps failure A after success B expires and replaces only A on retry, with one stable modal live region` 하나가 `Test timed out in 15000ms`로 끝난 것이다(18.3초 걸렸다. 그때 `ps`의 CPU 상위는 iOS 시뮬레이터 런타임과 Spotlight 색인이었다). 시간 초과뿐이어서 `npm run test -- --maxWorkers=1`로 다시 실행했고 종료 코드 0, 24파일 504개 통과였다(153.98초, 직전 1분 load average 208.84). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 그 뒤에는 이 기록의 결과 숫자만 고쳤다. 테스트 제한 시간은 올리지 않았다. 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
- 독립 리뷰 3회차: 지적이 없었다고 조율 세션이 전달했다. 리뷰 범위와 리뷰어의 재실행 결과는 전달받지 않았다.
- 프롬프트 16의 처리(후속 커밋 3, 아래는 내가 한 것):
  - 순서에 기대는 것을 찾아 본 결과: (1) 들어올 때의 지연 `.report > section + section { animation-delay: 50ms }`는 DOM의 둘째 카드에 걸리므로 규칙을 그대로 두면 단계 카드가 먼저, 포지션 카드가 50ms 뒤에 올라온다. 막대의 지연(행마다 50ms)은 단계 표 안의 규칙이라 그대로다. (2) 카드에 걸린 first-child·last-child·margin 규칙은 없다(`.report`가 `gap`으로 띄운다). (3) 표를 이름으로 찾는 테스트 여섯 곳(`RecruitmentInsights.test.tsx` 3, `App.test.tsx` 2, `App.workflow.test.tsx` 1)을 새 제목으로 고쳤다. (4) 순서를 말하는 글은 `README.md`의 리포트 줄과 `App.module.css`의 주석 한 줄이었고 둘 다 고쳤다. `docs/decision-log.md`의 G18 줄과 `recruitmentInsights.ts`에는 순서를 말하는 글이 없었다. CSS 규칙은 하나도 바꾸지 않았다.
  - 테스트: 화면 테스트의 첫 테스트가 `h3` 둘의 순서(`단계별 현황`, `포지션별 현황`), 표 둘의 순서, 평균 문장과 범례가 단계 카드 머리 안에 있는 것을 단언한다. 테스트 수는 그대로다(집계 23, 화면 4, 전체 504).
  - 변이 확인: 카드를 예전 순서로 되돌린 것, 평균 문장을 포지션 카드로 옮긴 것, 범례를 포지션 카드로 옮긴 것을 하나씩 넣자 세 번 모두 그 첫 테스트가 실패했다. 변이 목록에는 제목 둘을 예전 글자로 되돌린 것, 평균 문장을 지운 것, 앱 테스트만 돌린 예전 포지션 제목을 더해 40가지(집계 25, 화면 12, 앱 3)를 최종 코드에서 돌렸고 모두 해당 테스트가 실패했다. 원본으로 되돌린 뒤 `shasum`이 같았다. 시간대 다섯 곳에서 집계·화면 테스트 27개가 모두 통과했다.
  - 측정 비교(헤드리스 Chrome 159를 CDP로 조작, 개발 서버 실패율 0): 이번에는 요소마다 자기 카드의 왼쪽 위를 기준으로 쟀다(시안의 포지션 카드와 앱의 포지션 카드, 단계 카드끼리). 카드 순서, 카드 사이 간격, 두 카드의 세로 자리, 제목 글자, 머리에 든 요소 수를 더해 260행이다. 1280px는 일치 242, 이슈 지시 10(앞과 같은 행), 사용자 요청 8, 불일치 0이다. 375px는 일치 249, 이슈 지시 3, 사용자 요청 8, 불일치 0이다. 사용자 요청 8행은 두 폭에서 같은 행이다: 카드 순서(시안 포지션 → 단계, 앱 단계 → 포지션) 1행, 두 카드의 세로 자리 2행, 두 제목의 글자 2행과 그 글자 너비 2행(`포지션` 41.48px → `포지션별 현황` 86.78px, `단계` 27.66px → `단계별 현황` 72.95px. 왼쪽·위·높이는 같다), 제목이 45.29px 길어진 만큼 오른쪽에서 시작하는 평균 문장 1행(1280px에서 왼쪽 68.66px → 113.95px. 위·너비·높이는 같다). 카드 박스(1280px 포지션 1232×460·단계 1232×225, 375px 포지션 343×484·단계 343×373), 카드 사이 간격 24px, 머리 박스, 범례, 두 표 안의 행은 모두 일치다.
  - 가로 넘침과 긴 제목: 1280·375·320px에서 `scrollWidth − clientWidth`가 0이다. 375px와 320px에서 평균 문장은 제목과 같은 줄에 남았다(평균 문장의 오른쪽 끝 260px, 머리의 오른쪽 끝은 375px에서 342px·320px에서 287px, 머리 높이는 두 폭 모두 48px이고 375px에서는 시안과 같다). 범례는 시안처럼 다음 줄이다. 320px의 시안은 재지 않았다.
  - 읽는 순서와 Tab 순서(1280·375·320px): 접근성 트리를 문서 순서로 걸으면 `heading 채용 관리` → `heading 리포트` → `heading 단계별 현황` → `table 단계별 현황` → `heading 포지션별 현황` → `table 포지션별 현황`이다. Tab은 탭 여섯 개 → 사용자 선택 → 포지션 이름 여섯 개 순이고 포커스가 옮겨 갈 때마다 화면에서 아래로만 갔다. 단계 카드 안에는 포커스를 받는 요소가 없다.
  - 움직임: 탭에 들어온 직후 `단계별 현황` 카드의 `rise`(300ms, +0ms), 막대 셋의 `reveal`(300ms, +0·50·100ms), `포지션별 현황` 카드의 `rise`(300ms, +50ms)가 실행 중이었고 0.9초 뒤 실행 중인 애니메이션 0개, 두 카드 모두 불투명도 1·변형 없음이었다. `prefers-reduced-motion: reduce`에서는 애니메이션 0개, 두 카드의 `animation-name`이 `none`, 전환 0초이고 화면의 글자가 평소와 같았다(552자. 두 제목이 8자 늘어 처음 커밋의 544자보다 8자 많다).
  - 그 밖의 조작: 처음 커밋 때의 조작 스크립트를 그대로 다시 돌려 그때의 로그와 `diff`로 비교했다. 달라진 줄은 표와 제목의 이름·순서, 글자 수, 애니메이션 목록의 순서와 CSS 모듈 해시뿐이다. 이름 클릭 세 포지션, 포커스 링, Enter·Space, 초안 확인창의 취소·확인, 포지션 조회 실패와 `다시 시도`, 가리킴·누름, 열 머리글, 긴 이름·사유를 넣은 375px의 넘침 0, 콘솔 오류 0건은 같았다.
  - 스크린샷: 같은 절차로 변경 후 두 장을 다시 찍어 기존 두 장을 덮어썼다(2560×1660, 750×2004로 크기는 앞과 같다). 두 장을 직접 봤고 두 폭 모두 `단계별 현황` 카드가 위, `포지션별 현황` 카드가 아래다.
  - 실행(Node v24.18.0, 코드와 이 기록을 쓴 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 24파일 504개 통과(39.69초, 직전 1분 load average 7.64). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 그 뒤에는 이 기록의 결과 숫자만 고쳤다. 테스트 제한 시간은 올리지 않았다. 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(report-redesign): 리포트 탭을 포지션별 충원·체류 표와 단계별 통과 막대로 바꿈

  - 포지션마다 합격 / 목표와 단계별 인원·최장 체류 일수를 한 행에 두어, 어느 포지션이 목표를 못 채우고 누가 어디에 오래 있는지 문장 없이 보이게 함
  - 단계마다 들어온 지원자를 통과·진행·종료로 나눈 막대와 통과율·평균 기간·종료 사유를 두어, 어느 단계에서 많이 끝나고 오래 걸리는지 보이게 함
  - 종료 사유는 지금 종료된 지원자의 것만 세어 종료 인원과 건수가 맞게 하고, 쓰는 곳이 없어진 전환·입사 기간 집계와 설명 문장을 지움
  - 포지션 이름은 포지션 탭의 지원자 보기와 같은 이동을 쓰고, 포지션을 못 불러오면 포지션 탭의 안내와 다시 시도를 그대로 보임
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(report-redesign): 목표가 10명을 넘으면 칸 없이 숫자만 쓰고 합격 평균은 지금 합격자만 세게 수정

  - 목표 인원에 상한이 없어 칸 배열이 RangeError를 내거나 화면이 멈추던 것을, 10명을 넘는 목표는 칸을 만들지 않고 숫자만 쓰게 해 고침
  - 최종합격을 정정으로 되돌린 지원자가 합격 평균에 남던 것을, 지금 최종합격 단계인 사람의 정정이 아닌 마지막 합격 이동까지만 세게 해 고침
  - 목표 10·11·4294967296명과, 정정으로 취소된 합격·다시 합격한 경우를 테스트로 고정
  - 독립 리뷰 1회차의 지적 세 건과 처리, 고치지 않고 알리는 항목을 기록
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속 2):

  ```text
  fix(report-redesign): 칸 상한을 8명으로 낮추고 출발 단계가 없는 합격 이력은 평균에서 제외

  - 10칸은 1280px에서 두 줄로 접혀, 한 줄에 들어가는 8명까지만 칸을 그리게 함
  - 합격 평균이 출발 단계가 없는 최종합격 이력도 세던 것을, 처음 커밋의 반복문처럼 건너뛰게 함
  - 목표 8·9·4294967296명과, 출발 단계 없는 이력만 있는 경우·정상 합격 뒤에 있는 경우를 테스트로 고정
  - 독립 리뷰 2회차의 지적 두 건과 처리, 1280px 측정값을 기록
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속 3):

  ```text
  feat(report-redesign): 리포트 카드 순서와 제목을 단계별 현황, 포지션별 현황으로 바꿈

  - 구현 화면을 본 사용자의 요청대로 단계 카드를 먼저, 포지션 카드를 다음에 두고 제목을 단계별 현황, 포지션별 현황으로 바꿈
  - CSS order가 아니라 DOM에서 두 카드의 자리를 바꿔, 읽는 순서와 Tab 순서가 화면과 같게 함
  - 합격 평균과 범례는 단계 카드 머리에 그대로 두고, 카드 안의 크기·간격·색과 열 이름은 바꾸지 않음
  - 두 제목의 순서와 평균·범례의 자리를 화면 테스트로 고정하고, README와 주석의 순서 설명을 맞춤
  - 프롬프트 16과 처리, 카드별 기준으로 다시 잰 시안 비교 결과를 기록
  ```

- 해시: 최종 동기화 대기

## [hired-count] 합격 인원에서 철회·오퍼 거절한 지원자를 뺌

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 16번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.

### 프롬프트 16 — 리포트 구현 화면을 본 뒤

리포트 구현 화면을 본 뒤, 조율 세션이 합격 인원에 철회·오퍼 거절이 남는 문제를 설명하고 "리포트 다음 작업으로 이것부터 고칠까요?"라고 묻자 사용자가 답한 문장이다. 앞부분 `ㅇㅇ`이 이 절의 요청이고, 뒷부분의 순서·제목 요청은 `[report-redesign]`에서 다뤘다.

```text
ㅇㅇ... 그리고 리포트 화면도 단계별 현황, 포지션별 현황으로 순서와 제목을 바꿔줘
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/47 (에픽 #36)
- 합격은 지금 단계가 `HIRED`이고 `lifecycle`이 `WITHDRAWN`·`OFFER_DECLINED`가 아닌 지원자다. 보류(`ON_HOLD`)는 합격으로 세고, 다시 진행으로 바꾸면 합격 인원에 돌아온다.
- 판정은 순수 함수 하나로 두고 네 곳이 함께 쓴다: `getPositionSummaries`(포지션 탭, 지원자 탭의 포지션 띠, 리포트의 `합격 / 목표`와 칸), 상세 패널의 `최종합격 N / 목표 M`, 오늘 탭의 `최종합격` 지표, 리포트의 `지원부터 합격까지 평균`.
- 리포트 단계 표의 `통과`는 바꾸지 않는다. 세 단계를 통과한 사실은 그대로다.
- 하지 않는 것: 문구·배치·시드 값·의존성 변경, 최종합격 뒤 이탈 사유를 리포트에 새로 표시하는 것.

### AI 출력 요지

- `stages.ts`에 `isHired(applicant)`를 더했다: `applicant.stage === 'HIRED' && !hasLeft(applicant)`. `hasLeft`(철회·오퍼 거절)는 `recruitmentInsights.ts`의 비공개 함수였는데, 같은 규칙이 두 곳에 생기지 않게 `stages.ts`로 옮겨 export하고 `recruitmentInsights.ts`가 거기서 가져오게 했다. 규칙은 그대로이고 자리만 옮겼다.
- 네 곳을 `isHired`로 바꿨다: `workspaceSelectors.ts`의 `hiredCount`, `ApplicantDetail.tsx`의 상세 머리글 개수, `App.tsx`의 오늘 탭 `최종합격` 지표, `recruitmentInsights.ts`의 `hiringDays`(합격까지 평균). 리포트의 칸(`seats`)은 `hiredCount`에서 나오므로 따로 고치지 않았다.
- 그대로 둔 곳: `getStageCounts`(보드의 `최종합격` 열과 단계 필터 개수)는 합격 인원이 아니라 단계 소속이라 이슈대로 두었다. `getStageInsights`의 통과·진행·종료는 건드리지 않았다. 철회·오퍼 거절한 최종합격자는 세 단계를 모두 통과로 세고 종료는 세 단계 안에서만 세므로 값이 같고, 테스트로 고정했다. `App.tsx`의 `targetStage === 'HIRED'`(이동 확인창 조건), `hasActiveOffer`·`canRecordEmployment`(보류·보관을 뺀다는 다른 규칙), 입사 블록·단계 업무 이름·전형 단계 라벨, 시드 생성, `operations.ts`의 `['WITHDRAWN', 'OFFER_DECLINED'].includes(…)` 세 곳(작업 검증·재개 처리)은 합격 인원을 세는 곳이 아니라 두었다.
- 테스트(5개 추가, 기존 테스트는 바꾸지 않았다): `stages.test.ts`에서 순수 함수를 진행·`ACTIVE`, 보류, 철회, 오퍼 거절, 다시 진행(`ACTIVE`), 다른 단계 넷으로 본다. 소비처는 `workspaceSelectors.test.ts`(포지션 합계), `ApplicantDetail.test.tsx`(상세 머리글), `App.workflow.test.tsx`(오늘 지표), `recruitmentInsights.test.ts`(합격까지 평균, 칸, 그리고 세 경우 모두 `통과`가 `[2, 0, 0]` 셋으로 같은 것)다.
- 화면의 문구·배치·시드 값·의존성은 바꾸지 않았다.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 확인 결과를 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 고치기 전 실패 확인: 테스트 5개를 먼저 더하고 `npx vitest run src/features/recruitment-board/model/stages.test.ts src/features/recruitment-board/model/workspaceSelectors.test.ts src/features/recruitment-board/model/recruitmentInsights.test.ts src/features/recruitment-board/components/ApplicantDetail.test.tsx src/App.workflow.test.tsx`로 그 5개 파일을 돌렸다. `Tests  5 failed | 153 passed (158)`. 실패는 순수 함수 `TypeError: isHired is not a function`, 포지션 합계 `hiredCount` 기대 3·실제 5, 상세 머리글 기대 `최종합격 2 / 목표 3`·실제 `최종합격 4 / 목표 3`, 오늘 지표 기대 `최종합격1`·실제 `최종합격3`, 합격까지 평균 `expected 15 to be 11`이다. 시간 초과가 아닌 값 불일치다. 고친 뒤 같은 명령으로 `Tests  158 passed (158)`.
- 변이 확인: 소비처 넷을 하나씩 옛 `stage === 'HIRED'`로 되돌리고, `isHired`가 보류를 떠난 사람으로 세게 한 변이와 오퍼 거절을 합격으로 세게 한 변이를 넣어 변이마다 아래 명령으로 해당 테스트 파일을 돌렸다. 6가지 모두 해당 테스트가 실패했고(포지션 합계를 되돌리면 2개, 보류 변이는 4개, 나머지는 1개), 원본으로 되돌린 뒤 `shasum`이 같았다.
  - 포지션 합계(`workspaceSelectors.ts`) 되돌림: `npx vitest run src/features/recruitment-board/model/workspaceSelectors.test.ts src/features/recruitment-board/model/recruitmentInsights.test.ts`
  - 상세 머리글(`ApplicantDetail.tsx`) 되돌림: `npx vitest run src/features/recruitment-board/components/ApplicantDetail.test.tsx`
  - 오늘 지표(`App.tsx`) 되돌림: `npx vitest run src/App.workflow.test.tsx`
  - 합격까지 평균(`recruitmentInsights.ts`) 되돌림: `npx vitest run src/features/recruitment-board/model/recruitmentInsights.test.ts`
  - 보류를 떠난 사람으로 셈: `npx vitest run src/features/recruitment-board/model/stages.test.ts src/features/recruitment-board/model/recruitmentInsights.test.ts`
  - 오퍼 거절을 합격으로 셈: `npx vitest run src/features/recruitment-board/model/stages.test.ts`
- 실행(Node v24.18.0, 코드를 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 24파일 509개 통과(39.83초, 직전 1분 load average 3.05). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 이 기록을 쓴 뒤 한 번 더 돌린 결과이고, 기록을 쓰기 전 실행도 같았다(509개 통과, 43.37초, load average 8.84). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
- 브라우저(헤드리스 Chrome 159를 CDP로 조작, 1280px, 개발 서버 실패율은 기본 약 15%): 시드에서 프로덕트 매니저의 최종합격자 최은서의 지원 상태를 상세 패널의 `지원 상태 관리`로 바꾸며 오늘 탭 지표, 포지션 탭, 지원자 탭의 포지션 띠, 상세 머리글, 리포트(`합격 / 목표`, 칸, 평균)를 읽었다. 저장 실패 알림(`작업을 저장하지 못했습니다.`)이 뜨면 같은 폼을 다시 눌렀다.
  - 시드: 오늘 3, 포지션 탭 3 / 2, 지원자 탭 합격 3/2, 상세 최종합격 3 / 목표 2, 리포트 3 / 2·칸 2/2·평균 21일.
  - 오퍼 거절: 오늘 2, 포지션 탭 2 / 2, 지원자 탭 합격 2/2, 상세 최종합격 2 / 목표 2, 리포트 2 / 2·칸 2/2·평균 15일. 다시 진행: 시드와 같은 3, 3 / 2, 합격 3/2, 3 / 목표 2, 3 / 2·2/2·21일.
  - 철회: 오퍼 거절과 같은 2, 2 / 2, 합격 2/2, 2 / 목표 2, 2 / 2·2/2·15일. 다시 진행: 시드와 같음.
  - 보류: 시드와 같은 3, 3 / 2, 합격 3/2, 3 / 목표 2, 3 / 2·2/2·21일(보류는 합격으로 센다). 다시 진행: 시드와 같음.
  - 두 명(최은서, 정소윤)을 오퍼 거절: 오늘 1, 포지션 탭 1 / 2, 지원자 탭 합격 1/2, 상세 최종합격 1 / 목표 2, 리포트 1 / 2·칸 1/2·평균 9일. 시드의 프로덕트 매니저는 합격 3명에 목표 2명이라 한 명을 빼도 칸은 2/2이고, 칸이 줄어드는 것은 두 명을 뺄 때만 보였다. 다시 진행하자 시드와 같아졌다.
  - 모든 상태에서 리포트 단계 표의 `통과`는 18, 8, 3이고 보드의 `최종합격` 열은 3이다. 스크린샷 세 장(전, 오퍼 거절, 다시 진행)은 직접 열어 위 숫자와 맞는지 확인했다.
- 대상 선택: 처음에는 정소윤으로 했는데 그 사람을 빼도 평균이 21.1일이라 화면에 21일로 남아 평균이 바뀌는지 볼 수 없었다. 빼면 평균이 달라지는 최은서(합격까지 33.6일, 빼면 15일)로 바꿔 시드부터 다시 했다.
- 만들면서 고친 것: 모델 폴더에 prettier를 돌렸다가 이번 범위 밖 테스트 파일 둘과 `App.tsx` 한 곳의 서식이 바뀌어, 둘은 `git checkout`으로 되돌리고 `App.tsx`는 해당 줄만 되돌렸다. 최종 diff에는 이번 변경만 있다. 브라우저 확인에서는 스크립트가 이전 단계에서 열린 상세 패널에 다음 사람의 작업을 잘못 적용한 일이 한 번 있어(앱 문제가 아님), 패널을 먼저 닫고 대상 지원자의 패널을 열도록 고쳐 그 단계를 다시 했다.
- 이슈가 다루지 않아 고치지 않고 알리는 것: (1) 한 명을 오퍼 거절한 뒤 다시 진행하자 상단 `캘린더`가 22건에서 21건이 됐고, 저장된 값에서 최은서·정소윤의 지난 면접 `schedule.active`가 `false`였다. 철회·거절이 일정을 닫고 다시 진행이 되살리지 않아서라고 코드(`stages.ts`의 `retireRecruitmentWork`)로 읽었으나 그 줄을 고쳐 보지는 않았다(추정). (2) 상세 `입사 관리` 폼의 `회사 최종 합격(완료)`는 단계만 본다. 오퍼 거절 뒤에도 `완료`로 남을 수 있다(코드로만 읽었고 화면에서 확인하지 않았다).
- 확인하지 않은 것(`미검증`): 375px 화면, Safari·Firefox, 실제 기기, 1,000건 모드, 배포 화면. 실제 입사일이 기록된 지원자의 철회·거절(앱이 막는 경로라 시도하지 않았다). 보관한 최종합격자는 예전처럼 합격으로 세며 테스트는 없다.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(hired-count): 합격 인원에서 철회·오퍼 거절한 지원자를 뺌

  - 최종합격 단계의 지원자가 철회나 오퍼 거절로 바뀌어도 합격으로 남아 충원이 안 된 포지션이 채워진 것처럼 보였음
  - 합격 판정을 순수 함수 isHired 하나로 두고 포지션 합계, 상세 머리글, 오늘 지표, 지원부터 합격까지 평균이 함께 쓰게 함
  - 보류는 합격으로 세고 다시 진행하면 돌아오며, 리포트 단계 표의 통과는 그대로 둠
  - 순수 함수와 소비처 넷을 고치기 전 실패하는 테스트로 고정하고, 브라우저에서 거절·철회·보류·다시 진행을 확인함
  ```

- 해시: 최종 동기화 대기

## [today-redesign] 오늘 할 일을 한 사람 한 줄의 지연·오늘·예정 목록으로 바꿈

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 19번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- 같은 프롬프트 하나가 이슈 #49의 커밋 네 개(`[today-redesign]`, `[calendar-redesign]`, `[positions-redesign]`, `[archive-redesign]`)에 걸친다. 절마다 같은 원문을 옮기고 그 커밋의 범위만 적는다.

### 프롬프트 19 — 오늘 할 일·캘린더·포지션·보관 시안 1을 본 뒤

조율 세션이 오늘 할 일·캘린더·포지션·보관 시안 1을 보여 주고 "이 시안대로 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
시안대로 구현해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/49 (에픽 #36). 이 절은 그중 "공통"과 "1. 오늘 할 일"이다.
- 숫자 카드 다섯 개와 `Metric`을 지우고, `getTodayActionableApplicants`의 대상을 한 사람 한 줄로 보인다. 줄은 이름 / 포지션과 팀 / 할 일 / 담당자 / 기한이다.
- 줄의 날짜는 가장 오래된 지난 기한, 없으면 할 일의 기한과 오늘 면접 중 이른 쪽이다. `지연`·`오늘`·`예정`으로 묶고 묶음 안은 날짜순, 같으면 이름순이다.
- 위쪽 줄에 `내 담당 | 전체`를 둔다. 지원자 탭의 `내 담당만`과 같은 값(`filters.mine`, 주소의 `mine=0`)이고, 탭 숫자는 선택과 관계없이 지금 사용자의 담당만 센다.
- 이름이 버튼이고 줄 전체를 눌러도 같은 곳이 열리며, 할 일을 누르면 그 업무 자리가 열린 상세가 뜬다. 닫으면 누른 자리로 포커스가 돌아온다.

### AI 출력 요지

- 규칙은 순수 함수 둘로 두었다(`model/applicantSelectors.ts`). `getTodayGroups`는 `getTodayActionableApplicants`가 고른 사람마다 줄 하나를 만들고, 줄의 날짜(가장 오래된 지난 기한, 없으면 `getApplicantWork`의 기한과 오늘 면접 중 이른 쪽, 없으면 없음)로 `지연`·`오늘`·`예정`에 넣은 뒤 날짜, 이름, ID 순으로 놓는다. 빈 묶음은 돌려주지 않는다. 진행 가능한 면접은 `10:00 대면 면접`으로, 면접 날짜가 줄의 날짜와 다르면 `12.26 15:00 화상 면접`으로 적는다. `getDueTag`는 날짜를 `2일 지연`·`오늘`·`12.25`로 바꾼다(해가 바뀌어도 `MM.DD`).
- `TodayView.tsx`를 표 하나로 다시 썼다. 진짜 `<table>`이고 열 이름은 스크린리더용 머리 줄에만 둔다. 묶음마다 `tbody`와 제목 줄(`지연 4`)이 있다. 이름 버튼은 상세를, 할 일 버튼은 `getApplicantWork`의 `target` 자리가 열린 상세를 연다. 할 일이 없으면 카드 안에 `할 일이 없습니다.`만 보인다. 760px 미만에서는 포지션·담당자 열을 숨기고 이름 아래에 포지션을 작게 적는다.
- 지운 것: `App.tsx`의 숫자 카드 다섯 개, `Metric.tsx`, CSS의 `.metrics`·`.metric*`·`.todayGrid`·`.queue*`, 쓰는 곳이 없어진 import. 큐 화면에만 쓰이던 옛 `TodayView`의 묶음 코드는 새 파일로 대체됐다.
- 뒤 커밋이 함께 쓸 조각을 여기서 만들었다: `Segments`와 `OwnerSwitch`(`내 담당 | 전체`, `aria-pressed`), `PressRow`(줄을 누르면 그 줄의 첫 버튼인 이름을 누른다. 줄 안의 다른 버튼을 눌렀거나 글자를 드래그해 고른 뒤에는 반응하지 않는다), `DueTag`(기존 `StatusPill` 띠에 `getDueTag`를 얹었다), 표 카드 CSS(`.tabCard`, `.peopleTable`, `.groupRow`, `.segments`).
- `App.tsx`: 오늘 할 일 탭 숫자를 지금 사용자(`actor`)가 담당하는 지원자 수로 바꾸고, `TodayView`에 `filters.mine`과 포지션 목록을 넘긴다. `내 담당 | 전체`를 누르면 `updateFilters`로 같은 값을 바꾸므로 주소의 `mine=0`과 지원자 탭의 `내 담당만`이 함께 움직인다.
- 테스트: 순수 함수 5개를 더했다(`applicantSelectors.test.ts`: 기한 표시, 묶음과 정렬, 줄의 날짜 네 경우, 인재풀 재연락·오퍼 응답·입사 확인·후속 업무가 빠지지 않는 것과 1,000건 시드에서 대상이 한 번씩만 나오는 것, 30명 시드의 묶음 수가 날짜 셋에서 같은 것). `App.test.tsx`는 숫자 카드 테스트를 새 목록 테스트로 바꾸고(묶음, 탭 숫자, `내 담당 | 전체`와 주소, 사용자 전환, 빈 상태) 줄·이름·할 일 누르기와 포커스 복귀 테스트를 더했으며, 옛 큐 제목과 숫자 카드에 기대던 단언 네 곳을 새 화면에 맞췄다. `App.workflow.test.tsx`는 일곱 곳을 맞췄다: 큐 제목으로 줄을 찾던 다섯 곳은 표의 줄과 할 일 버튼으로, 숫자 카드의 `진행 중`·`최종합격`을 읽던 두 곳은 지원자 탭의 포지션 띠(`진행 0`, `합격 1/3`)로 옮겼다.
- 문서: `docs/PRD.md`의 FR-01(숫자 카드 줄을 지우고 Today 탭 숫자 규칙을 고침)과 FR-04(네 큐를 목록 하나로), `README.md` 탭 표의 오늘 할 일 줄, `docs/decision-log.md`의 D-022(숫자 카드와 큐를 목록 하나로 바꾼 이유).
- 이슈와 시안이 정하지 않아 고른 것: (1) 이름과 줄은 상세만 열고, 할 일 버튼만 그 업무 자리를 연다. (2) 기한 표시는 새 CSS를 만들지 않고 기존 `StatusPill` 띠를 쓴다. 상자(높이 24px)와 색·글자 크기·굵기·모서리는 시안과 같고, 줄 높이와 안쪽 여백 값만 다르다(앱 16px에 위아래 0, 시안 20px에 위아래 2px). (3) 760px 미만의 위쪽 여백은 시안의 16px이 아니라 지원자·리포트 탭과 같은 24px이다(탭 공통 틀의 값이고 이 이슈 범위 밖이다). (4) 스크린리더가 읽는 묶음 이름은 `담당자`로 했다.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 24파일 515개 통과(46.04초, 직전 `uptime`의 1분 load average 3.64). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
- 2026-12-24 시드의 수(순수 함수 테스트와 브라우저에서 같은 값): `전체` 13명(지연 4, 오늘 1, 예정 8), 김하나의 `내 담당` 4명(지연 1, 예정 3). 이슈의 완료 조건 14명·5명은 `[archive-redesign]`의 시드 변경으로 강채원(재연락 기록, 1일 지연)이 더해진 뒤의 수라 그 절에서 다시 확인한다. 시드를 2026-12-24, 2026-12-31, 2027-03-02 기준으로 만들어도 묶음 수는 같았다(테스트 `today groups of the 30 seed`).
- 시안과 측정 비교(헤드리스 Chrome을 CDP로 조작, 폭 1280px): 시안 `tabs-mock-v1.html#today&all`과 앱 `?view=today&mine=0`에서 같은 요소 24개(위쪽 줄, 담당 선택 묶음과 버튼·개수, 카드, 묶음 줄 셋, 김민지 줄의 다섯 칸과 이름·팀·기한 표시, 이하은의 면접 줄과 `오늘` 표시, 윤도현의 `12.25` 표시, 마지막 줄)의 `getBoundingClientRect`와 `getComputedStyle` 값 257개를 비교했다. 크기와 위치는 ±1px, 색·글꼴·테두리·모서리·그림자는 같은 값이어야 일치로 봤다. 처음에는 1개가 달랐다(묶음 줄의 `text-align`이 시안 `start`, 앱 `left`. 보이는 결과는 같다). `start`로 맞춘 뒤 불일치 0개. 기한 표시의 줄 높이와 안쪽 여백은 위에 적은 이유로 비교에서 뺐다. 전체 표는 네 탭을 마친 뒤 한 파일로 모아 PR 본문에 요약한다.
- 브라우저(같은 방식, 개발 서버는 `VITE_MOCK_FAILURE_RATE=0`): 가로 넘침은 1280px·375px·320px에서 `전체`와 `내 담당` 모두 0px이고, 화면 안 요소의 오른쪽 끝이 각각 1256·359·304px로 화면 폭 안이다. 류정훈 줄의 담당자 칸을 누르면 류정훈 상세가 열리고 Esc로 닫으면 포커스가 류정훈 이름 버튼에 있다. 김민지 이름에서 Enter로 열고 닫아도 같다. `평가 작성`을 누르면 상세가 하나만 열리고 포커스가 평가 영역 안에 있으며, 닫으면 그 할 일 버튼으로 돌아온다. `전형 진행 검토`는 `이동할 단계`에, `면접 일정 등록`은 `면접 일정 관리` 폼 안에 포커스가 간다. `내 담당`을 누르면 주소가 `?view=today`가 되고 김민지·정승우·고민재·임우진 네 줄만 남는다. 사용자를 바꾸면 `내 담당`과 탭 숫자가 박민지 6, 이서준 3, 최유진 0(`할 일이 없습니다.`), 김하나 4로 바뀌고 `전체`는 13으로 그대로다. Tab은 `전체` 다음에 첫 줄의 이름, 할 일, 다음 줄의 이름 순으로 가고, 버튼에서 Space로 눌러진다. 포커스 테두리는 강조색 2px이다.
- 모션: 카드는 `rise` 0.3초, 줄은 `fade` 0.16초로 들어오고, 줄 배경·담당 선택·이름 밑줄은 0.16초로 바뀐다. `prefers-reduced-motion: reduce`에서는 넷 모두 애니메이션과 전환이 `none`이고 줄 13개는 그대로 보였다(계산된 스타일로 확인).
- 작업 중 1280px과 375px 화면을 캡처해 시안 캡처(`tabs-v1-today-1280.png`, `tabs-v1-today-375.png`)와 나란히 열어 줄·순서·기한 표시가 같은지 봤다. 제출용 전후 스크린샷은 네 탭을 마친 뒤 찍는다.
- 만들면서 고친 것: (1) 고쳐 쓴 `Form sync R10` 테스트가 후속 업무 폼에 없는 `완료` 라벨을 찾아 실패했다. 폼을 읽어 `편집할 업무`에서 업무를 고르고 `완료 상태`를 바꾸도록 고쳤다. (2) `Form sync R9`의 픽스처에 지난 기한이 남아 있어 줄이 `오늘`이 아니라 `80일 지연`으로 나왔다. 규칙대로이므로 픽스처에서 지난 기한을 뺐다. (3) 시드 테스트에 김하나의 묶음을 `지연 2, 예정 2`로 잘못 적어 실패했다. 줄을 이름과 함께 출력해 김민지 1명만 지연인 것을 확인하고 `지연 1, 예정 3`으로 고쳤다. (4) 옛 테스트 하나가 숫자 카드의 `30`으로 "모두 보인다"를 확인하고 있었는데, 그 픽스처에서 오늘 할 일 대상은 30명이 아니었다. `getTodayActionableApplicants`의 결과와 이름이 같은지, 8명보다 많은지로 바꿨다.
- 브라우저 확인 중 콘솔에 `Failed to update a ServiceWorker … mockServiceWorker.js: Not found`가 한 번 찍혔다. 스크립트가 페이지를 연달아 옮기는 동안 MSW의 서비스워커 갱신이 끊긴 것으로 본다(추정). 같은 주소는 `curl`로 200을 돌려줬고 화면 동작에는 영향이 없었다.
- 이슈가 다루지 않아 고치지 않고 알리는 것: 상세를 열고 닫은 뒤 브라우저 뒤로 가기를 누르면 주소에 그 지원자(`applicant=…`)가 다시 붙는다. 상세 열기·닫기가 방문 기록을 하나씩 쌓는 기존 동작이고 이 변경이 만든 것이 아니다.
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기, 스크린리더로 읽기, 1,000건 모드의 화면, 배포 화면. 할 일을 끝내 줄이 사라진 뒤의 포커스 위치는 따로 정하지 않았다(상세를 닫으면 포커스가 돌아갈 버튼이 없다).
- 커밋 뒤에 찾은 문제와 처리(PR #50 독립 리뷰 1회차의 후속 커밋, 아래는 내가 한 것):
  - 찾은 것(리뷰 지적 가운데 조율 세션이 코드로 다시 확인해 고치라고 넘긴 두 가지): (1) 760px 미만에서 줄은 포지션·담당자 칸이 숨어 세 칸인데 화면 낭독용 머리 줄은 다섯 칸 그대로였다. 375px에서 Chrome의 접근성 트리를 읽으면 열 머리가 `지원자`, `포지션`, `할 일`, `담당자`, `기한` 5개이고 줄의 칸은 3개라, `평가 작성` 칸이 `포지션` 자리에, 기한 칸이 `할 일` 자리에 놓였다. (2) 담당자가 없는 지원자의 담당자 칸이 비어 있었다.
  - 고친 것(`TodayView.tsx`): `포지션`·`담당자` 머리 칸에 그 열의 칸과 같은 `wideOnly`를 주어 함께 숨기고, 담당자 칸을 `applicant.owner ?? '미지정'`으로 했다. `미지정`은 캘린더 일정의 담당자 등에 이미 쓰는 낱말이다. 760px 이상의 화면은 바뀌지 않는다.
  - 테스트: `App.test.tsx`에 1개를 더했다(담당자 없는 지원자의 칸이 `미지정`인 것, 머리 칸과 줄의 칸이 `wideOnly`를 같은 자리에 갖는 것). 고치기 전에 두 단언이 차례로 실패하는 것을 먼저 봤다(빈 칸 / 머리 칸은 다섯 모두 `false`, 줄의 칸은 `false, true, false, true, false`).
  - 브라우저의 접근성 트리(헤드리스 Chrome을 CDP로 조작, 새 프로필, 개발 서버 `VITE_MOCK_FAILURE_RATE=0`, `Accessibility.getFullAXTree`로 읽음. 이번 라운드의 수정을 모두 넣은 작업 트리에서 실행했고 `TodayView.tsx`는 이 커밋과 같다): 고치기 전 375px은 위에 적은 대로 열 머리 5개에 칸 3개였다. 고친 뒤 375px은 열 머리가 `지원자`, `할 일`, `기한` 3개이고 14줄 모두 칸이 3개이며, 첫 줄이 `지원자` 김민지, `할 일` 평가 작성, `기한` 2일 지연으로 놓인다. 1280px은 열 머리 5개에 칸 5개로 전과 같다. 가로 넘침은 두 폭 모두 0px이다.
  - `미지정`의 브라우저 확인(1280px·375px): 목 API는 저장된 지원자에 담당자가 없으면 불러올 때 시드의 담당자로 다시 채운다(`mockDb.ts`의 `migrateWorkspaceFields`). 저장 데이터로는 이 상태를 만들 수 없어, 페이지의 `fetch`를 감싸 `GET /api/applicants` 응답에서 김민지의 담당자를 지운 채로 열었다. 1280px에서 그 줄의 담당자 칸이 `미지정`이고, 375px에서는 담당자 열이 숨어 줄이 `김민지 프론트엔드 개발자 / 평가 작성 / 2일 지연`이다. 넘침은 0px이다.
  - 화면 캡처: 같은 스크립트로 다시 찍은 1280px·375px 화면이 전에 찍은 `tabs-after-today-1280.png`, `tabs-after-today-375.png`와 바이트까지 같아 다시 찍지 않았다.
  - 실행(Node v24.18.0, 이 커밋의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 524개 통과(40.20초, 직전 `uptime`의 1분 load average 2.67). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
  - 확인하지 않은 것(`미검증`): 실제 스크린리더로 읽기(접근성 트리의 값만 봤다), Safari·Firefox의 접근성 트리. 묶음 제목 줄(`지연 5`)의 `colSpan` 5는 좁은 화면에서도 그대로인데, 이것이 열 수로 어떻게 읽히는지는 CDP가 보여 주지 않아 보지 못했다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(today-redesign): 오늘 할 일을 한 사람 한 줄의 지연·오늘·예정 목록으로 바꿈

  - 같은 지원자가 여러 큐에 나오고 기한순이 아니어서, 한 사람을 한 줄로 두고 가장 오래된 지난 기한부터 지연·오늘·예정으로 묶음
  - 첫 화면을 차지하던 숫자 카드 다섯 개와 Metric을 지우고, 숫자는 탭과 내 담당 | 전체에만 남김
  - 내 담당 | 전체는 지원자 탭의 내 담당만과 같은 값을 쓰고, 탭 숫자는 지금 사용자의 담당만 셈
  - 줄의 날짜·묶음·정렬을 순수 함수로 두어 테스트하고, 담당 선택·줄 누르기·기한 표시는 뒤 탭이 함께 쓰도록 나눔
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(today-redesign): 좁은 화면에서 오늘 할 일 표의 열 머리를 남은 칸에 맞추고 빈 담당자 칸에 미지정을 적음

  - 760px 미만에서 줄은 세 칸인데 화면 낭독용 열 머리는 다섯 개라 할 일이 포지션 자리로 읽히던 것을, 숨는 열의 머리 칸도 함께 숨겨 고침
  - 담당자가 없는 지원자의 담당자 칸이 비어 있던 것을 기존 낱말 미지정으로 채움
  ```

- 해시: 최종 동기화 대기

## [calendar-redesign] 캘린더를 마감과 면접이 구분되는 7일 격자로 바꿈

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 19번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[today-redesign]`과 같은 프롬프트다. 이슈 #49의 커밋 네 개가 이 한 문장에 걸친다.

### 프롬프트 19 — 오늘 할 일·캘린더·포지션·보관 시안 1을 본 뒤

조율 세션이 오늘 할 일·캘린더·포지션·보관 시안 1을 보여 주고 "이 시안대로 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
시안대로 구현해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/49 (에픽 #36). 이 절은 그중 "2. 캘린더"와 "공통"의 캘린더 탭 숫자다.
- 위쪽 줄을 이전 주·다음 주 아이콘 버튼, `오늘`, 날짜 범위, 오른쪽의 `내 담당 | 전체`와 필터 아이콘으로 바꾸고 시작일 직접 입력을 지운다. 오늘부터 7일을 보이는 것은 그대로다.
- 면접만 시간을 갖는다. 가짜 `09:00`·`17:00`을 없애고, 하루 안에서는 시간 없는 마감이 먼저, 면접이 그 아래 시간순으로 온다. 평가 마감의 담당은 평가자가 아니라 지원자의 담당자다.
- 필터 창(유형, 직무, 담당자)은 지원자 탭의 것과 같은 모양과 닫기 방식이고, 담당자는 `전체`일 때만 보이고 적용된다.
- 760px 미만에서는 날짜별 목록으로 보이고 빈 날은 숨기며, 7일이 모두 비면 `없음`만 보인다. 탭 숫자는 지금 사용자의 담당만 센다.

### AI 출력 요지

- `getCalendarEvents`(`model/workspaceSelectors.ts`)를 고쳤다. `time`을 선택 값으로 바꿔 면접에만 넣고, 마감 일곱 곳에 붙던 `09:00`·`17:00`을 지웠다. 유형 글자는 면접 `대면 면접`·`화상 면접`, 평가 `평가 마감`으로 바꾸고 `오퍼 응답 기한`·`입사 예정`·`인재풀 재연락`·후속 업무 이름은 그대로 두었다. 평가 마감의 `owner`는 `evaluation.reviewer` 대신 지원자의 담당자다. 정렬은 날짜, 그다음 시간(없는 것이 먼저)이고 같은 값은 찾은 순서를 지킨다.
- `CalendarView.tsx`를 다시 썼다. 위쪽 줄은 이전 주·다음 주 아이콘 버튼(`aria-label`과 `title`), `오늘`, 범위 `12.24 – 12.30`(`aria-live`로 주가 바뀐 것을 읽어 준다), 오른쪽에 `내 담당 | 전체`와 필터다. 날짜 칸은 `<section>`이고 오늘 칸에 `aria-current="date"`와 강조색 네모를 준다. 마감 칸은 흰 바탕에 이름 / 유형, 면접 칸은 연한 강조색 바탕에 `10:00 대면 면접` / 이름 / 직무다. `면접 일정 미정`은 격자 아래 한 줄이고 해당자가 없으면 줄이 없다.
- 필터 창을 `FilterBox`와 `FilterReset`(`components/FilterBox.tsx`)으로 뽑아 지원자 탭과 함께 쓴다. 지원자 탭의 열기, 바깥 누르기·Esc로 닫기, Esc 뒤 포커스, `필터 초기화` 뒤 검색 칸 포커스는 그대로다. 캘린더에서는 창이 오른쪽 끝에 있어 왼쪽으로 열리고, `필터 초기화`는 필터 버튼 왼쪽에 나타난다(창이 열린 채 버튼이 밀리지 않게).
- `내 담당`이면 지금 사용자의 일정과 일정 미정 지원자만 보이고 담당자 필터는 창에서 빠지며 적용되지 않는다. 담당자 값은 지우지 않아 `전체`로 돌아오면 다시 적용된다. `필터 초기화`는 적용 중인 필터가 있을 때만 보이고 세 값을 모두 지운다.
- 760px 미만: 주 격자가 날짜별 목록이 되고 일정이 없는 날은 숨는다. 7일이 모두 비면 기존 `없음` 문구만 보인다. 위쪽 줄은 두 줄로 접힌다.
- `App.tsx`: 캘린더 탭 숫자를 지금 사용자가 담당하는 일정 수(모든 날짜)로 바꾸고 `CalendarView`에 `actor`와 `filters.mine`을 넘긴다.
- 지운 것: 시작일 입력과 위쪽 필터 줄, 옛 캘린더 CSS(`.calendarFilters`, `.calendarGrid`, `.calendarDay`, `.calendarEvent`, `.chipList`, `.sectionHeading`, `.calendarHeader`와 그 반응형 규칙), 쓰는 곳이 없어진 `dateLabel`.
- 테스트: 순수 함수 2개를 더했다(`workspaceSelectors.test.ts`: 면접만 시간이 있고 하루 안 순서와 유형 글자·평가 마감의 담당이 맞는 것, 30명 시드의 한 주가 시안과 같고 기준일을 바꿔도 같은 것과 김하나의 일정 4건). `App.test.tsx`에 2개를 더했다(하루의 순서, 오늘 표시, 범위, 일정 미정 줄, 탭 숫자와 사용자 전환, 칸을 눌러 열고 닫으면 포커스가 돌아오는 것 / 필터 창의 유형·직무·담당자, `내 담당`에서 담당자 필터가 빠지는 것, Esc, 초기화와 포커스). 기존 테스트는 넷을 맞췄다: 주 버튼 순서(이전 주, 다음 주, 오늘), 일정 미정 문구, 시작일 입력으로 주를 옮기던 워크플로 테스트(주 버튼으로), 필터 라벨에 기대던 워크플로 테스트(필터 창과 `전체`로).
- 문서: `docs/PRD.md`의 FR-05(담당자 필터, 좁은 화면)와 FR-01(Calendar 탭 숫자 한 줄), `README.md` 탭 표의 캘린더 줄과 알려진 한계의 320px 줄 삭제, `docs/decision-log.md` D-022에 시작일 입력을 뺀 이유.
- 이슈와 시안이 정하지 않아 고른 것: (1) 칸과 일정 미정 버튼은 지금처럼 상세만 연다. (2) `필터 초기화`의 자리(필터 버튼 왼쪽)와 초기화 뒤 포커스(필터 버튼). (3) `내 담당`으로 바꿔도 담당자 필터 값은 남긴다. (4) 필터 창 안의 이름 `유형`·`직무`·`담당자`는 이슈의 낱말이고, 선택지 글자(`모든 유형`, `면접`, `평가`, `오퍼`, `입사`, `후속 업무` 등)는 기존 것을 그대로 썼다. (5) 탭 숫자는 보이는 주가 아니라 모든 날짜의 내 일정 수다(전에도 모든 날짜를 셌다). (6) 면접 칸에 올렸을 때 테두리를 연한 강조색으로 바꾼다(시안에는 면접 칸의 hover가 없다).
- 이 커밋에 함께 들어간 것: `[today-redesign]`에서 더한 테스트 세 줄의 줄바꿈과 따옴표를 prettier 형식으로 맞췄다(`App.test.tsx` 두 곳, `applicantSelectors.test.ts` 한 곳. 동작 변화 없음).

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 24파일 519개 통과(46.93초, 직전 `uptime`의 1분 load average 6.15). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
- 2026-12-24 시드(순수 함수 테스트와 브라우저에서 같은 값): 12.24 이하은 평가 마감, 이하은 10:00 대면 면접 / 12.25 윤도현 평가 마감, 이지우 평가 마감, 이지우 11:00 화상 면접 / 12.26 양혜진 평가 마감, 김서연 오퍼 응답 기한, 양혜진 15:00 화상 면접 / 12.27 황승민 평가 마감 / 12.29 전지호 평가 마감, 정승우 평가 마감, 전지호 11:00 화상 면접. 시안의 `#calendar&all`과 같다. 탭 숫자는 김하나 4건(김민지, 정승우, 임우진, 고민재의 평가 마감)이다. 기준일을 2027-03-02로 바꿔도 한 주의 내용과 4건이 같았다.
- 시안과 측정 비교(헤드리스 Chrome을 CDP로 조작, 폭 1280px): 시안 `tabs-mock-v1.html#calendar&all`과 앱 `?view=calendar&mine=0`에서 같은 요소 33개(위쪽 줄, 이전 주·다음 주 버튼과 아이콘, `오늘`, 범위, 오른쪽 묶음, 담당 선택, 필터 버튼, 카드, 주 격자, 날짜 칸 넷, 날짜 줄·네모·요일, 마감 칸과 면접 칸의 상자와 글자, 일정 미정 줄과 버튼)의 값 341개를 비교했다. 처음에는 1개가 달랐다: 일정 미정 버튼 안 직무 글자의 높이가 시안 14px, 앱 16px. 공용 `Button`이 flex라 이름과 직무가 따로 놓여 가운데로 맞춰지던 것이어서, 둘을 한 `<span>`으로 묶어 시안처럼 같은 글줄에 놓았다. 고친 뒤 불일치 0개. `[today-redesign]`의 257개도 다시 돌려 0개였다.
- 브라우저(같은 방식, 개발 서버는 `VITE_MOCK_FAILURE_RATE=0`): 가로 넘침은 1280px·375px·320px에서 `전체`와 `내 담당`, 필터 창을 연 상태 모두 0px이다. 필터 창은 폭 160px로 화면 안(320px에서 144~304px)에 열린다. 375px·320px에서는 12.24, 25, 26, 27, 29만 목록으로 보이고(28, 30은 숨음), `내 담당`은 12.29 하나다. 375px에서 유형을 `입사`로 바꾸면 주 격자가 사라지고 `없음`만 남는다. 양혜진 면접 칸, 김서연 마감 칸을 누르면 그 사람의 상세가 열리고 Esc로 닫으면 포커스가 누른 칸에 있다. 윤도현 일정 미정 버튼은 Enter로 열고 닫아도 같다. `다음 주`는 `12.31 – 01.06`(오늘 표시 없음), `이전 주` 두 번은 `12.17 – 12.23`, `오늘`은 `12.24 – 12.30`과 오늘 표시로 돌아온다. 유형 `면접`이면 면접 넷과 일정 미정 1명이 남고 필터 버튼의 위치는 그대로이며 `필터 초기화`가 나타난다. 담당자 `이서준`이면 이하은 면접만 남고 일정 미정 줄이 사라진다. 창 밖을 누르면 닫히고, Esc로 닫으면 포커스가 필터 버튼에 있다. `내 담당`에서는 창에 유형·직무만 있고 주소는 `?view=calendar`다. `필터 초기화`를 Enter로 누르면 버튼이 사라지고 포커스가 필터 버튼으로 간다. 사용자를 바꾸면 탭 숫자가 박민지 10건, 이서준 4건, 최유진 4건, 김하나 4건이다. Tab은 이전 주, 다음 주, 오늘, 내 담당, 전체, 필터, 첫 칸 순이다.
- 지원자 탭의 필터 창(공용 조각으로 바꾼 뒤, 1280px): 버튼 바로 아래 왼쪽 맞춤으로 열리고, `내 담당만`을 끄면 주소에 `mine=0`이 붙고 `필터 초기화`가 나타난다. Esc로 닫으면 포커스가 필터 버튼에, `필터 초기화`를 누르면 검색 칸에 간다. 바깥을 누르면 닫힌다. 고치기 전과 같은 동작이다.
- 모션: 카드 `rise` 0.3초, 칸 `fade` 0.16초와 테두리색 0.16초, 필터 창 `pop` 0.16초. `prefers-reduced-motion: reduce`에서는 모두 `none`이고 칸 12개는 그대로 보였다(계산된 스타일로 확인).
- 작업 중 1280px(필터 창을 연 상태), 375px, 320px, 375px의 빈 주 화면을 캡처해 직접 열어 봤고, 375px은 시안 캡처(`tabs-v1-375.png`의 둘째 화면)와 구성이 같았다. 320px에서 잘린 글자가 없었다.
- 만들면서 고친 것: (1) 위 측정 불일치 1건. (2) `getByLabelText('담당자')`가 담당 선택 묶음과 필터의 선택 상자를 둘 다 찾아, 테스트는 필터를 `combobox` 역할과 이름으로 찾게 했다. (3) 확인 스크립트가 화면 전체의 버튼을 칸으로 세어 칸 수와 모션 값을 잘못 읽었다(앱 문제가 아님). 선택자를 고쳐 모션을 다시 읽었다.
- 콘솔: 한 번의 실행에서 `Failed to update a ServiceWorker … Not found`가 다시 한 번 찍혔고, 모션만 본 실행과 지원자 탭 실행에서는 오류가 없었다. 페이지를 연달아 옮긴 실행에서만 나와 `[today-redesign]`에 적은 것과 같은 원인으로 본다(추정).
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기, 스크린리더로 읽기(`aria-live`가 실제로 읽히는지 포함), 1,000건 모드의 화면(하루에 칸이 아주 많을 때의 모양), 배포 화면.
- 커밋 뒤에 찾은 문제와 처리(후속 커밋, 아래는 내가 한 것):
  - 찾은 것: 위 측정에 쓴 비교 스크립트(저장소 밖 작업 도구)에 `color` 묶음이 없었다. 글자색만 보는 줄은 값 없이 `일치`로 찍혔고, 이 절의 341개 중 3줄(이전 주·다음 주·필터 버튼의 글자색)과 `[today-redesign]`의 257개 중 3줄이 실제로는 비교되지 않았다. 위의 "불일치 0개"는 그 상태의 결과다. `[positions-redesign]` 작업 중 도구를 고쳐(모르는 묶음은 오류로 멈춤) 다시 돌리자 캘린더에서 3개가 달랐다: 세 아이콘 버튼의 글자색이 시안 `rgb(82, 82, 91)`, 앱 `rgb(24, 24, 27)`. 오늘 할 일은 257개가 모두 같았다.
  - 고친 것: `.tabView` 안의 테두리 있는 아이콘 버튼(`data-variant='outline'`, `data-size='icon'`)에 `--color-text-muted`를 주는 규칙 하나를 `src/App.module.css`에 더했다.
  - 다시 잰 값(폭 1280px, 고친 뒤): 캘린더 341개 불일치 0개, 오늘 할 일 257개 0개, 포지션 321개 0개, 포지션 패널 454개 0개. 마우스를 올렸을 때도 시안과 같다(세 버튼 모두 글자색 `rgb(82, 82, 91)`, 바탕 `rgb(244, 244, 245)`). 지원자 탭의 필터 버튼은 `.tabView` 밖이어서 전과 같은 `rgb(24, 24, 27)`이다(계산된 스타일로 확인).
  - 실행(Node v24.18.0, 코드를 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 530개 통과(43.07초, 직전 `uptime`의 1분 load average 2.57). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
- 기록 정정(PR #50 독립 리뷰 1회차의 후속, 기록만 바꾼 `docs(calendar-redesign)` 커밋. 아래는 내가 한 것):
  - 찾은 것(리뷰 지적 가운데 조율 세션이 다시 확인해 넘긴 것): 이 절의 작업 지시가 좁은 화면의 경계를 `760px 이하`로 적어, 760px 폭 자체가 날짜별 목록인 것처럼 읽혔다. 이슈 #49의 글자를 그대로 옮긴 문장이었다.
  - 고친 것: 작업 지시의 그 줄을 `760px 미만`으로 고쳤다. 코드는 바꾸지 않았다. 구현의 경계는 `App.module.css`의 `@media (max-width: 759.98px)`와 `(min-width: 760px)`이고 `docs/PRD.md`도 `760px 미만`이다. 이 PR의 네 절에서 760px을 좁은 화면에 넣은 문장은 이 한 줄뿐이었고, PR 본문은 처음부터 `760px 미만`이다.
  - 브라우저(헤드리스 Chrome을 CDP로 조작, 새 프로필, 개발 서버 `VITE_MOCK_FAILURE_RATE=0`): 폭 760px에서 캘린더는 7열 격자에 7일이 모두 보이고 `(max-width: 759.98px)`에 해당하지 않는다. 759px에서는 날짜별 목록으로 바뀌어 일정이 있는 하루만 보인다(연 주의 `내 담당` 일정이 하루뿐이다). 오늘 할 일·포지션·보관 탭도 760px에서는 넓은 화면의 열이 모두 보이고 759px에서 숨는다. 가로 넘침은 두 폭의 네 탭 모두 0px이다.
  - 실행: 코드가 바뀌지 않는 커밋이다. 프롬프트 계약 테스트와 `git diff --check`, 마지막 코드 변경 뒤의 `npm run lint`·`npm run test`·`npm run build` 결과는 PR 본문에 적는다.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(calendar-redesign): 캘린더를 마감과 면접이 구분되는 7일 격자로 바꿈

  - 평가·오퍼 마감에 실제로 없는 09:00·17:00이 붙고 면접과 똑같이 생겨, 시간은 면접에만 두고 하루 안에서 마감을 먼저, 면접을 시간순으로 놓음
  - 위쪽 줄을 이전 주·다음 주·오늘과 내 담당 | 전체, 필터 창으로 바꾸고 시작일 직접 입력을 뺌
  - 평가 마감의 담당을 지원자의 담당자로 보고, 탭 숫자는 지금 사용자의 일정만 셈
  - 760px 미만에서는 날짜별 목록으로 보이고, 필터 창은 지원자 탭과 함께 쓰는 조각으로 뽑음
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(calendar-redesign): 캘린더 위쪽 줄의 아이콘 버튼 글자색을 시안의 보조 색으로 맞춤

  - 이전 주·다음 주·필터 버튼의 아이콘이 시안(rgb(82, 82, 91))보다 진한 본문 색이던 것을, 새 탭의 테두리 있는 아이콘 버튼에 보조 글자색을 주어 고침
  - 측정 스크립트에 color 묶음이 없어 이 세 줄이 비교되지 않은 채 일치로 찍혔던 것을 기록에 바로잡음
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  docs(calendar-redesign): 기록의 좁은 화면 경계를 760px 이하에서 760px 미만으로 바로잡음

  - 작업 지시가 이슈의 글자대로 760px 이하라고 적어 760px 폭도 날짜별 목록인 것처럼 읽히던 것을, 구현(max-width: 759.98px)과 PRD에 맞춰 760px 미만으로 고침. 코드는 바꾸지 않음
  ```

- 해시: 최종 동기화 대기

## [positions-redesign] 포지션 탭을 한 표와 오른쪽 수정 패널로 바꿈

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 19번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[today-redesign]`, `[calendar-redesign]`과 같은 프롬프트다. 이슈 #49의 커밋 네 개가 이 한 문장에 걸친다.

### 프롬프트 19 — 오늘 할 일·캘린더·포지션·보관 시안 1을 본 뒤

조율 세션이 오늘 할 일·캘린더·포지션·보관 시안 1을 보여 주고 "이 시안대로 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
시안대로 구현해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/49 (에픽 #36). 이 절은 그중 "3. 포지션"이다.
- 표 하나로 포지션과 팀, 상태, 마감, 필수 요건, 진행 중, 합격 / 목표, 수정을 보인다. 순서는 채용 중, 일시 중지, 마감이고 같은 상태에서는 마감일, 제목 순이다. 채용 중인데 지난 마감일만 지연 색이다.
- 포지션 이름이 `지원자 보기`가 가던 곳으로 가고 `지원자 보기` 링크는 지운다. 줄 전체 클릭은 없다.
- 표 머리의 `+`(`새 포지션`)와 줄의 연필(`<포지션명> 수정`)이 오른쪽 패널(native `<dialog>`, 폭 480, 휴대폰에서는 화면 전체)을 연다. 표 위의 `포지션 개설·수정` 접이식 폼과 `편집할 포지션` 선택은 지운다.
- 저장 규칙(입력값 검사, 저장 중 중복 막기, 실패하면 입력 유지와 오류, 닫거나 탭을 옮겨도 결과 반영, 예전 데이터의 빈 칸 기본값, 초안 복원)은 그대로 두고 초안은 포지션마다 따로 둔다. 저장에 성공하면 패널을 닫고 연 버튼으로 포커스를 돌린다.

### AI 출력 요지

- `getPositionRows`(`model/recruitmentInsights.ts`)를 더했다. `getPositionSummaries`의 결과를 상태(채용 중, 일시 중지, 마감), 마감일, 제목 순으로 놓고 `late`(채용 중이고 마감일이 오늘보다 앞)와 `seats`를 붙인다. `seats`는 리포트가 쓰던 계산을 `getSeats`로 뽑아 함께 쓴다(목표 8명 초과면 빈 배열). 상태 글자 `채용 중`·`일시 중지`·`마감`은 `POSITION_STATUS_LABELS`(`model/viewLabels.ts`)에 두고 표와 패널이 함께 쓴다.
- `PositionsView.tsx`를 다시 썼다. 큰 제목·안내 문장·`n개 포지션` 배지를 없애고(제목 `포지션`은 화면 낭독용으로만 남김) 카드 안의 표 하나만 둔다. 채용 중은 글자만, 나머지는 회색 배지다. 마감일은 `MM.DD`이고 채용 중이 아니면 흐리다. 필수 요건은 쉼표로 이어 한 줄로 자르고 전체를 `title`에 두며 없으면 `–`다. 합격 / 목표는 리포트의 칸 표시를 `HireFill.tsx`로 뽑아 두 탭이 함께 쓰고, 실제 입사가 1명 이상일 때만 아래에 `입사 1`을 적는다. 이름은 버튼이고 `onNavigate`(`navigateToPosition`)를 부른다.
- `PositionPanel`(`RecruitmentManagement.tsx`)을 더했다. native `<dialog>`를 `showModal()`로 열고, 제목은 포지션명 또는 `새 포지션`, 항목은 포지션명, 팀, 직무, 상태, 목표 인원, 마감일, 필수 요건, 우대 요건, 면접 회차, 과제, JD 순이다. 상태는 `채용 중 | 일시 중지 | 마감` 단추 묶음이고 값은 숨긴 `<select name="status">`에 넣어 기존 폼의 초안·검사·저장 경로를 그대로 탄다. 버튼은 `저장`, 새 포지션이면 `등록`이고 저장하는 동안은 기존 글자 `저장 중`이다. 열면 첫 칸에 포커스가 가고, `닫기`·Esc·바깥(어두운 부분) 누르기로 닫는다.
- 폼은 기존 `OperationForm`을 그대로 쓴다. 선택 속성 `sheet`(버튼 글자, 저장 성공 때 부를 함수)를 하나 더해, 이 속성이 있을 때만 접이식 `<details>` 대신 패널 본문(스크롤되는 입력 칸과 아래에 고정된 오류·버튼 줄)으로 그린다. 속성이 없는 지원자 상세와 접수 창의 폼은 마크업과 동작이 그대로다(그쪽 테스트는 고치지 않았다).
- 저장은 전에 있던 `post`를 `useSave`로 옮긴 것이고 내용은 같다(한 번에 하나, 응답은 폼이 사라져도 캐시에 반영, 목록이 아직 없으면 일부만 캐시하지 않고 다시 불러옴). 초안 키는 `position:<포지션 ID>`(새 포지션은 ID 없음)라 포지션마다 따로 남는다. 저장에 성공하면 패널이 닫히고 `PositionsView`가 연 버튼에 포커스를 돌린다. 저장 중에 닫았다가 같은 포지션을 다시 열면 그 패널이 결과를 받아 닫히고, 다른 포지션의 패널은 저장이 끝날 때까지 잠겼다가 열린 채 남는다.
- 닫기·Esc·바깥 누르기는 접수 창과 같은 확인을 거친다: 초안을 저장하지 못한 폼(`data-draft-error`)이 있을 때만 `작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?`를 묻는다. 탭 이동과 뒤로 가기는 `App.tsx`의 기존 확인이 그대로 맡는다.
- 760px 미만: 줄에 포지션 이름, `데이터팀 · 01.03 마감` 또는 `제품팀 · 일시 중지`, `0 / 1`, 연필만 보이고 표 머리는 `+`만 남는다. 패널은 화면 전체다. 패널 폭이 368px보다 좁으면 입력 칸이 한 줄에 하나씩 놓인다.
- 모션: 패널은 상세 패널의 `sheetIn`·`sheetOut`과 배경 `fade`·`fadeOut`을 함께 쓰고(선택자를 `.detailPanel, .positionPanel`로 묶음), 카드는 `rise`, 상태 단추는 기존 전환이다. 그림자는 시안의 값을 `--shadow-sheet` 토큰으로 `src/index.css`에 더했다.
- 지운 것: 표 위의 폼과 그 상태(`lastSavedPosition`, `positionSelection`, `mode` 속성), `App.tsx`의 포지션 탭용 `RecruitmentManagement`, 옛 포지션 CSS(`.view`, `.viewHeader`, `.tableWrap`, 옛 `.positionsTable`, `.pill`, `.overdue`, `.srOnly`와 560px 규칙), `StatusPill`의 색 없는 갈래. 지우기 전에 쓰는 곳을 찾아 없는 것만 지웠고, CSS 모듈의 모든 클래스가 쓰이는지 스크립트로 다시 봤다(안 쓰는 클래스 없음).
- 테스트: 순수 함수 3개(`recruitmentInsights.test.ts`: 순서, 지연과 좌석이 리포트와 같은 것, 시드의 여섯 줄이 기준일을 바꿔도 같은 것). `PositionsView.test.tsx` 4개(순서와 열 이름, 상태 글자와 배지·지연·흐림·좁은 화면 글자, 필수 요건·`title`·`–`·`입사 1`·좌석, 이름을 누르면 그 포지션으로 가고 `지원자 보기`가 없는 것). `RecruitmentManagement.test.tsx`의 패널 테스트 11개(새 포지션의 기본값과 `등록`, 목록이 없을 때 일부만 캐시하지 않는 것, 수정, 예전 데이터의 기본값, 실패 뒤 다시 저장, 저장 중 잠금과 빈 필수 칸, 저장 중 닫기와 다시 연 패널, 다른 포지션의 패널은 남는 것, 포지션마다 초안, 닫기·Esc의 확인, 초안이 남으면 묻지 않는 것)와 접수 폼 테스트 1개. `App.workflow.test.tsx`에 1개를 더하고(`+`와 연필로 열기, 표에 반영, 포커스 복귀) 2개를 패널에 맞췄다. `App.test.tsx` 1개는 이름 버튼을 누르게 바꿨다.
- 없앤 테스트: `편집할 포지션` 선택 상자에 기대던 `RecruitmentManagement.test.tsx`의 6개(R2, R3, R5, R8, D1, "PR review final"). 선택 상자가 없어져 재현할 화면이 없고, 그 안의 저장 규칙(잠금, 늦은 응답, 초안)은 위 패널 테스트가 다시 확인한다. 같은 파일의 "editing an existing position saves the selected record"는 패널의 수정 테스트로 다시 썼다.
- 문서: `docs/PRD.md` FR-06의 행 정보(팀, 필수 요건)·지난 마감일 표시·포지션 이름으로 이동, 16.4의 `지원자 보기` 한 줄, `README.md` 탭 표의 포지션 줄.
- 이슈와 시안이 정하지 않아 고른 것: (1) "접수 창과 같은 확인"을 접수 창의 코드 그대로(초안을 저장하지 못했을 때만 묻고, 저장된 초안은 다시 열면 복원)로 읽었다. (2) 입력값 검사 글자의 `부서`를 화면 이름에 맞춰 `팀`으로 바꿨다(`팀을 입력해 주세요.`). (3) 저장 성공 뒤 `저장했습니다.` 글자는 없다(패널이 닫힌다). (4) 오류는 아래 고정 줄의 버튼 왼쪽에 보인다. (5) `+`와 저장 버튼의 테두리를 강조색으로 맞췄다(공용 `Button`은 테두리가 투명해 시안과 1px 달랐다). (6) 좁은 패널의 한 줄 배치는 시안에 없다(320px에서 날짜 칸이 잘려서 넣음). (7) 직무 선택 상자는 공용 `NativeSelect`라 화살표 자리만큼 오른쪽 안쪽 여백이 시안보다 넓고 줄 높이 값이 다르다(시안은 브라우저 기본 모양).

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 530개 통과(41.52초, 직전 `uptime`의 1분 load average 1.54). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
- 2026-12-24 시드의 줄(순수 함수 테스트와 브라우저에서 같은 값): 데이터 분석가 01.03 진행 3 합격 0 / 1, 프로덕트 디자이너 01.07 진행 5 0 / 1, 백엔드 개발자 01.14 진행 4 0 / 2, 프론트엔드 개발자 01.23 진행 3 0 / 3, 프로덕트 매니저(일시 중지) 02.07 진행 1 3 / 2, QA 엔지니어(마감) 12.14 진행 4 0 / 1. 시안 `#positions`와 같다. 기준일 세 개로 시드를 만들어도 줄이 같았다.
- 시안과 측정 비교(헤드리스 Chrome을 CDP로 조작, 폭 1280px, 마지막 수정 뒤 다시 실행): 표는 시안 `tabs-mock-v1.html#positions`와 앱 `?view=positions`에서 같은 요소 38개의 값 321개, 불일치 0개. 패널은 시안 `#positions&edit=fe`와 앱의 프론트엔드 개발자 수정 패널에서 같은 요소 37개의 값 454개, 불일치 0개(패널 상자 480×900, 그림자, 배경 색, 머리·본문·아래 줄, 항목 이름과 입력 칸, 상태 단추, 구분선, 버튼). 처음에는 패널에서 2개가 달랐다: `상태` 이름의 폭(앱은 한 줄 전체)을 글자 폭으로 고쳤고, 직무 선택 상자의 줄 높이는 위 (7)의 차이라 글자·안쪽 여백(위, 아래, 왼쪽) 비교로 바꿨다.
- 측정 도구의 결함을 이번에 찾았다. 비교 스크립트(저장소 밖 작업 도구)에 `color` 묶음이 없어 글자색만 보는 줄이 값 없이 `일치`로 찍혔고, `[today-redesign]` 3줄과 `[calendar-redesign]` 3줄이 실제로는 비교되지 않았다. 도구를 고치고(모르는 묶음은 오류) 다시 돌린 결과: 오늘 할 일 257개 불일치 0개(이번에는 실제 비교), 캘린더 341개 중 3개 불일치(이전 주·다음 주·필터 아이콘 버튼의 글자색이 시안 `rgb(82, 82, 91)`, 앱 `rgb(24, 24, 27)`). 따라서 `[calendar-redesign]` 절의 "불일치 0개"는 틀렸다. 이 커밋 뒤에 `fix(calendar-redesign)` 커밋으로 색을 고치고 그 절의 기록을 바로잡는다.
- 브라우저(같은 방식, 개발 서버 `VITE_MOCK_FAILURE_RATE=0`): 가로 넘침은 1280px·375px·320px에서 표와 새 포지션·수정 패널 모두 0px이고 패널 상자는 각각 x 800 폭 480, 폭 375, 폭 320이다. 좁은 화면의 줄은 `데이터 분석가 / 데이터팀 · 01.03 마감 / 0 / 1 / 연필`, `프로덕트 매니저 / 제품팀 · 일시 중지 / 3 / 2`, `QA 엔지니어 / 품질팀 · 마감 / 0 / 1`이다. 키보드만으로: Tab은 `새 포지션`, 이름, 연필 순이고, `+`에서 Enter로 패널이 열려 포지션명에 포커스가 가며 기본값은 직무 프론트엔드 개발자, 목표 인원 1, 마감일 오늘, 면접 회차 1, `채용 중`이다. 상태 단추는 Space로 바뀌고 초안에 남는다. Esc로 닫으면 포커스가 `새 포지션`에 있고 다시 열면 초안이 복원된다. 수정 패널은 저장된 값으로 열리고 칸에서 Enter로 저장하면 버튼이 `저장 중`(비활성)이다가 패널이 닫히고 포커스가 그 줄의 연필에 가며 줄이 `0 / 4`(칸 4개)로 바뀐다. 데이터 분석가의 초안은 백엔드 개발자 패널에 보이지 않고 다시 열면 남아 있으며 표는 저장된 값 그대로다. 마우스로 `닫기`와 바깥을 눌러도 닫히고 포커스가 돌아온다. 일시 중지(프로덕트 매니저)와 마감(QA 엔지니어) 포지션의 이름을 누르면 지원자 탭이 그 포지션으로 열리고 뒤로·앞으로 가기가 맞게 움직인다. 지운 매개변수가 붙은 옛 주소 `?view=positions&sort=APPLIED&size=50&stage=ALL&q=x`도 여섯 줄로 열린다. 콘솔 오류는 없었다.
- 실패 경로(실패율 기본값 0.15인 개발 서버에서 페이지의 `Math.random`을 구간으로 묶어 실제 목 API의 실패·지연을 고른 것): 저장이 실패하면 `포지션을 저장하지 못했습니다.`가 뜨고 입력(목표 인원 5)과 패널이 남으며, 다시 누르면 닫히고 포커스가 연필에 가고 줄이 `0 / 5`다. 새 포지션도 실패 뒤 다시 눌러 등록됐다(일곱 줄, 탭 `7개`, `보안 엔지니어 / 보안팀 / 채용 중 / 12.24 / – / 0 / 0 / 1`). 느린 저장 중에 닫고 다른 포지션을 열면 그 패널의 버튼이 `저장 중`이고 입력이 잠겼다가, 응답 뒤에 열린 채 풀린다. 같은 포지션을 다시 열면 결과가 오자 닫히고 포커스가 연필로 간다. 초안을 저장하지 못한 상태(`sessionStorage` 쓰기를 막음)에서는 `임시 저장에 실패했습니다. 창을 닫기 전에 저장해 주세요.`가 보이고 `닫기`·Esc·뒤로 가기가 각각 먼저 묻는다. 거절하면 패널과 입력이 남고, 받아들이면 닫힌다.
- 포지션을 불러오지 못할 때(페이지의 `fetch`를 목 API의 503 응답으로 바꿔 재현): 기존 알림 `포지션 정보를 불러오지 못했습니다.`와 `다시 시도`만 보이고 표와 `+`는 없다. 다시 시도하면 여섯 줄이 나온다.
- 모션: 카드 `rise` 0.3초, 패널 `sheetIn` 260ms와 배경 `fade` 0.2초, 닫을 때 `sheetOut` 160ms, 상태 단추 전환 0.16초. `prefers-reduced-motion: reduce`에서는 애니메이션이 없고 바로 닫히며 내용은 같다(계산된 스타일로 확인).
- 작업 중 1280px·375px의 표, 1280px의 수정 패널과 실패 화면, 375px·368px·320px의 새 포지션 패널을 캡처해 직접 열어 봤다.
- 만들면서 고친 것: (1) 320px에서 두 칸으로 놓인 마감일 입력이 잘려 보여, 패널이 368px보다 좁으면 한 칸씩 놓이게 했다(고친 뒤 패널 측정 454개 불일치 0개 그대로). (2) 위 측정 불일치 2건. (3) 상태 단추의 값을 맞추는 effect가 의존성 없이 돌아 ESLint 경고가 나서 저장된 값이 바뀔 때만 돌게 했다. (4) 확인 스크립트가 늘 DOM에 있는 접수 창 `<dialog>`를 열린 패널로 잘못 세어 `dialog[open]`으로 고쳤다(앱 문제가 아님).
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기, 스크린리더로 읽기, 1,000건 모드의 화면, 배포 화면, 목표 8명 초과 포지션의 화면(숫자만 보이는 것은 순수 함수 테스트로만 확인).
- 커밋 뒤에 찾은 문제와 처리(PR #50 독립 리뷰 1회차의 후속 커밋, 아래는 내가 한 것):
  - 찾은 것(리뷰 지적 가운데 조율 세션이 코드로 다시 확인해 고치라고 넘긴 두 가지): (1) 포지션 목록을 가진 채 배경 재조회만 실패해도 `App.tsx`가 포지션 탭과 리포트 탭을 오류 화면(`포지션 정보를 불러오지 못했습니다.`, `다시 시도`)으로 바꿨다. `PositionsView`가 사라지면서 열려 있던 수정 패널과 그 입력이 함께 사라졌고 탭의 `6개`도 빠졌다. (2) 760px 미만에서 표 머리는 `+` 칸만 남기고 나머지를 `display: none`으로 지웠다. 375px에서 Chrome의 접근성 트리를 읽으면 열 머리가 `새 포지션` 하나이고 줄의 칸은 3개라, 포지션 이름 칸이 `새 포지션` 자리에 놓이고 `0 / 1` 칸에는 열 이름이 없었다.
  - 고친 것 (1)(`App.tsx`): 오류 화면과 탭 숫자의 조건을 `isError`에서 `isLoadingError`(오류이면서 보여 줄 목록이 없음)로 바꿨다. 목록이 있으면 두 탭은 가진 목록을 그대로 보이고 새 글자는 더하지 않는다. 목록이 없을 때의 오류 화면과 `다시 시도`는 전과 같다. 작업 지시는 "지원자 조회가 재조회 실패를 다루는 방식을 따르라"였는데, 지원자 쪽 코드(`applicantsFailed`)는 재조회가 실패하면 모든 탭을 `불러오기 실패` 화면으로 바꾸고 있어 그대로 따를 수 없었다. 조율 세션에 물어 "목록이 있으면 그대로 두고 아무것도 더하지 않는다, 탭 숫자도 남긴다, `applicantsFailed`는 범위 밖"이라는 답을 받고 그대로 했다.
  - 고친 것 (2)(`App.module.css`의 760px 미만 규칙): `.positionsTable th { display: none }`을 지우고, 마지막 칸(`+`)이 아닌 머리 칸을 화면에서만 숨기는 규칙으로 바꿨다(같은 파일이 `.peopleTable thead`에 쓰는 방식: 1px 상자와 `clip-path`). `상태`·`마감`·`필수 요건`·`진행 중`은 그 열의 칸과 함께 `wideOnly`로 계속 숨는다. 보이는 화면은 그대로다.
  - 테스트: `App.workflow.test.tsx`에 2개를 더했다. (가) 수정 패널에 목표 인원 5를 넣은 뒤 `GET /api/positions`를 503으로 바꾸고 재조회하면, 쿼리 상태는 `error`인데 알림이 없고 표의 줄 수와 탭의 `6개`, 패널과 입력 5가 그대로이며 `저장`을 누르면 패널이 닫히고 줄이 `0 / 5`가 된다. (나) 리포트 탭도 재조회 실패 뒤 두 표가 그대로이고 알림이 없다. 고치기 전에 둘 다 오류 화면(`role="alert"`) 때문에 실패하는 것을 먼저 봤다.
  - 테스트를 쓰다 고친 것: 처음 쓴 테스트는 고치기 전 코드에서도 중간 단언을 통과했다. TanStack Query가 재조회 결과를 화면에 알리는 것이 타이머 한 번 뒤라, 화면이 바뀌기 전에 단언하고 있었다. 재조회 뒤 타이머 한 번을 `act` 안에서 기다리게 고치고 나서 위 실패를 확인했다.
  - 브라우저(헤드리스 Chrome을 CDP로 조작, 새 프로필, 저장 데이터를 지운 뒤, 1280px·375px, 개발 서버 `VITE_MOCK_FAILURE_RATE=0`. 페이지의 `fetch`를 감싸 `GET /api/positions`만 503으로 답하게 하고 `visibilitychange`로 재조회를 일으켰다. 이번 라운드의 수정을 모두 넣은 작업 트리에서 실행했다): 프론트엔드 개발자 수정 패널을 열어 목표 인원에 5를 치고 재조회 1건이 503을 받은 뒤, 두 폭 모두 알림이 없고 표는 6줄, 탭은 `포지션6개`, 패널 제목과 입력 5가 그대로이며 가로 넘침은 0px이다. `저장`을 누르면 패널이 닫히고 줄이 `0 / 5`, 저장 데이터의 목표 인원이 5다. 리포트 탭에서 재조회가 실패해도 `단계별 현황` 3줄과 `포지션별 현황` 6줄이 그대로이고 알림이 없다. 처음부터 실패하게 열면 전과 같이 오류 화면과 `다시 시도`가 보이고 탭에 숫자가 없으며, `다시 시도` 뒤 6줄과 `포지션6개`가 나온다. 콘솔 오류는 없었다.
  - 같은 상태(목록이 있고 재조회 실패)에서 지원자 탭은 dev와 같이 `포지션 정보를 불러오지 못했습니다. 포지션 필터를 사용할 수 없습니다.`와 `포지션 정보 다시 시도`를 보인다. 고치지 않았다.
  - 브라우저의 접근성 트리(`Accessibility.getFullAXTree`): 고치기 전 375px은 열 머리 `새 포지션` 1개에 칸 3개였다. 고친 뒤 375px은 열 머리가 `포지션`, `합격 / 목표`, `새 포지션` 3개이고 6줄 모두 칸이 3개이며, 첫 줄이 `포지션` 데이터 분석가 데이터팀 · 01.03 마감, `합격 / 목표` 0 / 1, `새 포지션` 데이터 분석가 수정으로 놓인다(연필 칸의 열 머리가 `+` 버튼의 이름 `새 포지션`으로 읽히는 것은 이 커밋에서 고치지 않았고, 2회차 후속에서 `수정`으로 고쳤다). 1280px은 열 머리 7개에 칸 7개로 전과 같다. 넘침은 두 폭 모두 0px이다.
  - 화면 캡처: 같은 스크립트로 다시 찍은 `tabs-after-positions-1280.png`, `tabs-after-positions-375.png`, `tabs-after-position-edit-1280.png`, `tabs-after-position-edit-375.png`가 전에 찍은 파일과 바이트까지 같아 다시 찍지 않았다.
  - 고치지 않고 남긴 기존 동작: 지원자 목록의 재조회가 실패하면 `App.tsx`의 `applicantsFailed`가 모든 탭을 `불러오기 실패` 화면으로 바꾸므로(dev도 같다) 열려 있던 포지션 패널도 닫힌다. 조율 세션이 범위 밖으로 정했다.
  - 실행(Node v24.18.0, 이 커밋의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 526개 통과(40.95초, 직전 `uptime`의 1분 load average 1.85). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
  - 확인하지 않은 것(`미검증`): 실제 스크린리더로 읽기, Safari·Firefox의 접근성 트리, 실제 네트워크 단절로 만든 재조회 실패(페이지의 `fetch`를 감싼 503으로만 재현했다), 재조회가 실패한 상태에서 패널의 저장까지 실패하는 경우.
- 커밋 뒤에 찾은 문제와 처리(PR #50 독립 리뷰 2회차의 후속 커밋, 아래는 내가 한 것):
  - 찾은 것(리뷰 지적, 조율 세션이 코드로 다시 확인해 넘긴 것): 표의 마지막 열 머리 칸에는 `+` 버튼만 있어, 그 칸의 이름이 버튼의 이름 `새 포지션`이 되고 그 아래 연필 칸들이 `새 포지션` 열로 읽혔다. 이슈 #49는 이 열을 `수정`이라고 적었다(3번의 표 열). 1회차 후속에서 이것을 접근성 트리로 보고도 고치지 않고 넘어갔다.
  - 고친 것(`PositionsView.tsx`): 그 머리 칸에 `aria-label="수정"`을 줬다. `+` 버튼의 이름과 `title`은 `새 포지션` 그대로다. CSS는 바꾸지 않았다.
  - 테스트: `PositionsView.test.tsx`의 기존 테스트(표의 순서와 열 머리)를 넓혀, 마지막 열 머리의 이름이 `수정`이고 그 안의 버튼이 이름과 `title` 모두 `새 포지션`인 것을 본다. 고치기 전에 `Unable to find an accessible element with the role "columnheader" and name "수정"`으로 실패하는 것을 먼저 봤다(그때 jsdom이 계산한 그 칸의 이름은 빈 값이었다). 테스트를 더하지 않고 넓혔으므로 수는 530개 그대로다.
  - 브라우저의 접근성 트리(헤드리스 Chrome을 CDP로 조작, 새 프로필, 개발 서버 `VITE_MOCK_FAILURE_RATE=0`, `Accessibility.getFullAXTree`, 375px·1280px): 확인 스크립트가 `수정`을 기대하게 고친 뒤 고치기 전 코드에서 먼저 돌려, 두 폭 모두 마지막 열 머리가 `새 포지션`이라 실패하는 것을 봤다(종료 코드 1). 고친 뒤에는 375px의 열 머리가 `포지션`, `합격 / 목표`, `수정`, 1280px이 `포지션`, `상태`, `마감`, `필수 요건`, `진행 중`, `합격 / 목표`, `수정`이고, 두 폭 모두 그 머리 칸 안에 버튼 `새 포지션`이 그대로 있다(종료 코드 0). 오늘 할 일·보관·포지션 표의 모든 줄의 칸(두 폭 합쳐 50줄)을 고치기 전후로 비교해 같았다. 포지션 첫 줄은 375px에서 `데이터 분석가 데이터팀 · 01.03 마감`, `0 / 1`, `데이터 분석가 수정`이다. 가로 넘침은 0px, 콘솔 오류는 없었다.
  - 화면 캡처: 같은 스크립트로 열 장을 다섯 번 다시 찍어 보관해 둔 파일과 비교했다. 1280px의 표와 수정 패널은 다섯 번 모두 바이트까지 같다. 375px의 표는 한 번은 바이트까지 같고 네 번은 탭 줄(가로 16~262px, 세로 17~47px)의 2,152픽셀만 달랐다. 좁은 화면에서 탭 줄을 미는 타이밍 때문이고 표는 같다(조율 세션이 이 PR 밖으로 정했다). 375px의 수정 패널은 세 번은 바이트까지 같고 두 번은 9픽셀이 색 값 3 이내로 달랐다. 같은 코드에서 실행마다 달라지는 값이라 이 수정 때문이 아니다. 다시 찍지 않았다.
  - 실행(Node v24.18.0, 이 커밋의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 530개 통과(42.35초, 직전 `uptime`의 1분 load average 2.04). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
  - 확인하지 않은 것(`미검증`): 실제 스크린리더가 연필 칸에서 이 열을 `수정`으로 읽는지(접근성 트리의 이름만 봤다), Safari·Firefox의 접근성 트리.

### 연결 커밋

- 예정 메시지:

  ```text
  feat(positions-redesign): 포지션 탭을 한 표와 오른쪽 수정 패널로 바꿈

  - 표 위의 개설·수정 폼에서 포지션을 다시 골라야 하던 것을, 표 머리의 +와 줄의 연필로 여는 오른쪽 패널로 옮김
  - 표에 상태·마감·필수 요건·진행 중·합격 / 목표를 두고 채용 중, 일시 중지, 마감 순으로 놓음. 채용 중인데 지난 마감일만 지연 색
  - 포지션 이름이 그 포지션의 지원자 목록을 열고 지원자 보기 링크는 뺌
  - 저장 규칙(검사, 중복 막기, 실패 시 입력 유지, 닫은 뒤에도 결과 반영, 초안 복원)은 그대로 두고 초안은 포지션마다 따로 둠
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(positions-redesign): 재조회 실패에도 포지션 목록과 열린 패널을 지키고 좁은 화면의 열 머리를 낭독용으로 남김

  - 목록을 가진 채 재조회만 실패해도 포지션·리포트 탭이 오류 화면으로 바뀌어 열려 있던 수정 패널과 입력이 사라지던 것을, 보여 줄 목록이 없을 때만 오류 화면을 보이게 고침. 탭의 개수도 함께 남김
  - 760px 미만에서 포지션, 합격 / 목표 머리 칸을 display: none으로 지워 포지션 이름이 새 포지션 자리로 읽히던 것을, 화면에서만 숨기게 바꿈
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(positions-redesign): 포지션 표 마지막 열 머리의 이름을 수정으로 바로잡음

  - 마지막 열 머리 칸에 + 버튼만 있어 그 아래 연필 칸이 새 포지션 열로 읽히던 것을, 머리 칸에 수정이라는 이름을 주어 고침. + 버튼의 이름과 보이는 화면은 그대로임
  ```

- 해시: 최종 동기화 대기

## [archive-redesign] 보관·인재풀 탭을 구분·검색과 한 표로 바꿈

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 19번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[today-redesign]`, `[calendar-redesign]`, `[positions-redesign]`과 같은 프롬프트다. 이슈 #49의 커밋 네 개가 이 한 문장에 걸친다.

### 프롬프트 19 — 오늘 할 일·캘린더·포지션·보관 시안 1을 본 뒤

조율 세션이 오늘 할 일·캘린더·포지션·보관 시안 1을 보여 주고 "이 시안대로 구현할까요?"라고 묻자 사용자가 답한 문장이다.

```text
시안대로 구현해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/49 (에픽 #36). 이 절은 그중 "4. 보관·인재풀"과 탭 숫자의 지원자 탭 부분이다.
- 위쪽 줄에 `전체 | 인재풀 | 보관`과 각 인원, 이름 검색, 필터 아이콘(직무, 담당자), 바꾼 것이 있을 때의 `필터 초기화`를 둔다. 인재풀은 `talentPool`이 켜진 사람, 보관은 보관했지만 인재풀이 아닌 사람이다.
- 표는 지원자 / 포지션과 팀 / 종료 단계와 사유 / 담당자 / 재연락이다. 재연락일이 이른 순으로 놓고 그다음에 재연락일이 없는 사람을 최근 보관 순으로 놓는다. 줄을 누르면 상세가 열리고 재연락일이 됐으면 `연락 기록`이 열린 채로 뜬다.
- 검색·필터·페이지는 이 화면 안의 상태로 두고, 단계·정렬·페이지 크기·일정 미정·기한 초과 필터와 그 때문에 쓰는 곳이 없어진 코드·테스트를 지운다. 예전 주소도 오류 없이 열려야 한다. 20명을 넘으면 지원자 목록과 같은 페이지 이동을 쓴다.
- 시드의 불합격자 다섯 명을 보관 상태로 바꾸고(인재풀 셋, 보관만 둘) 지원자 탭의 숫자는 보관한 사람을 뺀 수로 바꾼다. 저장 버전은 올리지 않는다.

### AI 출력 요지

- `getArchiveRows`와 `filterArchiveRows`(`model/applicantSelectors.ts`)를 더했다. `getArchiveRows`는 보관했거나 인재풀에 있는 사람마다 구분(`pool`), 종료 단계, 사유, 재연락일을 만든다. 불합격이면 정정이 아닌 마지막 `→ 불합격` 이력의 출발 단계와 불합격 사유(지원자에 없으면 그 이력의 사유)이고, 그런 이력이 없으면 `불합격`과 사유다. 철회·오퍼 거절은 지금 단계와 `철회 · 사유`, `오퍼 거절 · 사유`이고 그 밖에는 지금 단계만이다. 재연락일은 인재풀일 때만 둔다. 순서는 재연락일이 이른 순, 그다음 보관한 날이 늦은 순, 이름, ID다. `filterArchiveRows`는 구분, 이름(앞뒤 공백과 대소문자 무시), 직무, 담당자로 거른다.
- `ArchiveView.tsx`를 다시 썼다(491줄에서 211줄). 제목 `보관·인재풀`은 화면 낭독용으로만 남기고, 위쪽 줄에 구분 단추 묶음(`Segments`, 인원은 거르기 전 구분별 전체 수), 지원자 탭의 검색 칸, 필터 상자(`FilterBox`: 직무, 담당자), 바꾼 것이 있을 때의 `필터 초기화`(`FilterReset`)를 둔다. 표는 오늘 할 일과 같은 카드와 `PressRow`를 쓰고 재연락은 오늘 할 일의 기한 표시(`DueTag`)다. 재연락일이 오늘이거나 지났으면 이름 버튼이 상세를 `연락 기록` 대상으로 연다.
- 아무도 없으면 위쪽 줄 없이 `보관한 지원자가 없습니다.`만, 걸러서 남은 사람이 없으면 `조건에 맞는 지원자가 없습니다.`만 보인다. 초기화는 이름·직무·담당자를 지우고(구분은 그대로) 검색 칸으로 포커스를 옮긴다.
- 20명을 넘으면 지원자 목록의 페이지 이동을 `Pager.tsx`로 뽑아 두 탭이 함께 쓴다(마크업과 이름은 그대로). 페이지를 넘기면 지원자 목록처럼 탭 제목으로 포커스가 간다. 검색·필터·구분·페이지는 컴포넌트 상태라 주소에 남지 않는다.
- 주소: `owner`, `stage`, `noSchedule`, `overdue`, `sort`를 읽고 쓰던 코드를 지웠다(`useWorkspaceNavigation.ts`). 이 다섯 이름은 지우는 목록에만 남겨, 예전 주소가 그대로 열리고 다음에 주소가 바뀔 때 사라진다.
- 지원자 탭 숫자: `App.tsx`에서 보관하지 않은 사람(`openApplicants`)의 수로 바꿨다. 지원자 탭의 목록과 보드는 전부터 보관한 사람을 빼고 보였고, 탭 숫자만 전체를 세고 있었다.
- 시드(`seedApplicants.ts`의 `SEED_ARCHIVE`): 불합격자 다섯 명에 `archivedAt`(불합격 이력의 날)을 넣고, 강채원(재연락일 어제)·장예린(22일 뒤)·강동현(39일 뒤)은 `talentPool`과 `reconnectDate`도 넣었다. 이력 이벤트는 더하지 않았고 1,000명 시드에서도 같은 다섯 명뿐이다. 저장 버전은 그대로다.
- 상세 패널 수정 한 줄(`ApplicantDetail.tsx`): 상세를 `연락 기록` 대상으로 열면 폼을 연 직후에 "다른 폼을 열면 연락 기록을 접는" effect의 첫 실행이 다시 닫고 있었다. 브라우저에서는 닫힌 폼이 포커스를 잃어 `기록`만 열린 채 포커스가 문서로 빠졌다. 처음 열 대상이 `연락 기록`이면 그것을 열린 폼의 처음 값으로 둔다. 오늘 할 일의 `재연락 기록` 버튼도 같은 길을 쓴다.
- 지운 것: `filterWorkspaceApplicants`, `sortWorkspaceApplicants`, `ApplicantSort`, `getStageCounts`, `formatWorkspaceDueDate`와 `WorkspaceFilters`의 `owner`·`stage`·`noSchedule`·`overdue`(`workspaceSelectors.ts`), `getApplicantWorkLine`(`applicantWork.ts`), `App.tsx`의 정렬 상태와 보관 탭용 분기, 옛 보관 화면 CSS(`.summaryLine*`, `.list*`), 공용 UI에서 옛 보관 화면만 쓰던 `collapsible.tsx`·`Button`의 `pagination` 크기·`TableHead`와 `TableCell`의 `sticky`. 지우기 전에 쓰는 곳을 찾아 없는 것만 지웠고, CSS 모듈의 모든 클래스가 쓰이는지 스크립트로 다시 봤다(안 쓰는 클래스 없음).
- 테스트: 순수 함수 7개(`applicantSelectors.test.ts`: 종료 단계 세 갈래, 구분의 합, 순서, 거르기, 시드의 다섯 줄이 기준일을 바꿔도 같은 것). 시드 2개(`seedApplicants.test.ts`: 30명·1,000명 시드에서 같은 다섯 명과 보관한 날). `App.test.tsx` 5개(목록·순서·인원과 지원자 탭 숫자, 검색·필터·초기화·주소, 아무도 없을 때, 줄과 이름으로 열기·`연락 기록`·포커스 복귀, 20명 초과의 페이지 이동과 예전 주소). `ApplicantDetail.test.tsx` 1개(`연락 기록`으로 열면 폼이 열려 있는 것. 고치기 전에 실패하는 것을 먼저 봤다). `App.workflow.test.tsx`의 보관 테스트 5개는 새 표와 문구에 맞췄다.
- 없앤 테스트: 옛 보관 화면의 `App.test.tsx` 14개(이름이 `archive:`로 시작하는 6종: 필터 조합, 표시 수와 범위의 자리, 필터 8종의 페이지 초기화, 1명·20명의 페이지 이동, 추가 필터와 칩, 정렬), 지운 함수의 `workspaceSelectors.test.ts` 5개(거르기 1, 정렬 3, 기한 글자 1)와 `applicantWork.test.ts` 3개. 화면과 함수가 없어져 재현할 대상이 없다.
- 시드에 보관한 사람이 생겨 고친 테스트 픽스처: `App.test.tsx`와 `ApplicantBoard.test.tsx`의 픽스처는 시드에서 보관 값을 빼고 만든다(그 테스트들은 지원자 탭의 인원을 세고, 보관한 사람은 전부터 그 탭에 없었다). `App.workflow.test.tsx`의 45명 픽스처 2개는 목록이 40명이 되어 `2 / 2 페이지`로 고쳤다.
- 문서: `README.md`의 탭 표(지원자, 보관·인재풀), 시드 설명, 예전 저장 데이터의 한계 한 문장, 지운 함수와 테스트를 가리키던 요구 대응표 "Must 4" 줄.
- 이슈와 시안이 정하지 않아 고른 것: (1) 구분 단추의 인원은 거른 결과가 아니라 구분별 전체 수다. (2) 표 머리 글자는 시안의 `지원자 / 포지션 / 종료 단계 / 담당자 / 재연락`이다. (3) 구분에 맞는 사람이 없을 때도 `조건에 맞는 지원자가 없습니다.`를 쓴다(새 문구를 만들지 않음). (4) 불합격이면서 철회 상태이면 불합격 규칙이 먼저다. (5) 인재풀에 있지만 보관하지 않은 사람은 보관·인재풀의 `인재풀`과 지원자 탭 양쪽에 있다(이슈의 "보관한 사람을 뺀 수" 그대로). (6) 시드의 `archivedAt`은 날짜 문자열(`YYYY-MM-DD`)이다. (7) 좁은 화면의 표 머리는 `display: none` 대신 화면 낭독용으로 남기고, 필터 상자는 왼쪽으로 열린다. (8) 포지션을 불러오지 못하면 포지션 칸에 직무만 보인다(옛 화면의 알림은 포지션 필터와 함께 없어졌다).

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 523개 통과(40.44초, 직전 `uptime`의 1분 load average 1.87). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
- 2026-12-24 시드(순수 함수 테스트와 브라우저에서 같은 값): 보관·인재풀 5명(인재풀 3, 보관 2), 지원자 탭 25명, 오늘 할 일 `전체` 14명(지연 5, 오늘 1, 예정 8), 김하나의 `내 담당` 5명(지연 2, 예정 3). 줄은 강채원 `면접 / 면접 평가 미흡 / 1일 지연`, 장예린 `면접 / 면접 평가 미흡 / 01.15`, 강동현 `처우협의 / 처우 조건 불일치 / 02.01`, 신지훈과 문준영 `서류검토 / 직무 적합도 부족 / –`다. 기준일 2026-12-24, 2027-03-02, 2026-02-28로 시드를 만들어도 인원과 순서가 같았다(테스트와 별도 확인 스크립트).
- 시안과 측정 비교(헤드리스 Chrome을 CDP로 조작, 폭 1280px, 마지막 수정 뒤 다시 실행): 시안 `tabs-mock-v1.html#archive`와 앱 `?view=archive`에서 같은 요소 70개의 값 793개, 불일치 0개(위쪽 줄, 구분 단추와 인원, 검색 칸, 필터 단추, 카드, 표 머리 다섯 칸, 다섯 사람의 칸과 글자, 재연락 표시). 시안 `#archive&empty`와 보관 값이 없는 저장 데이터로 연 앱에서 값 19개, 불일치 0개.
- 시안과 일부러 다른 값(같은 방식으로 잰 값): (1) 넷째·다섯째 줄이 시안은 문준영, 신지훈이고 앱은 신지훈, 문준영이다. 이슈의 "최근 보관 순" 때문이다(시드에서 신지훈 12.03, 문준영 11.27). 두 줄은 자리로, 두 사람은 이름으로 비교했다. (2) 탭의 지원자 인원이 시안 30명, 앱 25명이다(이슈). (3) 검색 칸은 지원자 탭의 것을 그대로 쓴다. 테두리가 시안은 `label`, 앱은 `input`에 있어 보이는 상자끼리 비교했다(240×32, 일치). 글자가 시작하는 자리는 시안이 2px 오른쪽이다(시안 237.84px, 앱 235.84px. 시안 `input`의 브라우저 기본 안쪽 여백 2px). 안내 글자 색은 시안이 브라우저 기본 `rgb(117, 117, 117)`, 앱이 토큰 `rgb(113, 113, 122)`다. (4) 재연락 표시의 상자·색·글자는 같고 안쪽 값만 다르다(줄 높이 20px와 16px, 위아래 안쪽 여백 2px와 0px. 오늘 할 일과 같은 `StatusPill`).
- 브라우저(같은 방식, 개발 서버 `VITE_MOCK_FAILURE_RATE=0`): 가로 넘침은 1280px·375px·320px에서 목록, 필터 상자를 연 상태, 결과 없음, 페이지 이동이 있는 25명 목록, 아무도 없는 화면 모두 0px이다. 구분 `인재풀`은 강채원·장예린·강동현, `보관`은 신지훈·문준영이고 인원 글자는 그대로다. `강`을 치면 강채원·강동현, 없는 이름이면 표 대신 `조건에 맞는 지원자가 없습니다.`와 `필터 초기화`가 보이고, 초기화하면 다섯 줄과 빈 검색 칸(포커스)이 된다. 직무 `데이터 분석가`는 강채원, 담당자 `이서준`은 강동현·문준영이다. 이 동안 주소는 `?view=archive` 그대로다.
- 열기와 포커스: 강채원 줄(담당자 칸)을 누르면 상세 하나가 `연락 기록`이 열리고 그 안에 포커스가 있는 채로 뜬다. 장예린(재연락일 01.15)과 신지훈은 `연락 기록`이 닫힌 상세로 열린다. 닫으면 포커스가 그 사람의 이름 버튼으로 돌아온다. 뒤로 가기는 상세를 닫고 포커스를 돌리며 앞으로 가기는 다시 연다. 오늘 할 일의 `재연락 기록: 강채원` 버튼도 `연락 기록`이 열린 상세를 띄우고, 닫으면 그 버튼으로 돌아온다.
- 키보드만으로: Tab 순서는 `전체`, `인재풀`, `보관`, 검색 칸, `필터`, 다섯 이름이다. 구분은 Enter와 Space로 바뀌고, `필터`에서 Enter로 상자가 열려 Tab이 직무로 들어가며 Esc로 닫히면 `필터`에 포커스가 있다. 이름에서 Enter로 상세가 열리고 Esc로 닫으면 이름으로 돌아온다.
- 사용자를 이서준으로 바꾸면 탭이 `지원자 25명 / 오늘 할 일 3명 / 캘린더 5건 / 보관·인재풀 5명`이고 김하나로 돌리면 `오늘 할 일 5명`이다. 지원자 탭(`mine=0&closed=1`)은 `총 25명`이고 보관한 다섯 명이 없다.
- 예전 주소 `?view=archive&stage=INTERVIEW&owner=박민지&noSchedule=1&overdue=1&sort=DUE&size=50&page=3&role=데이터 분석가`는 다섯 줄로 열리고 지운 이름은 주소에서 빠진다(`role`과 `size`는 지원자 탭의 값이라 남는다). `?view=archive&applicant=applicant-005`는 강채원의 상세로 열린다. 콘솔 오류는 없었다.
- 20명 초과(저장 데이터에서 20명을 더 보관해 25명): `1 / 2 페이지`와 `이전`·`다음`이 카드 아래 오른쪽 끝에 보이고, `다음`을 누르면 5줄과 `2 / 2 페이지`, 포커스는 탭 제목, 주소는 그대로다. 구분을 바꾸면 1페이지로 돌아간다.
- 아무도 없을 때(저장 데이터에서 보관 값을 지움. 이 변경 전에 저장한 브라우저와 같은 상태): 세 폭 모두 `보관한 지원자가 없습니다.` 카드만 보이고 탭은 `지원자 30명 / 보관·인재풀 0명`이다.
- 포지션을 불러오지 못할 때(페이지의 `fetch`를 503 응답으로 바꿔 재현, 1280px·375px): 오늘 할 일·캘린더·보관 탭이 그대로 열리고 보관 줄은 `강채원 / 데이터 분석가 / 면접 …`처럼 직무만 보인다. 넘침과 콘솔 오류는 없었다.
- 모션: 카드 `rise` 0.3초, 줄 `fade` 0.16초와 배경 전환, 이름 밑줄과 구분 단추의 전환 0.16초, 필터 상자 `pop` 0.16초. `prefers-reduced-motion: reduce`에서는 모두 없고 내용은 같다(계산된 스타일로 확인).
- 작업 중 1280px·375px의 목록, 375px의 필터 상자, 1280px의 결과 없음·`연락 기록`이 열린 상세·25명 목록, 375px의 25명 목록, 320px의 빈 화면을 캡처해 직접 열어 봤다.
- 만들면서 찾아 고친 것: (1) `연락 기록`으로 여는 상세가 브라우저에서 폼이 닫힌 채 떴다(위 수정). jsdom은 닫힌 `<details>` 안의 포커스를 그대로 두어 테스트가 통과하고 있었고, 폼의 `open` 속성을 보는 테스트를 더했다. (2) 시드의 보관 다섯 명 때문에 `App.test.tsx` 등의 인원 기대값이 어긋났다. 원인이 픽스처임을 확인하고 픽스처를 고쳤다(앱 동작 문제가 아님). (3) 측정 스펙의 빈 화면 기준점을 양쪽 구조가 다른 `main`으로 잡아 6개가 어긋나 보였다. 기준점을 머리줄로 고쳤다. (4) 확인 스크립트의 대기 조건 2곳이 틀려 중간에 멈췄다(탭 이동 뒤의 뒤로 가기 순서, 지원자 탭에서 보관 탭 표를 기다림).
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기, 스크린리더로 읽기, 1,000건 모드의 화면(시드는 테스트로만 확인), 배포 화면.
- 커밋 뒤에 찾은 문제와 처리(PR #50 독립 리뷰 1회차의 후속 커밋, 아래는 내가 한 것):
  - 찾은 것(리뷰 지적 가운데 조율 세션이 코드로 다시 확인해 고치라고 넘긴 세 가지): (1) 인재풀 지원자의 재연락을 다음 날짜와 함께 기록하면 연락 작업(`operations.ts`)이 `reconnectDate`를 비우고 다음 날짜를 그 연락과 같은 ID의 후속 업무로 남긴다. 보관 표는 `reconnectDate`만 읽어, 기록한 뒤 재연락 칸이 `–`가 되고 줄이 재연락일 없는 사람들 쪽으로 내려갔다. (2) 포지션을 불러오지 못했을 때 dev의 보관 화면에 있던 알림과 `포지션 정보 다시 시도` 버튼이 새 화면에서 없어졌다(위 "이슈와 시안이 정하지 않아 고른 것"의 (8)). (3) 담당자가 없는 지원자의 담당자 칸이 비어 있었다.
  - 고친 것 (1)(`applicantSelectors.ts`의 `getArchiveRows`, `ArchiveView.tsx`): 인재풀 지원자의 재연락일을 `reconnectDate`, 그것이 없으면 연락에 딸린 후속 업무(같은 ID의 연락 기록이 있고 끝나지 않은 것) 가운데 가장 이른 날로 했다. 끝난 후속 업무와 연락에 딸리지 않은 후속 업무는 세지 않는다. 이 날이 재연락 표시와 순서에 함께 쓰인다. 그날이 됐으면 이름 버튼은 `연락 기록`을 고정으로 여는 대신 `getApplicantWork`가 주는 대상을 연다. 오늘 할 일이 쓰는 함수라 두 탭이 같은 곳을 연다(`reconnectDate`면 `연락 기록`, 후속 업무면 `후속 업무 관리`).
  - 고친 것 (2)(`ArchiveView.tsx`, `App.tsx`): 제목 바로 아래에 dev의 알림(`role="alert"`, 버튼 `포지션 정보 다시 시도`)을 되살렸다. 문장은 `포지션 정보를 불러오지 못했습니다.`만 남겼다(dev의 뒷문장이 말하던 포지션 필터가 이 화면에 없다). 보이는 조건은 dev와 같은 `positionsError`이고, `App.tsx`가 이 값과 `refetchPositions`를 다시 넘긴다. 위아래 간격은 탭 화면(`.pipeline`)의 `gap`이 주므로 dev의 `mb-3`는 넣지 않았다.
  - 고친 것 (3)(`ArchiveView.tsx`): 담당자 칸을 `applicant.owner ?? '미지정'`으로 했다. 오늘 할 일 표와 같은 낱말이다.
  - 좁은 화면의 열 머리: 오늘 할 일 표에서 찾은 문제(머리 칸 다섯, 줄의 칸 셋)가 보관 표에도 있는지 보라는 지시였다. 고치기 전의 코드도 `포지션`·`담당자` 머리 칸이 그 열의 칸과 같은 `wideOnly`를 갖고 있어 375px의 접근성 트리가 열 머리 3개에 칸 3개였다. 코드는 바꾸지 않고, 머리 칸과 줄의 칸이 같은 자리에서 빠지는지를 보는 단언만 테스트에 더했다.
  - 테스트 4개. `applicantSelectors.test.ts` 1개: 손으로 만든 객체가 아니라 실제 연락 작업(`applyApplicantOperation`)을 거친 지원자로 본다. 다음 날짜와 함께 기록하면 그 날이 재연락일이 되고, 다음 날짜가 없으면 재연락일이 없으며, 둘이면 이른 날, 끝낸 것은 빠지고, 연락에 딸리지 않은 후속 업무는 보관 여부와 관계없이 세지 않는다. 예정으로만 적은 연락은 `reconnectDate`를 그대로 두고, 인재풀이 아니면 재연락일이 없다. 순서와, `getApplicantWork`의 대상이 `연락 기록`에서 `후속 업무 관리`로 바뀌는 것도 본다. `App.workflow.test.tsx` 1개: 화면에서 재연락을 다음 날짜(오늘)와 함께 기록하면 저장된 `reconnectDate`가 빈 값이 되고, 줄의 표시가 `지연`에서 `오늘`로 바뀌며, 이름을 누르면 `후속 업무 관리` 폼이 보이고, 오늘 할 일의 `후속 업무 처리` 버튼도 같은 폼을 연다. `App.test.tsx` 2개: 포지션 조회가 실패하면 알림과 버튼이 보이고 줄은 직무만 보이다가, `포지션 정보 다시 시도` 뒤 알림이 사라지고 포지션과 팀이 보인다. 담당자 없는 지원자의 칸이 `미지정`이고 머리 칸과 줄의 칸이 `wideOnly`를 같은 자리에 갖는다.
  - 고치기 전에 실패하는 것을 먼저 봤다: 순수 함수 테스트는 `expected undefined to be '2026-10-09'`, 흐름 테스트는 재연락 칸이 `오늘`이 아니라 `–`, 알림 테스트는 `role="alert"`를 찾지 못함, 담당자 테스트는 빈 칸. 이름 버튼의 대상을 `연락 기록` 고정으로 되돌리면 흐름 테스트가 `후속 업무 관리` 폼을 찾지 못해 실패하는 것도 확인하고 다시 고친 코드로 돌렸다.
  - 브라우저(헤드리스 Chrome을 CDP로 조작, 새 프로필, 저장 데이터를 지운 뒤, 1280px·375px, 개발 서버 `VITE_MOCK_FAILURE_RATE=0`, 이 커밋의 작업 트리) 재연락: 강채원 줄은 `1일 지연`이고 누르면 전처럼 `연락 기록`이 열려 그 안에 포커스가 있다. `연락 기록`에 실행한 연락을 재연락 기한 오늘로 저장하면, 저장 데이터의 `reconnectDate`가 빈 값이고 후속 업무 `contact-applicant-005-1`(2026-12-24)이 생긴다. 보관 표의 그 줄은 `오늘`이고 여전히 맨 위다. 그 줄과 오늘 할 일의 `후속 업무 처리: 강채원` 버튼이 모두 `후속 업무 관리`가 열린 상세를 띄운다. 가로 넘침은 두 폭 모두 0px이다.
  - 브라우저 알림(페이지의 `fetch`를 감싸 `GET /api/positions`만 503으로 답하게 함): 처음부터 실패하면 알림 `포지션 정보를 불러오지 못했습니다.`와 `포지션 정보 다시 시도`가 표 위에 보이고 강채원 줄의 포지션 칸은 `데이터 분석가`뿐이다. 알림 상자는 1280px에서 가로 24~1256px에 높이 58px, 375px에서 가로 16~359px에 높이 90px(버튼이 다음 줄로 내려감)로 화면 안에 있다. 버튼을 누르면 알림이 사라지고 칸이 `데이터 분석가`와 `데이터팀`이 된다. 목록을 가진 채 재조회만 실패해도 알림은 보이고(dev의 조건 그대로), 줄은 가진 목록의 포지션과 팀을 그대로 보이며 버튼을 누르면 알림이 사라진다. 지원자 탭의 같은 알림도 그 상태에서 보인다. 넘침은 모두 0px이다.
  - 브라우저 `미지정`: 목 API는 저장된 지원자에 담당자가 없으면 불러올 때 시드의 담당자로 다시 채운다(`mockDb.ts`의 `migrateWorkspaceFields`). 저장 데이터로는 이 상태를 만들 수 없어 `GET /api/applicants` 응답에서 강채원의 담당자를 지운 채로 열었다. 1280px에서 그 줄의 담당자 칸이 `미지정`이고, 375px에서는 담당자 열이 숨어 줄이 `강채원 데이터 분석가 / 면접 면접 평가 미흡 / 1일 지연`이다. 넘침은 0px이다.
  - 브라우저의 접근성 트리(`Accessibility.getFullAXTree`): 375px은 열 머리가 `지원자`, `종료 단계`, `재연락` 3개이고 다섯 줄 모두 칸이 3개다. 1280px은 열 머리 5개에 칸 5개다. 고치기 전과 같다.
  - 찾았지만 고치지 않은 것(여섯 가지 수정의 범위 밖): `후속 업무 관리`로 여는 상세는 폼은 열리는데 브라우저에서 포커스가 `상세 패널 닫기`에 남는다. 보관 줄과 오늘 할 일의 버튼이 같고, 오늘 할 일의 `오퍼 준비`(`오퍼 관리`)도 같다. `ApplicantDetail.tsx`의 `focusWork`가 숨겨 둔 폼을 연 뒤 한 프레임 뒤에 포커스를 주는데, 그 프레임이 React가 `hidden`을 지우기 전에 오는 경우가 있었다(한 번 잰 값: 프레임 63ms, `hidden` 제거 86ms. `면접 일정 관리`는 `hidden` 제거 96ms, 프레임 97ms라 포커스가 들어갔다). 이 코드는 `연락 기록`의 처음 값 말고는 dev와 같다. jsdom에서는 포커스가 들어가므로 흐름 테스트는 포커스가 아니라 폼이 보이는 것을 단언한다.
  - 규칙을 글자 그대로 따라 남은 경우: 재연락일이 앞날로 남아 있는데(`reconnectDate`보다 앞선 날짜의 연락을 다음 날짜와 함께 기록) 그 연락의 후속 업무가 먼저 기한이 되면, 보관 표는 `reconnectDate`를 보이고 오늘 할 일은 그 후속 업무를 올린다. 지시가 "`reconnectDate`, 없으면 후속 업무"여서 그대로 뒀다.
  - 화면 캡처: 같은 스크립트로 다시 찍은 `tabs-after-archive-1280.png`는 전에 찍은 파일과 바이트까지 같다. `tabs-after-archive-375.png`는 탭 줄(가로 16~263px, 세로 17~47px)의 2,169픽셀만 달랐다. 좁은 화면에서 선택한 탭으로 탭 줄을 미는 `App.tsx`의 effect가 지원자와 포지션 가운데 어느 응답이 먼저 오느냐에 따라 22px 덜 밀기 때문이고(dev에도 있는 코드), 더 찍은 6번 가운데 2번은 바이트까지 같았다. 캡처에 찍힌 화면은 바뀌지 않아 다시 찍지 않았다.
  - 실행(Node v24.18.0, 이 커밋의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 530개 통과(42.04초, 직전 `uptime`의 1분 load average 2.25). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). 프롬프트 계약 테스트와 `git diff --check`의 결과는 PR 본문에 적는다.
  - 확인하지 않은 것(`미검증`): 실제 스크린리더로 읽기, Safari·Firefox, 실제 네트워크 단절로 만든 조회 실패(페이지의 `fetch`를 감싼 503으로만 재현했다), 과제 확인이 가장 이른 후속 업무일 때 보관 줄이 여는 곳(`getApplicantWork`의 `과제 관리` 갈래).

### 연결 커밋

- 예정 메시지:

  ```text
  feat(archive-redesign): 보관·인재풀 탭을 구분·검색과 한 표로 바꿈

  - 단계 칩·정렬·추가 필터가 있던 목록을 전체 | 인재풀 | 보관 구분, 이름 검색, 직무·담당자 필터와 표 하나로 바꿈
  - 표에 포지션과 팀, 종료 단계와 사유, 담당자, 재연락일을 두고 재연락일이 이른 순, 그다음 최근 보관 순으로 놓음
  - 재연락일이 된 지원자는 상세가 연락 기록이 열린 채로 뜸. 처음부터 연락 기록으로 열면 폼이 다시 닫히던 것을 고침
  - 검색·필터·페이지를 화면 안의 상태로 두고, 쓰는 곳이 없어진 필터·정렬 코드와 테스트를 지움. 예전 주소는 그대로 열림
  - 시드의 불합격자 다섯 명을 보관 상태로 두고(인재풀 셋) 지원자 탭 숫자는 보관한 사람을 뺀 수로 바꿈
  ```

- 해시: 최종 동기화 대기
- 예정 메시지(후속):

  ```text
  fix(archive-redesign): 다음 재연락일과 포지션 조회 실패 알림을 보관 표에 되살리고 빈 담당자 칸에 미지정을 적음

  - 재연락을 다음 날짜와 함께 기록하면 재연락 칸이 –가 되던 것을, 그 연락이 남긴 후속 업무의 날짜를 재연락일로 읽게 고침. 그날이 되면 줄이 오늘 할 일과 같은 곳(연락 기록 또는 후속 업무 관리)을 엶
  - 포지션을 불러오지 못했을 때의 알림과 포지션 정보 다시 시도 버튼을 되살림
  - 담당자가 없는 지원자의 담당자 칸에 미지정을 적음
  ```

- 해시: 최종 동기화 대기

## [work-dates] 탭마다 다르던 할 일과 기한을 한 계산으로 맞춤

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 20번과 21번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- 이슈 #51의 커밋 일곱 개(`[work-dates]`, `[progress-count]`, `[hire-offer]`, `[screen-state]`, `[form-values]`, `[record-wording]`, `[current-screens]`)가 이 두 문장에 걸친다. 나머지 여섯 절도 같은 프롬프트를 적는다.

### 프롬프트 20 — 네 탭의 구현 전후 화면을 본 뒤

조율 세션이 네 탭의 구현 전후 화면을 보여 주고 "화면이 괜찮으면 PR #50을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 21 — PR #50 배포 뒤 재연락 문제를 들은 뒤

PR #50 배포 뒤, 조율 세션이 재연락한 지원자가 오늘 할 일에 남는 문제를 설명하고 "이 재연락 문제를 다음 작업으로 고칠까요?"라고 묻자 사용자가 답한 문장이다.

```text
문제 없을 때까지 알아서 계속해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/51 (에픽 #36). 이 절은 그중 "1. `fix(work-dates)` 할 일과 기한"의 여섯 항목이다.
- 보관한 지원자의 후속 업무는 기한이 오늘이거나 지났을 때만 오늘 할 일에 넣는다. 캘린더와 보관 탭에는 앞날 일정이 그대로 보인다.
- 현재 단계의 일에 새 날짜를 저장하면(오퍼 저장, 현재 단계 평가의 계획 저장, 면접 단계의 일정 저장) 옛 업무 기한 `dueDate`를 지운다.
- 캘린더는 보내지 않은 오퍼의 준비 기한을 `오퍼 준비`로 적고 수락한 오퍼에는 만들지 않는다. 면접 일정을 새로 잡아야 하는 동안에는 그 면접 평가의 기한을 세지 않는다.
- 보드·목록·상세와 오늘 할 일이 같은 날짜를 쓰도록 계산을 한 함수로 모으고, 면접 단계에서 재개하면 오늘 이후의 예정·확정 면접을 되살린다.

### AI 출력 요지

- 1-1(`model/workspaceSelectors.ts`의 `getTodayActionableApplicants`): 끝나지 않은 후속 업무가 있으면 누구든 넣던 조건에, 보관한 지원자는 그 업무의 기한이 오늘이거나 지났을 때만이라는 조건을 더했다. `reconnectDate`와 같은 규칙이다. 캘린더(`getCalendarEvents`)와 보관 표(`getArchiveRows`)는 건드리지 않아 앞날 일정이 그대로 보인다.
- 1-2(`model/operations.ts`): 오퍼 저장은 처우협의 단계일 때, 평가 계획 저장과 재평가 등록은 그 평가가 현재 단계의 평가일 때, 면접 일정 저장은 면접 단계일 때 `dueDate`를 지운다. 다른 단계의 일을 저장하면 그대로 둔다. `담당 업무 편집`(`work`)이 넣는 `업무 기한`은 전처럼 저장되고 센다.
- 1-3(`getCalendarEvents`): 처우협의 단계의 업무 기한 이벤트 이름을 `오퍼 응답 기한`에서 `오퍼 준비`로 바꾸고, 오퍼가 수락 상태이면 만들지 않는다. 보낸 오퍼의 `오퍼 응답 기한`(회신 기한)은 그대로다. 조건은 `getApplicantWork`가 `오퍼 준비`를 고르는 조건과 같다.
- 1-4(`workspaceSelectors.ts`의 `getDueEvaluations`): 기한을 세는 미작성 평가를 한 함수로 모으고, 면접 일정을 새로 잡아야 하는 동안(`needsInterviewSchedule`)에는 비운다. `getWorkDueDates`와 캘린더의 `평가 마감`이 이 함수를 쓴다. 저장되는 평가의 `dueDate`(이동한 날)는 그대로다.
- 1-5(`model/applicantSelectors.ts`의 `getWorkDate`): `getApplicantStatus`와 `getTodayGroups`가 따로 하던 날짜 계산을 이 함수 하나로 옮겼다. 지난 기한이 있으면 가장 오래된 지난 기한, 오늘이 기한인 일이나 오늘 면접이 있으면 오늘, 그 밖에는 할 일의 기한(없으면 남은 기한 중 가장 이른 날)이다. 상태 띠의 글자와 색은 오늘 할 일과 같은 `getDueTag`로 만든다.
- 1-6(`operations.ts`의 `lifecycle`): 면접 단계에서 `ACTIVE`로 재개할 때, 꺼져 있던 일정이 예정·확정 상태이고 날짜가 재개한 날 이후(그날 포함)이면 다시 켠다. 지난 면접과 취소·연기·노쇼·완료는 켜지 않는다. 보류에서 재개할 때는 일정이 꺼진 적이 없어 바뀌는 것이 없다.
- 두 계산을 모으면서 달라진 것: (1) 오늘 할 일은 가장 오래된 기한이 오늘이면 할 일의 기한이 뒤여도 `오늘`로 묶는다(전에는 `예정`). (2) 보드·목록·상세는 오늘 면접이 있으면 할 일이 `평가 작성`이어도 `오늘`이다(전에는 평가 기한). (3) 할 일에 기한이 없고 다른 남은 기한이 있으면 오늘 할 일도 그 날짜를 보인다(전에는 `–`). (4) 평가를 이미 쓴 예정 면접의 날짜가 지났으면 보드·목록·상세가 지난 날짜 대신 `N일 지연`을 보인다(오늘 할 일은 전부터 `지연`으로 묶었다).
- 테스트 6개를 더했다. `workspaceSelectors.test.ts` 3개(1-1, 1-3, 1-4), `operations.test.ts` 2개(1-2, 1-6), `applicantSelectors.test.ts` 1개(1-5). 손으로 만든 객체 대신 시드 지원자(강채원, 최현우, 김민지, 윤도현, 조상우, 양혜진 등)에 실제 작업(`applyApplicantOperation`, `applyStageTransition`)을 적용해 만든 상태로 본다.
- 1-5 테스트는 30명·1,000명 시드를 기준일 세 개(2026-12-24, 2026-12-28, 2027-03-02)로 만들어 오늘 할 일의 모든 줄이 같은 지원자의 상태 띠와 할 일·날짜·색이 같은지 보고, 이 이슈의 사례(재연락, 오퍼 발송, 평가 계획 변경, 일정 등록, 면접으로 이동, 재개, 오늘이 기한인 다른 일, 오늘 면접, 보류 중 과제 확인, 결과를 적지 않은 지난 면접)도 같은 방법으로 본다.
- 기존 테스트 1개를 고쳤다. 시드 주간 캘린더(`calendar events of the 30 seed`)의 둘째 날에서 `윤도현 평가 마감`을 뺐다. 윤도현은 면접 일정이 없어 1-4의 대상이다.
- 문서: `docs/PRD.md`의 FR-04(대상, 줄의 날짜)와 FR-05(표시 대상)를 바뀐 동작에 맞췄다.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 536개 통과(109.66초, 직전 `uptime`의 1분 load average 32.67). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과. `git diff --check` 종료 코드 0.
- 고치기 전에 실패하는 것을 먼저 봤다. 1-1 `expected [ { id: 'applicant-005', … } ] to deeply equal []`, 1-2 `expected '2026-12-26' to be undefined`, 1-3 `expected [ '2026-12-26 오퍼 응답 기한' ] to deeply equal [ '2026-12-26 오퍼 준비' ]`, 1-4 `expected [ '2026-12-28' ] to deeply equal []`, 1-5는 오늘이 기한인 다른 일이 있는 지원자의 줄에서 불일치. 1-6은 테스트를 처음 쓸 때 시드 일정에 없는 `status` 값을 기대해 엉뚱한 줄에서 실패했다. 기대값을 고친 뒤 재개 코드만 꺼서 다시 돌려 `resumed.schedule` 단언이 실패하는 것을 보고 코드를 되돌렸다.
- 시드에서는 고치기 전에도 두 계산이 같았다(2026-12-28 시드의 오늘 할 일 14줄을 상태 띠와 나란히 출력해 확인). 1-5 테스트가 고치기 전에 실패한 곳은 이 이슈의 사례 쪽이다.
- 브라우저(헤드리스 Chrome을 CDP로 조작, 새 프로필, 저장 데이터를 지운 2026-12-28 시드, 1280px, 실패율을 0으로 둔 개발 서버의 이 작업 트리. 확인 스크립트 14개 단언 모두 통과):
  - 1-1: 강채원은 오늘 할 일 `전체`에 `재연락 기록 / 1일 지연`으로 있고 탭은 `오늘 할 일 5명`이다. 재연락을 다음 날짜 2027-01-11과 함께 기록하면 줄이 없어지고(14줄에서 13줄) 탭이 `4명`이 된다. 보관 표의 재연락 칸은 `01.11`이고 캘린더 2주 뒤 화면의 2027.01.11에 `재연락: 데이터 분석가 포지션 재오픈 안내`가 있다.
  - 1-2: 최현우는 보드·목록·오늘 할 일에서 `오퍼 준비 / 2일 지연`이다. 오퍼를 회신 기한 2027-01-05로 보내면 보드와 목록이 `오퍼 응답 확인 01.05`가 되고 오늘 할 일에서 빠진다. 저장된 `dueDate`는 없다.
  - 1-3: 홍나연(오퍼 초안)에 업무 기한 12.30을 넣으면 캘린더에 `홍나연 오퍼 준비`가 보이고 보드도 `오퍼 준비 12.30`이다. 오퍼를 수락으로 저장하고 업무 기한을 다시 넣으면 캘린더에 오퍼 이벤트가 없다.
  - 1-4: 조상우를 면접으로 옮기면 보드와 목록은 날짜 없는 `면접 일정 등록`, 오늘 할 일은 `면접 일정 등록 / –`, 캘린더에는 조상우의 이벤트가 없고 `일정 미정`에 있다.
  - 1-6: 양혜진(면접 12.30 15:00)을 철회하면 캘린더에서 면접이 빠지고 `종료 확인 통보`만 남는다. 재개하면 12.30에 `평가 마감`과 `15:00 화상 면접`이 돌아온다. 이지우의 면접을 어제로 옮긴 뒤 철회·재개하면 보드·목록·오늘 할 일이 지연 없이 `면접 일정 등록`이고 캘린더에 없으며 `일정 미정`에 있다.
  - 콘솔 오류는 없었다.
- 확인 스크립트의 단언 하나가 처음에 틀렸다. 카드의 지원일(`11.16 지원`)을 기한으로 읽어 1-4를 실패로 찍었다. 할 일 이름 바로 뒤에 기한이 오는지만 보도록 고쳐 다시 돌렸다(화면 값은 처음부터 위와 같았다).
- 이슈가 정하지 않아 고른 것: (1) 재평가 등록도 현재 단계 평가의 새 날짜로 보고 `dueDate`를 지운다. (2) 오퍼 초안을 저장해도 `dueDate`를 지운다(이슈의 "오퍼 저장" 그대로). 그 뒤 `오퍼 준비`는 `업무 기한`을 다시 넣기 전까지 날짜가 없다. (3) 면접 일정을 취소·연기·노쇼로 저장해도 지운다(이슈의 "면접 단계의 일정 저장" 그대로). (4) 캘린더의 `오퍼 준비`는 `getApplicantWork`와 같은 조건이라, 재개해 끝난 수락 오퍼(`active: false`)가 남은 지원자에게도 만들지 않는다.
- 찾았지만 고치지 않은 것(이슈 범위 밖): 평가를 이미 쓴 예정 면접의 날짜가 지나도 그 지원자는 오늘 할 일에 오르지 않는다(`getWorkDueDates`가 면접 날짜를 세지 않는다). 다른 이유로 오른 경우의 날짜 표시만 위 (4)처럼 맞췄다.
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기, 375px에서의 이 scope 화면(바뀐 것은 값이고 배치는 그대로다. 좁은 화면 측정은 `[screen-state]`에서 한다), 1,000건 모드의 화면(시드는 테스트로만 확인).

### 연결 커밋

- 예정 메시지:

  ```text
  fix(work-dates): 탭마다 다르던 할 일과 기한을 한 계산으로 맞춤

  - 보관한 지원자의 후속 업무는 기한이 된 뒤에만 오늘 할 일에 올림. 재연락을 앞날로 기록해도 날짜 없는 보관 기록 확인으로 남던 것을 고침
  - 오퍼·현재 단계 평가 계획·면접 일정을 저장하면 옛 업무 기한을 지워, 기한을 미룬 뒤에도 N일 지연이 남던 것을 고침
  - 캘린더에서 보내지 않은 오퍼는 오퍼 준비로 적고 수락한 오퍼는 뺌. 일정을 잡아야 하는 면접의 평가 기한은 세지 않음
  - 보드·목록·상세와 오늘 할 일의 날짜를 getWorkDate 하나로 계산하고, 면접 단계에서 재개하면 오늘 이후의 예정 면접을 되살림
  ```

- 해시: 최종 동기화 대기

## [progress-count] 보류를 진행 중으로 세고 철회·오퍼 거절은 보드에서도 기본으로 뺌

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 20번과 21번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[work-dates]`와 같은 프롬프트다. 이슈 #51의 커밋 일곱 개가 이 두 문장에 걸친다.

### 프롬프트 20 — 네 탭의 구현 전후 화면을 본 뒤

조율 세션이 네 탭의 구현 전후 화면을 보여 주고 "화면이 괜찮으면 PR #50을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 21 — PR #50 배포 뒤 재연락 문제를 들은 뒤

PR #50 배포 뒤, 조율 세션이 재연락한 지원자가 오늘 할 일에 남는 문제를 설명하고 "이 재연락 문제를 다음 작업으로 고칠까요?"라고 묻자 사용자가 답한 문장이다.

```text
문제 없을 때까지 알아서 계속해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/51 (에픽 #36). 이 절은 그중 "2. `fix(progress-count)` 진행 인원"이다.
- 결정은 "보류는 진행 중이다"이고 철회·오퍼 거절은 종료다. 포지션 탭 `진행 중`, 포지션 띠의 `진행`, 목록의 기본 행이 보류를 넣어 센다.
- 포지션 탭의 `진행 중`과 리포트 포지션표의 단계 합계가 시드와 보류·철회 사례에서 같아야 한다.
- 철회·오퍼 거절한 지원자는 보드의 서류검토·면접·처우협의 컬럼에서도 기본으로 빠지고, `종료 포함`을 켜거나 이름으로 찾으면 보인다. 최종합격·불합격 컬럼은 그대로다.
- 할 일과 이동 가능 여부를 정하는 `isRecruiting`의 뜻은 바꾸지 않고 세는 곳만 새 기준을 쓴다.

### AI 출력 요지

- `model/stages.ts`에 `isInProgress`를 더했다. 결과가 나기 전 단계(서류검토·면접·처우협의)에 있고, 철회·오퍼 거절(`hasLeft`)이 아니며, 보관하지 않은 지원자다. 보류는 포함한다. `hasLeft`·`isHired` 옆에 두어 세는 기준이 한 파일에 모인다.
- 세는 곳 네 군데를 이 함수로 바꿨다. 포지션별 `activeCount`(`workspaceSelectors.ts`의 `getPositionSummaries`. 포지션 탭의 `진행 중`), 포지션 띠 첫 칸의 `진행`(`ApplicantsView.tsx`), 목록의 기본 행(`applicantSelectors.ts`의 `getListApplicants`), 리포트 포지션 표의 단계별 인원(`recruitmentInsights.ts`의 `getPositionInsights`).
- 리포트 쪽은 전에 `!hasLeft`만 봤다. 같은 함수를 쓰면서 달라지는 경우는 보관한 뒤 재개한 지원자 하나다(보관은 종료한 지원자만 할 수 있다). 이 경우 전에는 리포트만 셌고 이제 두 화면 모두 세지 않는다.
- 보드: `getBoardApplicants`(`applicantSelectors.ts`)를 더해 `App.tsx`가 보드에 넘기는 지원자를 거른다. `종료 포함`이 꺼져 있고 이름 검색이 없으면 결과 전 단계의 철회·오퍼 거절 지원자를 뺀다. 최종합격·불합격 단계의 지원자는 거르지 않는다. 조건은 목록과 같다.
- `isRecruiting`(`workspaceSelectors.ts`)은 그대로다. 할 일(`getApplicantWork`), 기한(`getWorkDueDates`), 이동할 단계(`ApplicantDetail`·`ApplicantBoard`), 평가·일정의 활성 여부가 계속 이 함수를 쓴다.
- 테스트 4개를 더하고 2개를 고쳤다. 더한 것: `stages.test.ts` 1개(`isInProgress`의 단계·상태별 값), `recruitmentInsights.test.ts` 1개(시드와 보류·철회·오퍼 거절·보관 사례에서 포지션마다 `진행 중`이 리포트 단계 칸의 합과 같음), `applicantSelectors.test.ts` 1개(목록과 보드의 기본·`종료 포함`·이름 검색), `ApplicantBoard.test.tsx` 1개(화면에서 보류는 보드·목록·띠에 남고 철회는 `종료 포함`이나 이름 검색 때만 보임). 고친 것: `App.workflow.test.tsx`의 보류 테스트는 `진행 0`을 기대하던 것을 `진행 1`로 바꾸고 이름을 고쳤다(옛 규칙을 고정하던 테스트). `App.test.tsx`의 띠 인원 테스트는 기대값 계산을 `isInProgress`로 바꿨다.
- 문서: `docs/PRD.md`의 포지션 수용 기준에 진행 중의 뜻 한 줄을 더했다.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 540개 통과(58.63초, 직전 `uptime`의 1분 load average 39.31). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과. `git diff --check` 종료 코드 0.
- 고치기 전 규칙으로 실패하는 것을 봤다. 순서가 뒤바뀌어 구현을 먼저 했기 때문에, 새 함수는 둔 채 세는 곳 네 군데와 보드만 옛 조건으로 되돌려 돌렸다. 4개가 실패했다(목록 `expected [ 'late-2' ] to deeply equal [ 'late-2', 'held' ]`, 포지션 `expected [ '프로덕트 디자이너', 3 ] to deeply equal [ '프로덕트 디자이너', 4 ]`, 보드 화면 테스트, 띠의 `진행 1`). 그 뒤 고친 코드로 되돌려 통과를 확인했다. `isInProgress` 단위 테스트는 함수가 새것이라 이 방법으로는 실패를 볼 수 없다.
- 브라우저(헤드리스 Chrome을 CDP로 조작, 새 프로필, 저장 데이터를 지운 2026-12-28 시드, 1280px, 실패율을 0으로 둔 개발 서버의 이 작업 트리. 확인 스크립트 11개 단언 모두 통과):
  - 시드: 포지션 탭의 `진행 중`이 데이터 분석가 3, 프로덕트 디자이너 5, 백엔드 개발자 4, 프론트엔드 개발자 3, 프로덕트 매니저 1, QA 엔지니어 4이고 리포트 포지션 표의 단계 칸 합과 포지션마다 같다. 띠는 `전체 포지션 진행 20`, 목록(`내 담당만` 끔)은 20줄이다.
  - 임우진을 보류로, 고민재를 철회로 바꾸면(둘 다 프로덕트 디자이너, 서류검토): 포지션 탭과 리포트가 프로덕트 디자이너 4로 같고, 띠는 `진행 19`, 목록은 19줄이며 임우진이 있고 고민재가 없다.
  - 보드(프로덕트 디자이너): 서류검토 컬럼이 `서류검토 2명`(임우진, 황승민)이다. `종료 포함`을 켜면 `3명`(고민재 포함), 이름 `고민재`로 찾으면 보드와 목록 모두 고민재 한 명이다.
  - 최종합격한 안서윤을 오퍼 거절로 바꿔도 최종합격 컬럼(`종료 포함`으로 연 것과 직접 펼친 것 모두)에 그대로 있다.
  - 콘솔 오류는 없었다.
- 확인 스크립트의 읽는 쪽이 두 번 틀렸다. 리포트 표가 그려지기 전에 읽어 빈 값을 얻었고, 보드 카드의 이름을 카드 전체 글자로 읽었다. 표의 여섯 줄을 기다리고 이름을 `aria-label`에서 읽도록 고쳐 다시 돌렸다(화면 값은 처음부터 위와 같았다).
- 이슈가 정하지 않아 고른 것: (1) 보관한 지원자는 진행 중에서 뺀다. 지원자 탭이 보관한 사람을 보이지 않는 것과 같다. (2) 보드에서 빠진 철회·오퍼 거절 지원자는 컬럼 인원(`서류검토 2명`)에서도 빠진다. (3) 띠의 포지션별 칸은 `합격 n/m`만 보여 바꿀 `진행`이 첫 칸 하나뿐이다.
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기, 375px에서의 이 scope 화면(바뀐 것은 인원이고 배치는 그대로다), 1,000건 모드의 화면.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(progress-count): 보류를 진행 중으로 세고 철회·오퍼 거절은 보드에서도 기본으로 뺌

  - 보류한 지원자가 포지션 탭의 진행 중과 목록에서는 빠지고 리포트와 보드에는 있던 것을, 진행 중 기준 isInProgress 하나로 맞춤
  - 포지션 탭 진행 중, 포지션 띠의 진행, 목록의 기본 행, 리포트 포지션 표의 단계 인원이 같은 기준을 씀
  - 철회·오퍼 거절한 지원자는 보드의 결과 전 컬럼에서 기본으로 빼고 종료 포함이나 이름 검색 때 보임
  - 할 일과 이동 가능 여부를 정하는 isRecruiting은 그대로 둠
  ```

- 해시: 최종 동기화 대기

## [hire-offer] 오퍼 수락 없이 최종합격으로 옮길 때 경고하고 최종합격에서 오퍼를 기록할 길을 둠

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 20번과 21번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[work-dates]`와 같은 프롬프트다. 이슈 #51의 커밋 일곱 개가 이 두 문장에 걸친다.

### 프롬프트 20 — 네 탭의 구현 전후 화면을 본 뒤

조율 세션이 네 탭의 구현 전후 화면을 보여 주고 "화면이 괜찮으면 PR #50을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 21 — PR #50 배포 뒤 재연락 문제를 들은 뒤

PR #50 배포 뒤, 조율 세션이 재연락한 지원자가 오늘 할 일에 남는 문제를 설명하고 "이 재연락 문제를 다음 작업으로 고칠까요?"라고 묻자 사용자가 답한 문장이다.

```text
문제 없을 때까지 알아서 계속해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/51 (에픽 #36). 이 절은 그중 "3. `fix(hire-offer)` 오퍼 수락과 최종합격"이다.
- 유효한 오퍼 수락 없이 처우협의에서 최종합격으로 옮기면 `오퍼 수락 기록이 없습니다.` 경고를 보인다. 다른 경고처럼 사유를 적으면 진행한다.
- 최종합격 단계에서 유효한 오퍼 수락이 없으면 입사일을 저장할 수 없는데 `오퍼 관리`를 열 길이 없다. 이때만 상세의 업무 버튼에 `오퍼 관리`를 보인다.
- `입사 관리`의 `오퍼 수락(완료)`가 철회 뒤 재개해 끝난 오퍼에도 나온다. 유효한 오퍼만 센다. `회사 최종 합격`은 그대로 둔다.

### AI 출력 요지

- `model/stages.ts`에 `hasAcceptedOffer`를 더했다. 오퍼가 유효하고(`hasActiveOffer`: 철회·거절로 끝나지 않음) 상태가 수락인 경우다. 입사를 기록할 수 있는지 보는 `canRecordEmployment`도 같은 조건을 따로 적고 있어서 이 함수를 쓰도록 바꿨다(뜻은 그대로).
- 경고: `getTransitionIssues`(`model/operations.ts`)가 처우협의 → 최종합격이고 `hasAcceptedOffer`가 아닐 때 `오퍼 수락 기록이 없습니다.`를 경고에 더한다. 화면과 mock 서버가 이미 경고에 진행 사유를 요구하므로 새 코드는 이 조건 하나다. 단계 정정은 화면(`App.tsx`의 `requestMove`)과 mock 서버가 경고를 쓰지 않으므로 그대로다.
- 버튼: `getPrimaryOperationTitles`(`model/applicantWork.ts`)가 최종합격 단계이고 `hasAcceptedOffer`가 아닐 때 `오퍼 관리`를 맨 앞에 넣는다. 수락을 저장하면 버튼이 사라진다.
- 문구: `ApplicantOperations.tsx`의 `입사 관리` 안내가 `오퍼 수락(완료)`를 `offer.status === 'ACCEPTED'`만으로 정하던 것을 `hasAcceptedOffer`로 바꿨다. `회사 최종 합격(…)`은 그대로다.
- 테스트 5개를 더하고 2개를 고쳤다. 더한 것: `stages.test.ts` 1개(유효한 수락의 조건), `operations.test.ts` 1개(처우협의 → 최종합격만 경고하고 수락·초안·끝난 수락·다른 이동을 가름), `applicantWork.test.ts` 1개(버튼이 나오는 경우와 나오지 않는 경우), `ApplicantDetail.test.tsx` 1개(상세의 버튼과 `오퍼 수락(미완료)`), `App.workflow.test.tsx` 1개(수락 없이 최종합격으로 옮기고, 오퍼 수락과 입사 예정일을 저장하는 흐름). 고친 것: `applicantWork.test.ts`의 최종합격 버튼 기대값(오퍼가 없는 지원자라 `오퍼 관리`가 더해짐), `App.test.tsx`의 `requires confirmation only for terminal stage moves`(경고 없는 확인을 보는 테스트라 지원자에게 수락한 오퍼를 줌).
- 문서: `docs/PRD.md` FR-08 수용 기준에 한 줄을 더했다.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 545개 통과(46.55초, 직전 `uptime`의 1분 load average 8.28). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과. `git diff --check` 종료 코드 0.
- 그 앞의 전체 실행은 1개 실패, 544개 통과였다(1분 load average 13.91). 실패한 것은 기존 `App.test.tsx`의 `requires confirmation only for terminal stage moves`로, 오퍼가 없는 지원자를 최종합격으로 옮기면서 사유 없이 확인하던 테스트다. 새 경고 때문에 사유가 필요해진 것이어서 지원자에게 수락한 오퍼를 주었고 위 실행에서 통과했다.
- 고치기 전에 실패하는 것을 봤다. `hasAcceptedOffer`만 더하고 경고·버튼·문구를 고치기 전에 돌리면 5개가 실패했다(경고 `expected { warnings: [], blockers: [] } to deeply equal …`, 버튼 `expected [ '입사 관리', '후속 업무 관리' ] to deeply equal [ '오퍼 관리', '입사 관리', '후속 업무 관리' ]` 두 곳, 최종합격 버튼 기대값, 흐름 테스트). `hasAcceptedOffer` 단위 테스트는 함수가 새것이라 실패를 볼 수 없다.
- 브라우저(헤드리스 Chrome을 CDP로 조작, 새 프로필, 저장 데이터를 지운 2026-12-28 시드, 1280px, 실패율을 0으로 둔 개발 서버의 이 작업 트리. 확인 스크립트 15개 단언 모두 통과):
  - 최현우(처우협의, 오퍼 작성 중)의 상세에서 `이동`을 누르면 확인 창에 `오퍼 수락 기록이 없습니다.`가 나온다. 사유 없이 `확인`을 누르면 `미완료 업무를 확인한 진행 사유를 입력해 주세요.`가 나오고 단계는 그대로다. 사유를 적으면 최종합격이 되고 사유가 기록에 남는다.
  - 그 뒤 상세의 업무 버튼은 `후속 업무 관리`, `오퍼 관리`, `입사 관리`다. `입사 관리`는 `회사 최종 합격(완료) · 오퍼 수락(미완료)`이고, 입사 예정일을 저장하면 `활성 전형의 회사 최종 합격과 새 오퍼 수락을 먼저 기록해 주세요.`로 거부된다.
  - `오퍼 관리`에서 `지원자 수락`을 저장하면 `오퍼 관리` 버튼이 사라지고(열어 둔 폼은 `저장했습니다.`와 함께 남는다), `입사 관리`는 `오퍼 수락(완료)`가 되며 앞에서 넣은 입사 예정일이 남아 있어 그대로 저장된다.
  - 정소윤(최종합격, 수락한 오퍼)을 철회했다가 재개하면 오퍼는 `ACCEPTED`이지만 `active: false`다. 상세에 `오퍼 관리` 버튼이 나오고 `입사 관리`는 `오퍼 수락(미완료)`다. 손대지 않은 최은서(최종합격, 수락)에는 `오퍼 관리` 버튼이 없다.
  - 콘솔 오류는 없었다.
- 확인 스크립트가 두 번 멈췄다. 기록 필드 이름(`timeline`)을 틀리게 읽었고, 폼 안의 `p`가 안내와 오류 두 개인데 하나로 읽었다. 읽는 쪽만 고쳐 다시 돌렸다.
- 이슈가 정하지 않아 고른 것: (1) `오퍼 관리` 버튼은 유효한 수락이 없는 최종합격 지원자 모두에게 나온다. 보류·철회·보관 중이어도 같다(이슈 문장 그대로 읽었다). (2) 경고는 처우협의 → 최종합격의 보통 이동에만 나온다. 단계 정정으로 최종합격이 되는 경우는 다른 경고와 마찬가지로 나오지 않는다.
- 고치지 않고 본 것: 거부된 `입사 관리` 폼의 오류 문구는 오퍼 수락을 저장한 뒤 다시 열어도 다음 저장 전까지 남는다. 모든 업무 폼이 같은 방식이고 이슈에 없는 항목이라 두었다.
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기, 375px에서의 이 흐름(375px 확인 창은 전후 스크린샷으로 본다), 스크린 리더.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(hire-offer): 오퍼 수락 없이 최종합격으로 옮길 때 경고하고 최종합격에서 오퍼를 기록할 길을 둠

  - 유효한 오퍼 수락 없이 처우협의에서 최종합격으로 옮기면 경고가 없던 것을, 오퍼 수락 기록이 없습니다 경고와 진행 사유로 확인하게 함
  - 최종합격에서 수락 기록이 없으면 입사일을 저장할 수 없는데 오퍼 폼을 열 길이 없어, 이때만 상세에 오퍼 관리 버튼을 보임
  - 철회·거절로 끝난 오퍼가 입사 관리에 오퍼 수락(완료)로 나오던 것을 유효한 수락(hasAcceptedOffer)만 세게 함
  ```

- 해시: 최종 동기화 대기

## [screen-state] 재조회 실패·뒤로 가기·폼 포커스·좁은 화면에서 화면이 끊기지 않게 함

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 20번과 21번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[work-dates]`와 같은 프롬프트다. 이슈 #51의 커밋 일곱 개가 이 두 문장에 걸친다.

### 프롬프트 20 — 네 탭의 구현 전후 화면을 본 뒤

조율 세션이 네 탭의 구현 전후 화면을 보여 주고 "화면이 괜찮으면 PR #50을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 21 — PR #50 배포 뒤 재연락 문제를 들은 뒤

PR #50 배포 뒤, 조율 세션이 재연락한 지원자가 오늘 할 일에 남는 문제를 설명하고 "이 재연락 문제를 다음 작업으로 고칠까요?"라고 묻자 사용자가 답한 문장이다.

```text
문제 없을 때까지 알아서 계속해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/51 (에픽 #36). 이 절은 그중 "4. `fix(screen-state)` 화면 상태" 여섯 항목이다.
- 4-1 지원자 재조회가 실패해도 이미 받은 목록의 화면과 열린 포지션 패널을 유지하고, 본문 위에 `불러오기 실패`와 `다시 시도`만 보인다. 처음 조회 실패 화면은 그대로다.
- 4-2 상세를 닫을 때(삭제 포함) 주소를 `replace`로 바꿔, 닫은 뒤 뒤로 가도 다시 열리지 않게 한다. 4-3 할 일에서 바로 연 폼의 첫 입력칸에 포커스가 간다.
- 4-4 375px에서 선택한 탭이 숫자나 글꼴이 늦게 온 뒤에도 끝까지 보인다. 4-5 상세가 열려 있을 때 결과 알림이 아래쪽 버튼 줄을 가리지 않는다. 4-6 좁은 화면의 필터 창이 화면 안에 들어온다(320px 포함).

### AI 출력 요지

- 4-1 `App.tsx`가 지원자 조회에서도 포지션처럼 `isLoadingError`를 나눠 쓴다. 목록이 없을 때(처음 조회 실패와 그 재시도 중)만 오류 화면이고, 목록이 있는 재조회 실패(`isError`)는 탭 화면·탭 숫자·열린 패널을 그대로 둔 채 본문 위에 안내 한 줄을 더한다. 안내는 포지션 조회 실패 안내와 같은 class의 상자에 `불러오기 실패`와 `다시 시도`만 있다. `다시 시도` 버튼은 오류 화면의 것과 같은 버튼이어서 재시도 중에는 눌리지 않고 `aria-busy`가 붙는다. 버튼 크기 규칙은 `.loadError [data-slot='button']` 세 곳을 버튼의 `.retry` class로 바꿔 두 자리가 함께 쓴다. 주소의 쪽 번호를 맞추는 effect도 "목록 없음"(`isLoadingError`)일 때만 멈춘다.
- 4-2 `closeDetail`이 `setSelectedId(null)`(push) 대신 `navigate({ selectedId: null }, 'replace')`를 쓴다. 닫기 버튼·Esc·배경 누름·삭제 뒤 닫힘이 모두 이 함수를 지난다. 상세 열기와 탭 이동은 그대로 push다.
- 4-3 추정 원인이 맞았다. 브라우저에서 `focus()` 호출을 추적하니, 상세가 열린 직후 폼의 첫 입력칸에 포커스를 보내는 시점(닫기 버튼 포커스 1~3ms 뒤)에 그 폼이 아직 `hidden` 안에 있었다. `focusWork`가 `setOpenForm` 뒤 `requestAnimationFrame`을 기다리는데, effect 안의 상태 변경은 바로 그려지지 않아 프레임이 먼저 오면 숨은 칸에 포커스를 보내고 브라우저가 거부한다. `ApplicantDetail`의 `openForm` 첫 값을 `initialTarget`의 폼으로 두어(평가와 단계 이동 줄은 폼이 아니므로 제외) 처음 그릴 때부터 폼이 열려 있게 했다. 연락 기록에만 하던 방식을 모든 폼으로 넓힌 것이다.
- 4-4 추정 원인 가운데 포지션 숫자는 확인했다. 375px 새 로드에서 탭 줄 너비가 지원자 숫자가 올 때 345 → 438px, 그 뒤 포지션 숫자가 올 때 438 → 460px로 넓어지는데, 스크롤은 지원자 숫자가 올 때 한 번만 맞췄다. 글꼴은 로컬에서 30ms 안에 와서 줄 너비를 바꾸는 것을 보지 못했다. 탭 버튼마다 `ResizeObserver`를 붙여 어느 탭이든 너비가 바뀌면 선택한 탭을 다시 보이게 했다. 숫자든 글꼴이든 같은 길로 처리된다.
- 4-5 고칠 것이 없었다. `a41de10`이 넣은 규칙(`.detailPanel:has(> .detailFoot) [data-sonner-toaster][data-y-position='bottom']`)이 이미 알림을 버튼 줄 위로 올린다. 고치기 전 `dev`에서도 측정 15건이 모두 겹치지 않았다. 코드를 바꾸지 않았다.
- 4-6 760px 미만에서 필터 창을 버튼의 오른쪽 끝에 맞춰 왼쪽으로 여는 규칙이 다른 탭(`.tabView`)에만 있었다. 선택자를 `.filter .floating`으로 넓혀 지원자 탭도 같은 규칙을 쓴다. 넓은 화면은 그대로다.
- 테스트 6개를 더하고 1개를 고쳤다. 더한 것: `App.workflow.test.tsx` 4개(4-1 포지션 패널을 연 채 재조회 실패와 재시도, 4-1 여섯 탭과 열린 상세, 4-2 닫고 뒤로·열고 뒤로·앞으로, 4-2 삭제 뒤 뒤로), `ApplicantDetail.test.tsx` 1개(4-3 폼 여덟 가지를 처음부터 열고 첫 입력칸 포커스), `App.test.tsx` 1개(4-4 탭 너비가 바뀌면 선택한 탭을 다시 보임. `ResizeObserver`는 손으로 부르는 대역). 고친 것: `App.test.tsx`의 "재조회 실패 뒤 숫자가 돌아오면 탭을 다시 보인다"는 재조회 실패가 오류 화면이 되던 옛 동작을 전제해서, 같은 확인을 처음 조회 실패 뒤 재시도로 옮겼다.
- 문서: `docs/PRD.md`의 FR-07(닫을 때 `replace`, 바로 연 폼의 포커스), FR-11(재조회 실패 때 화면 유지), 15.2(탭과 필터 창), `docs/TECH_SPEC.md` 7장 조회 상태 우선순위의 2번.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 551개 통과(60.87초, 직전 `uptime`의 1분 load average 20.43). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과. `git diff --check` 종료 코드 0.
- 고치기 전에 실패하는 것을 봤다. 4-1 두 개(`Unable to find an accessible element with the role "table" and name "포지션 목록"`, 탭 화면 없음), 4-2 두 개(닫고 뒤로 가자 상세 dialog가 다시 있음, 삭제 뒤 뒤로 가자 주소에 `applicant`가 있음), 4-3(`toHaveAttribute("open")` 실패: 처음 그린 직후 폼이 열려 있지 않음), 4-4(`expected [] to have a length of 1`: 탭을 지켜보는 것이 없음).
- 브라우저 측정(헤드리스 Chrome을 CDP로 조작, 새 프로필, 2026-12-28 시드, 실패율 0인 개발 서버의 이 작업 트리. 요소가 없거나 둘 이상이면 멈추는 스크립트):
  - 4-4 375px에서 포지션 응답을 900~1,440ms 늦춘 새 로드 10회씩, 여섯 탭 60회 모두 선택한 탭이 탭 줄(16~264px) 안에 있다(포지션 205.5~263.6, 리포트 227.6~263.9, 보관·인재풀 177.9~263.6). 같은 스크립트가 고치기 전 `dev`에서는 포지션·리포트·보관·인재풀 탭에서 10회 모두 실패했다.
  - 4-5 1280px·375px·320px에서 버튼 줄의 다섯 가지 경우마다(이동 실패 뒤 이동 줄, 평가 수정 줄과 그 보류, 이동 뒤 평가 줄과 그 보류) 알림 상자와 버튼 줄 상자가 겹치지 않는다(15건 통과). 알림을 Sonner 기본 자리로 되돌리면(`BREAK_TOAST=1`) 이 확인이 실패하는 것을 `dev`에서 봤다.
  - 4-6 필터 창의 좌우: 375px 159~319(초기화 버튼 있으면 119~279), 320px 104~264(있으면 64~224). 문서 `scrollWidth`는 화면 너비와 같다. `dev`에서는 네 경우 모두 실패했다(375px 287~447, `scrollWidth` 447).
  - 가로 넘침: 1280·375·320px의 탭마다(지원자 보드·목록·상세 포함 24건) `scrollWidth`가 화면 너비를 넘지 않는다.
- 브라우저 확인(같은 환경, 1280px과 375px):
  - 확인 스크립트 63개 단언이 모두 통과했다(4-1 54개, 4-3 8개, 콘솔 1개).
  - 4-1: 일곱 화면(지원자 보드·목록, 오늘 할 일, 캘린더, 포지션, 리포트, 보관·인재풀)마다 재조회를 실패시키면 화면의 요소 수와 탭 숫자가 그대로이고 본문 위에 안내가 생긴다. 다시 실패하는 재시도 중에는 버튼이 잠기고 화면이 그대로이며, 성공하면(키보드 Enter) 안내가 사라진다. 포지션 패널은 넣은 값(목표 인원 7)과 함께 열려 있고 저장도 된다. 상세는 열린 채이고 닫은 뒤 재시도가 된다. 처음 조회 실패는 전처럼 오류 화면(탭 숫자 없음)이고 재시도로 탭이 열린다.
  - 4-1 안내의 모양: 포지션 조회 실패 안내와 나란히 띄워 계산된 스타일 16가지와 버튼 11가지를 비교했다. 차이가 없고 좌우 위치와 너비도 같다(1280px 24~1256, 375px 16~359). 안내 아래 간격은 16px이다.
  - 4-2(4개 통과): 닫고 뒤로 가도 상세가 열리지 않는다. 열어 둔 채 뒤로 가면 닫히고 앞으로 가면 열린다. 삭제 뒤 뒤로 가도 주소에 삭제한 지원자가 없다. 상세를 연 채 새로 고치면 다시 열린다.
  - 4-3(따로 돌린 포커스 확인 36개 통과): 오늘 할 일의 업무 버튼 일곱 가지(연락 기록, 후속 업무 관리, 과제 관리, 면접 일정 관리, 오퍼 관리, 입사 관리, 지원 상태 관리)와 보관·인재풀 줄에서 연 폼의 첫 입력칸에 포커스가 있고, Esc로 닫으면 누른 버튼으로 돌아간다. 캘린더 일정과 보드 카드에서 연 상세의 `오퍼 관리`도 같다. `dev`에서는 오퍼 관리·입사 관리·지원 상태 관리가 두 너비 모두 닫기 버튼에 남았다.
  - 콘솔 오류는 없었다.
- 확인 스크립트를 고친 일: (1) 새로 고침 확인이 새 문서가 그려지기 전에 읽어 한 번 실패로 찍혔다. 옛 문서에 표시를 남기고 새 문서를 기다리도록 고쳐 통과했다. (2) 캘린더는 `tr`·`li`가 없어 "줄 수가 0보다 크다"는 조건이 틀렸다. 요소 수 비교로 바꿨다. (3) 375px 보드는 한 단계만 보여 처우협의 탭을 먼저 누르게 했다. (4) 전체 페이지 캡처가 창을 잠깐 1×1로 줄여 화면이 좁은 배치로 바뀌었다 돌아오면서 카드의 등장 애니메이션 도중이 찍혔다. 화면 높이를 내용 높이로 늘려 찍도록 바꿨다. 앱 동작과는 무관하다(재조회 실패 전후로 카드 노드가 그대로인 것을 표시를 남겨 확인했다).
- 이슈가 정하지 않아 고른 것: (1) 안내의 `다시 시도`는 재시도 중 잠긴다(오류 화면의 버튼과 같음). 포지션 안내의 버튼은 잠기지 않는다. (2) 상세나 포지션 패널이 열려 있으면 안내는 그 뒤에 있어, 패널을 닫은 뒤 누를 수 있다. (3) 닫을 때 `replace`를 쓰면 주소 기록에 같은 목록 주소가 둘 남아, 닫은 뒤 첫 뒤로 가기는 화면이 그대로다. (4) 4-6은 760px 미만의 모든 필터 창에 같은 규칙을 쓴다.
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기와 터치, 스크린 리더, 느린 회선에서 글꼴이 늦게 오는 경우의 탭 줄(로컬에서는 글꼴이 줄 너비를 바꾸지 않았다), `보관·복원`과 `담당 업무 편집`을 `initialTarget`으로 여는 경우의 실제 브라우저(화면에 그렇게 여는 길이 없어 jsdom 테스트로만 봤다).

### 연결 커밋

- 예정 메시지:

  ```text
  fix(screen-state): 재조회 실패·뒤로 가기·폼 포커스·좁은 화면에서 화면이 끊기지 않게 함

  - 지원자 재조회가 실패하면 모든 탭이 오류 화면이 되고 열린 포지션 패널이 닫히던 것을, 받은 목록의 화면을 유지하고 본문 위에 불러오기 실패와 다시 시도만 보이게 함
  - 상세를 닫을 때(삭제 포함) 주소를 replace로 바꿔 닫은 뒤 뒤로 가도 다시 열리지 않게 함
  - 할 일에서 바로 연 폼이 숨겨진 채 포커스를 받아 닫기 버튼에 남던 것을, 처음부터 열어 첫 입력칸에 포커스가 가게 함
  - 탭 너비가 바뀔 때마다 선택한 탭을 다시 보이게 하고, 좁은 화면의 필터 창을 화면 안에서 열리게 함
  ```

- 해시: 최종 동기화 대기

## [form-values] 저장한 값이 폼에 그대로 나타나고 하지 않은 일이 기록되지 않게 함

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 20번과 21번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[work-dates]`와 같은 프롬프트다. 이슈 #51의 커밋 일곱 개가 이 두 문장에 걸친다.

### 프롬프트 20 — 네 탭의 구현 전후 화면을 본 뒤

조율 세션이 네 탭의 구현 전후 화면을 보여 주고 "화면이 괜찮으면 PR #50을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 21 — PR #50 배포 뒤 재연락 문제를 들은 뒤

PR #50 배포 뒤, 조율 세션이 재연락한 지원자가 오늘 할 일에 남는 문제를 설명하고 "이 재연락 문제를 다음 작업으로 고칠까요?"라고 묻자 사용자가 답한 문장이다.

```text
문제 없을 때까지 알아서 계속해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/51 (에픽 #36). 이 절은 그중 "5. `fix(form-values)` 입력 폼" 아홉 항목이다.
- 5-1 지원 접수를 저장하면 모든 칸과 임시 저장을 비우고, 창을 다시 열면 앞선 저장 결과 문구가 없다. 5-2 일괄 가져오기가 JSON이 아니거나 목록·항목 모양이 아니면 `지원자 데이터의 JSON 형식을 확인해 주세요.`를 보이고, mock 서버로 바로 보낸 잘못된 항목도 영어 예외를 돌려주지 않는다.
- 5-3 `보관·복원`은 바뀐 것만 기록하고(`보관`·`복원`·`인재풀 등록`·`인재풀 해제`·`재연락 예정일 변경`), 보관하지 않은 지원자의 첫 선택지는 `보관 안 함`이다. 5-4 인재풀 밖에서 새 재연락 예정일은 막고, 인재풀에서 빼면 있던 날짜를 지운다. 5-5 보관·인재풀 표의 `종료 단계`는 전형이 끝나지 않았으면 비운다.
- 5-6 할 일에서 연 `후속 업무 관리`와 `평가 계획·재평가`가 그 할 일을 고른 채 열린다. 5-7 `담당 업무 편집`의 `다음 할 일` 칸을 없앤다. 5-8 `희망 연봉 (만 원)`. 5-9 경력을 묻지 않은 접수자의 보드 카드에 `경력 0년`을 적지 않는다.

### AI 출력 요지

- 5-1 `OperationForm`의 `clearAfterSave`가 입력칸과 글상자만 비우던 것을 선택 칸까지 비우게 하고, 지원 접수 폼에 여섯 칸을 모두 넘겼다. 임시 저장은 원래 저장에 성공하면 지워진다. 접수 창은 닫혀도 폼을 그대로 두므로, 폼이 자기를 담은 창의 `close`를 듣고 `저장했습니다.`를 내린다. 다른 창(상세, 포지션 패널)은 닫히면 폼이 없어져 달라지는 것이 없다.
- 5-2 `model/operations.ts`에 `toIntakeList`(지원자 기록의 목록인지)와 `parseIntakeList`(글에서 그 목록을 읽음)를 두고, 가져오기 폼과 mock의 `createApplicants`가 같이 쓴다. 폼은 보내기 전에 걸러 낸다. 빈 목록(`1–500건을 입력해 주세요.`)과 값이 틀린 항목의 안내는 그대로다. 이슈가 예로 든 `[{ "name": 1 }]`은 고치기 전에도 한국어(`이름을 입력해 주세요.`)였고, 영어 예외는 `[null]`처럼 기록이 아닌 항목에서만 났다(`Cannot read properties of null (reading 'name')`).
- 5-3 보관 여부·인재풀·재연락 예정일을 저장된 값과 견주어 바뀐 것만 이름을 적고 `·`로 이은 뒤 ` · 사유`를 붙인다. 바뀐 것이 없으면 기록을 남기지 않는다. 이미 보관된 지원자는 보관일을 그대로 둔다(전에는 인재풀만 바꿔도 보관일이 오늘로 바뀌었다). 첫 선택지는 보관 여부에 따라 `활성 목록으로 복원` 또는 `보관 안 함`이다.
- 5-4 인재풀 `미등록`인데 저장된 날짜와 다른 날짜가 오면 `재연락 예정일은 인재풀에 등록해야 정할 수 있습니다.`로 막는다. 인재풀이 아니면 날짜를 빈 값으로 저장하므로, 있던 날짜를 둔 채 인재풀에서 빼면 날짜가 지워지고 기록은 `인재풀 해제`다.
- 5-5 `getArchiveRows`가 진행 중(`isInProgress`)인 지원자의 `종료 단계`를 비우고, 표는 빈 값을 재연락 칸과 같은 `–`로 그린다.
- 5-6 `getApplicantWork`가 후속 업무인 할 일에 그 업무의 ID(`taskId`)를 싣고, 네 군데에 되풀이되던 같은 반환값을 하나로 모았다. `getPlanEvaluation`이 평가 계획 폼이 고를 평가를 정한다(지금 쓸 평가 → 현재 단계의 마지막 평가 → 첫 평가). 폼은 화면에 나올 때(`shown`) 손대지 않은 상태면 그 기록을 고른다. 선택만 든 임시 저장은 마지막으로 저장한 기록일 뿐이어서 입력으로 치지 않고, 다른 칸에 적은 것이 있으면 그 기록과 입력이 먼저다. 사용자가 직접 고른 기록은 상세가 열려 있는 동안 그대로다.
- 5-7 `다음 할 일` 칸과 그 저장 값 동기화를 지우고, 저장할 때 저장된 `nextAction`을 그대로 보낸다. 5-8 칸 이름만 바꿨다. 5-9 보드 카드가 상세처럼 경력이 0이면 적지 않는다. 칸은 비워 두어 지원일이 다른 카드와 같은 오른쪽 자리에 있다.
- 테스트 18개를 더했다. `operations.test.ts` 3개(5-2, 5-3, 5-4), `applicantWork.test.ts` 2개(5-6), `applicantSelectors.test.ts` 1개(5-5), `operationsApi.test.ts` 1개(5-2 mock 서버), `RecruitmentManagement.test.tsx` 1개(5-2 폼), `ApplicantOperations.test.tsx` 6개(5-3 선택지, 5-6 세 가지, 5-7, 5-8), `ApplicantBoard.test.tsx` 1개(5-9), `App.workflow.test.tsx` 3개(5-1, 5-5, 5-6).
- 있던 테스트 5개를 고쳤다. `다음 할 일` 칸에 적던 테스트 넷은 같은 확인을 `업무 기한`으로 하거나 그 줄만 뺐다(`clears only the appended note…`, `Form sync R5`, `Form sync R6`, 컴포넌트의 `Form sync R5`). 보류 중인 인재풀 지원자의 `종료 단계`가 `면접`이라던 기대는 옛 동작이어서 5-5 테스트로 옮겨 빈 값으로 바꿨다.
- 문서: `docs/PRD.md` FR-07에 다섯 줄(폼이 고르는 기록, 담당 업무 편집의 칸, 보관·복원 기록, 재연락 예정일, 경력·희망 연봉), 19장에 세 줄(접수 저장 뒤 폼, 가져오기 안내, 종료 단계).

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 25파일 569개 통과(48.38초, 직전 `uptime`의 1분 load average 3.79). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과. `git diff --check` 종료 코드 0.
- 고치기 전에 실패하는 것을 봤다. 구현 전에 새 테스트 18개가 모두 실패했다. 5-1 저장 뒤 이름 칸에 값이 남음, 5-2 폼에 `Unexpected token '이', "이름,이메일,연락처" is not valid JSON`, mock 서버가 목록이 아닌 값에 `1–500건을 입력해 주세요.`, 5-3 인재풀만 등록했는데 기록이 `보관 · 채용 마감`, 선택지가 `활성 목록으로 복원`, 5-4 막지 않음, 5-5 `서류검토`가 나옴, 5-6 선택이 `새 업무`와 첫 평가(`evaluation-1-screen`), 5-7 칸 넷, 5-8 이름 없음, 5-9 `경력`이 있음. `toIntakeList`·`getPlanEvaluation`은 없는 함수여서 실패했다.
- 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 새 프로필, 2026-12-28 시드, 실패율 0인 개발 서버의 이 작업 트리. 요소가 없거나 둘 이상이면 멈추는 스크립트): 단언 64개가 모두 통과했다.
  - 5-1(10개): 접수 창이 첫 칸에 포커스를 두고 열린다. 한지민을 저장하면 여섯 칸이 비고 임시 저장이 없어지며 창에는 `저장했습니다.`가 있다. 닫았다 열면 그 문구가 두 폼 어디에도 없고 칸은 비어 있다. 같은 사람을 기존 지원에 연결해 다시 저장해도 선택 칸 둘이 빈다. 적기만 하고 닫은 이름은 다시 열어도 남아 있다.
  - 5-2(9개): `이름,이메일,연락처`, `{"name":"한지민"}`, `"한지민"`, `[null]`, `[1]`은 모두 `지원자 데이터의 JSON 형식을 확인해 주세요.`이고, `[]`는 `1–500건을 입력해 주세요.`, 이메일이 틀린 항목은 `이메일 형식이 올바르지 않습니다.`다. 저장된 지원자 수는 그대로다. mock 서버에 바로 보낸 `[null]`·`{}`는 형식 안내, `[{"name":1}]`은 `이름을 입력해 주세요.`를 돌려준다.
  - 5-3·5-4(11개): 송지은(보관 안 됨)의 첫 선택지는 `보관 안 함`, 신지훈(보관됨)은 `활성 목록으로 복원`이다. 신지훈에 인재풀 없이 날짜만 넣으면 막히고 저장되지 않는다. 인재풀에 날짜와 함께 등록하면 기록이 `인재풀 등록·재연락 예정일 변경 · 상반기 공고 때 다시 연락` 한 줄이고 보관일(2026-12-07)은 그대로이며 기록 목록에 보인다. 그대로 다시 저장하면 기록이 늘지 않는다. 날짜만 옮기면 `재연락 예정일 변경`, 날짜를 둔 채 인재풀에서 빼면 `인재풀 해제`이고 날짜 칸과 저장 값이 빈다. 복원하면 `복원`이고 첫 선택지가 `보관 안 함`이 된다.
  - 5-5(2개): 면접 중인 윤도현을 인재풀에 넣으면 `종료 단계`가 `–`이고, 나머지 네 줄은 단계가 있다.
  - 5-6(10개): 오늘 할 일의 `후속 업무 처리: 조상우`를 누르면 `후속 업무 관리`가 그 업무(포트폴리오 원본 요청)를 고른 채 열리고 선택 칸에 포커스가 있다. 저장한 뒤에는 저장한 업무에 머문다. 다시 열면 남은 후속 업무(추천인 확인)가 지금 할 일이라 그것을 고른다(임시 저장에는 앞의 업무가 남아 있다). 할 일이 입사 확인인 정소윤은 `새 업무`로 열리고, 새 업무를 저장한 뒤 다시 열면 전처럼 그 업무다. 이하은(면접)의 `평가 계획·재평가`는 면접 평가를 고르고 평가자·기한이 그 평가의 것이다. 김민지는 서류 평가 계획을 저장하고 면접으로 옮긴 뒤 다시 열면 면접 평가를 고른다. 서류 평가를 골라 사유를 적어 둔 채 닫으면 다음에 그 평가와 적은 사유로 열린다.
  - 5-7(2개): 칸은 `담당자`·`업무 기한`·`새 메모` 셋이고, 기한을 저장해도 저장된 `다음 할 일`(`면접 일정 등록`)이 그대로다. 5-8(1개): 칸 이름이 `희망 연봉 (만 원)`이다. 5-9(3개): 새로 접수한 한지민의 카드에 `경력`이 없고, 같은 포지션의 다른 카드 셋에는 있으며, 지원일의 오른쪽 여백이 두 카드에서 같다(12px).
  - 가로 넘침(15개): 1280·375·320px의 보관·인재풀, 포지션을 고른 보드, `보관·복원` 폼, `담당 업무 편집` 폼, 접수 창에서 문서와 창의 `scrollWidth`가 너비를 넘지 않는다. 콘솔 오류는 없었다(1개).
- 확인 스크립트와 테스트를 고친 일: (1) 접수 버튼과 오늘 할 일의 업무 버튼은 글자가 아니라 `aria-label`로 찾아야 했다. (2) 기대값 둘이 틀렸다. 조상우는 남은 후속 업무가 실제로 지금 할 일이었고, 대기 평가의 상태 문구는 `대기`가 아니라 `작성 필요`다. (3) 저장 직후 상세를 다시 그리는 사이에 닫기 버튼을 누르면 누른 자리가 어긋나 한 번 닫히지 않았다. 버튼을 화면에 올리고 0.3초 뒤, 누를 자리에 그 버튼이 있는지 확인하고 누르게 했다. 덮는 것은 없었다. (4) 서류검토 단계에는 할 일이 아닌 `후속 업무 관리`를 여는 길이 없어 그 확인을 최종합격인 정소윤으로 옮겼다. (5) 내 테스트 하나가 남긴 임시 저장 때문에 다음 테스트가 실패해, 임시 저장을 쓰는 테스트 끝에 그 파일의 다른 테스트처럼 `sessionStorage.clear()`를 넣었다.
- 이슈가 정하지 않아 고른 것: (1) 바뀐 것이 없는 `보관·복원` 저장은 기록 없이 저장됐다고만 한다. (2) 여러 변경은 띄어쓰기 없는 `·`로 잇고 사유 앞에만 ` · `를 둔다. (3) 인재풀에서 뺄 때 날짜가 지워지는 것은 `인재풀 해제`로만 적는다. (4) 이미 보관된 지원자를 다시 저장해도 보관일을 바꾸지 않는다. (5) 창을 다시 열 때 내리는 것은 `저장했습니다.`뿐이고, 저장 실패 문구는 그 입력이 아직 남아 있어 그대로 둔다. (6) 선택만 든 임시 저장은 저장하지 않은 입력으로 치지 않는다. (7) 할 일이 후속 업무가 아니면 `후속 업무 관리`는 전처럼 열린다.
- 고치지 않고 남긴 것: 일괄 가져오기에 성공해도 붙여 넣은 JSON이 글상자에 남는다(이슈는 지원 접수 폼만 말한다). JSON이 아닌 본문을 mock API에 직접 보내면 `POST /api/applicants`·`/api/positions`와 `/operations`는 영어 `SyntaxError` 문구를 돌려준다(화면은 항상 JSON을 보낸다).
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기와 터치, 스크린 리더, 500건에 가까운 큰 목록 가져오기, 상세를 열어 둔 채 다른 창에서 바뀐 할 일을 폼이 따라가는 경우.

### 연결 커밋

- 예정 메시지:

  ```text
  fix(form-values): 저장한 값이 폼에 그대로 나타나고 하지 않은 일이 기록되지 않게 함

  - 지원 접수를 저장하면 모든 칸과 임시 저장을 비우고 창을 다시 열 때 앞선 저장 문구를 내림. 일괄 가져오기가 JSON이나 목록 모양이 아니면 화면과 mock 서버가 같은 한국어 안내를 돌려줌
  - 보관·복원이 바뀐 것만 기록함(보관, 복원, 인재풀 등록, 인재풀 해제, 재연락 예정일 변경). 인재풀 밖의 새 재연락 예정일은 막고 인재풀에서 빼면 날짜를 지움
  - 보관·인재풀 표의 종료 단계를 진행 중인 지원자에게는 비움
  - 할 일에서 연 후속 업무 관리와 평가 계획·재평가가 그 할 일의 기록을 고른 채 열림
  - 저장해도 보이지 않던 다음 할 일 칸을 없애고, 희망 연봉에 단위를 적고, 묻지 않은 경력을 보드 카드에 적지 않음
  ```

- 해시: 최종 동기화 대기

## [record-wording] 기록에 내부 ID와 겹친 줄이 없고 문구·날짜·순서가 맞게 함

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 20번과 21번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[work-dates]`와 같은 프롬프트다. 이슈 #51의 커밋 일곱 개가 이 두 문장에 걸친다.

### 프롬프트 20 — 네 탭의 구현 전후 화면을 본 뒤

조율 세션이 네 탭의 구현 전후 화면을 보여 주고 "화면이 괜찮으면 PR #50을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 21 — PR #50 배포 뒤 재연락 문제를 들은 뒤

PR #50 배포 뒤, 조율 세션이 재연락한 지원자가 오늘 할 일에 남는 문제를 설명하고 "이 재연락 문제를 다음 작업으로 고칠까요?"라고 묻자 사용자가 답한 문장이다.

```text
문제 없을 때까지 알아서 계속해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/51 (에픽 #36). 이 절은 그중 "6. `fix(record-wording)` 기록과 문구" 여섯 항목이다.
- 6-1 내부 ID를 화면에서 없앤다. 포지션 변경 기록은 포지션명, 평가 선택지는 `단계 · 회차 · 상태 · 기한`, 접수의 연결 선택지는 `이름 · 이메일 · 포지션명`이다. 영구 삭제 확인의 지원 건 ID는 그대로 둔다. 6-2 단계 확인 창은 `stageWithDirection`을 쓰고 `requiredText`의 `을/를`은 받침에 맞춘다.
- 6-3 창·안내·기록의 `단계 수정`을 메뉴와 같은 `단계 정정`으로 통일하고, `최종합격·불합격은 …` 안내는 최종합격·불합격으로 옮길 때만 보인다. 이미 저장된 기록의 글은 바꾸지 않는다. 6-4 연락 한 건은 기록 한 줄이다(저장 기록이 없는 연락도).
- 6-5 기록의 날짜 표기를 `YYYY.MM.DD`로 통일한다. 예전에 저장된 줄도 화면에서는 같은 표기이고, 저장 데이터와 줄 짝짓기(`take`)는 그대로다. 6-6 기록 줄은 저장한 때에 놓는다. 바뀐 이전 입사 계획이 입사 예정일 자리로 올라가지 않고, 언제 저장했는지 모르는 앞날의 기록은 오늘보다 위에 오지 않는다.

### AI 출력 요지

- 6-1 `model/operations.ts`에 `positionTitle`(포지션명, 없으면 `미지정`)을 두고 세 곳이 쓴다. 포지션 변경 기록은 `포지션 변경 프론트엔드 개발자 → 백엔드 개발자 · 사유`, 평가 선택지는 `면접 · 2회차 · 작성 필요 · 2026.10.12`, 접수의 연결 선택지는 `김민지 · applicant1@example.com · 프론트엔드 개발자`다. 같은 흐름에서 ID를 적던 글 셋도 고쳤다. 재지원 기록은 `지원 · 경로 · 이전 지원 포지션명`, 같은 이메일 접수 거절은 `같은 이메일의 지원 내역을 확인하고 연결해 주세요.`, 정보 편집의 이메일 충돌은 `동일 이메일 지원 건이 있습니다. 동일인이면 지원 접수에서 연결해 주세요.`다. 연결 선택지가 ID를 보이지 않게 되어 이 안내들의 ID는 화면의 어느 것과도 짝이 맞지 않았다.
- 6-2 단계 확인 창의 물음이 `stageWithDirection`으로 옮길 단계를 적는다(`처우협의로`, `서류검토로`, `면접으로`, `최종합격으로`). `requiredText`는 항목 이름 마지막 글자의 받침으로 `을`·`를`을 고른다. 쓰이는 이름 17개 가운데 9개가 `를`이어야 했다(`연락처`, `접수 경로`, `평가 계획 변경 사유`, `거절 사유`, `상태 변경 사유`, `후속 업무`, `보관·복원 사유`, `삭제 사유`, `배정 변경 사유`).
- 6-3 정정 창의 제목은 `단계 정정 확인`, 물음은 `…정정할까요?`, 안내는 `정정 내역은 기록에 남습니다.`, 기록의 끝은 `(단계 정정)`이다. `최종합격·불합격은 단계 정정으로만 되돌릴 수 있습니다.`는 일반 이동 창에서 옮길 단계가 최종합격·불합격일 때만 그린다(`isTerminalStage`). `(단계 수정)`으로 저장된 기록은 손대지 않아 적힌 대로 보인다.
- 6-4 `getRecordRows`가 연락을 평가·일정과 같은 방식으로 다룬다. 저장이 남긴 줄(`수동 연락 완료 · 채널 · 내용 · 응답: …`)을 연락과 짝짓고(`take`), 그 줄이 연락의 글(`채널 · 실행 완료 · 내용 · 응답 …`)로 저장한 때에 보인다. 같은 내용을 적은 이전 저장의 줄은 빼고, 다른 내용을 적은 이전 저장(예정으로 적었다가 완료로 바꾼 경우의 `수동 연락 예정 · …`)은 적힌 대로 남긴다. 줄이 없는 연락은 연락일에 한 줄이다. 따로 붙이던 연락 줄 목록은 지웠다.
- 6-5 `lineText`가 저장이 쓴 줄의 날짜만 화면에서 점 표기로 바꾼다. 줄 전체가 저장이 쓴 글인 `입사 예정 …`과 `면접 N회차 일정 …`은 모두, `과제 … · 기한 YYYY-MM-DD`는 끝의 기한만 바꾼다. 사용자가 적은 과제 이름·메모·사유 속 날짜는 그대로다. 저장된 글과 짝짓기는 ISO 표기 그대로 하고, 오퍼 줄의 `응답 기한`과 방식·면접관을 덧붙여 보이는 이전 면접 줄도 같은 표기로 맞췄다.
- 6-6 줄이 없는 이전 입사 계획·오퍼·면접 일정은 그것을 바꾼 저장의 때보다 늦지 않게 놓는다(`replaced`). 그래서 바뀐 이전 입사 계획이 새 계획 줄 바로 아래에 온다. 그 밖에 저장한 때를 모르는 앞날의 줄(시드의 앞날 면접, 줄 없는 앞날 연락, 끝난 후속 업무)은 정렬할 때 오늘의 시작으로 쳐서 오늘 저장한 줄 아래에 둔다. `getRecordRows`는 오늘을 인자로 받고 상세가 화면의 오늘을 넘긴다.
- 테스트 11개를 더했다. `applicantSelectors.test.ts` 3개(6-4, 6-5, 6-6), `operations.test.ts` 2개(6-1, 6-2), `stages.test.ts` 1개(6-3), 새 파일 `StageConfirmationDialog.test.tsx` 2개(6-2, 6-3), `RecruitmentManagement.test.tsx` 1개(6-1), `ApplicantOperations.test.tsx` 1개(6-1), `App.workflow.test.tsx` 1개(6-1, 6-4).
- 있던 테스트의 기대값을 고쳤다. `App.test.tsx`의 창 이름과 안내(`단계 정정 확인`, `정정 내역은 기록에 남습니다.`), `handlers.test.ts`의 기록(`(단계 정정)`), `App.workflow.test.tsx`의 창 이름, `operationsApi.test.ts`의 이메일 충돌 안내(ID 없는 글), `applicantSelectors.test.ts`의 기록 줄 테스트 셋에서 화면 글의 날짜 22곳(점 표기)이다. 저장 값과 `at`은 건드리지 않았다.
- 문서: `docs/PRD.md` FR-07에 다섯 줄(내부 ID, 연락 한 줄, 기록의 날짜 표기, 줄을 놓는 자리, 조사), FR-08에 한 줄(물음의 조사, 종료 단계 안내), FR-09에 한 줄(`단계 정정`).

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 코드를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 26파일 580개 통과(47.62초, 직전 `uptime`의 1분 load average 3.50). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과. `git diff --check` 종료 코드 0.
- 고치기 전에 실패하는 것을 봤다. 구현 전에 같은 아홉 파일을 돌리면 13개가 실패했다(새 테스트 11개와 문구 기대값을 바꾼 기존 2개, 331개 통과). 6-1 기록이 `포지션 변경 position-frontend → position-backend · 직무 재배정`, 선택지가 `… · evaluation-1-screen`과 `… · applicant-001 · email:applicant1@example.com`. 6-2 `연락처을 입력해 주세요.` 등 9개. 6-3 `단계 정정 확인` 창이 없고 기록이 `면접 → 서류검토 (단계 수정)`. 6-4 연락 하나에 줄이 둘(상세의 기록이 4줄이어야 하는데 5줄). 6-5 `입사 예정 2026-11-09 · 실제 미입사`. 6-6 이전 계획이 입사 예정일 자리인 맨 위. 이메일 충돌 안내는 기대값을 먼저 바꿔 실패를 본 뒤(`동일 이메일 지원 건 applicant-001가 있습니다. …`) 고쳤다.
- 브라우저 확인(헤드리스 Chrome을 CDP로 조작, 새 프로필, 2026-12-28 시드, 실패율 0인 개발 서버의 이 작업 트리. 요소가 없거나 둘 이상이면 멈추는 스크립트): 단언 46개가 모두 통과했다.
  - 6-1(7개): 김민지의 포지션을 바꾸면 기록과 저장된 글이 `포지션 변경 프론트엔드 개발자 → 백엔드 개발자 · 직무 재배정`이다. 이하은의 평가 선택지는 `서류검토 · 1회차 · 작성 완료 · 2026.12.21`, `면접 · 1회차 · 작성 필요 · 2026.12.28`이다. 접수의 연결 선택지 30개가 모두 `이름 · 이메일 · 포지션명`이고 ID가 없다. 연결 없이 같은 이메일로 접수하면 ID 없는 글로 막히고, 연결하면 기록이 `지원 · 사내 추천 · 이전 지원 프로덕트 디자이너`다. 정보 편집에서 다른 지원의 이메일을 넣으면 ID 없는 글로 막히고 저장되지 않는다. 영구 삭제 확인에는 `applicant-013`이 그대로 있다.
  - 6-2(2개): 면접 → 처우협의의 물음이 `이하은님을 면접에서 처우협의로 변경할까요?`다. 사유를 공백으로 보내면 `상태 변경 사유를 입력해 주세요.`다.
  - 6-3(5개): 처우협의로 옮기는 창에는 안내가 없고, 불합격과 최종합격으로 옮기는 창에만 `최종합격·불합격은 단계 정정으로만 되돌릴 수 있습니다.`가 있다. 정정 창은 `단계 정정 확인`, `이하은님을 면접에서 서류검토로 정정할까요?`, `정정 내역은 기록에 남습니다.`이고 `수정`이라는 글자가 없다. 저장하면 기록이 `면접 → 서류검토 (단계 정정)`이다. 저장소에 넣어 둔 예전 줄 `처우협의 → 면접 (단계 수정)`은 그대로 보인다.
  - 6-4(9개): 강채원에게 연락을 저장하면 기록이 8줄에서 9줄이 되고, 새 줄은 오늘 날짜와 저장한 사람이 붙은 `전화 · 실행 완료 · 데이터 분석가 포지션 재오픈 안내 · 응답 1월 중순 이후 다시 통화하기로 함` 하나다. `수동 연락`으로 시작하는 줄은 없고 저장된 글은 전과 같으며 아래 줄의 순서도 그대로다. 같은 내용으로 다시 저장해도(저장 줄은 둘) 한 줄이다. 예정으로 적은 연락은 한 줄이고, 완료로 바꾸면 완료 줄과 예전에 적힌 `수동 연락 예정 · …` 줄이 남는다. 저장 줄 없이 넣은 연락은 연락일에 한 줄이다.
  - 6-5(3개): 면접 일정을 두 번 저장하면 저장된 글은 `2026-12-31`, `2027-01-01` 그대로이고 기록에는 `면접 1회차 일정 확정 · 2027.01.01 14:00–15:00`과 `… · 2026.12.31 14:00–15:00 · 대면 면접 · 박민지`로 보인다. 사유에 적은 `2027-01-15 이후 재논의`는 적은 대로다.
  - 6-6(6개): 정소윤의 입사 예정일(시드, 저장 줄 없음)을 바꾸면 맨 위가 새 계획 `입사 예정 2027.02.26 · 실제 미입사`, 바로 아래가 같은 날짜의 `이전 입사 계획 2027.02.01 · 실제 미입사`이고 그 아래 줄은 전과 같은 순서다. 뒤에 메모를 저장하면 메모가 그 둘 위로 간다. 전지호를 철회하면 2027-01-02의 `이전 면접 일정`이 오늘 저장한 줄 아래에 온다.
  - 전체(1개): 저장소의 지원자 31명 모두의 기록 194줄에서 앞 칸은 `MM.DD`이고 글에 내부 ID와 `YYYY-MM-DD`가 없다(위에서 직접 적은 사유 하나만 뺀다).
  - 가로 넘침(12개): 1280·375·320px에서 기록을 펼친 상세 셋과 단계 정정 창의 `scrollWidth`가 너비를 넘지 않는다. 콘솔 오류는 없었다(1개).
- 확인 스크립트를 고친 일: (1) 정규식을 템플릿 문자열 밖에서 `${ID}`로 써서 문법 오류가 났다. (2) 정소윤에게 입사 줄이 없다는 전제를 `입사`라는 글자로 확인해 시드 메모 `입사일 확정`에 걸렸다. `입사 예정`·`이전 입사 계획`으로 시작하는 줄이 없는지로 바꿨다. (3) 확인 창의 물음을 `form > p` 하나로 찾았는데 안내도 같은 자리의 `p`여서 멈췄다. 물음은 class 없는 `p`, 안내는 `muted`로 나눴다. (4) 지원 상태 줄의 기대값이 틀렸다. 이 줄은 사유를 두 번 적는다(아래 "고치지 않고 남긴 것"). (5) ⋯ 메뉴 항목 클릭이 한 번 듣지 않아 폼이 열리지 않았다. 같은 순서를 따로 돌리면 열렸다. 메뉴가 내려오는 동안 누른 자리가 어긋난 것으로 보고(추정), 누를 요소가 멈추고 그 자리에 실제로 있을 때 누르게 했다. 앱 코드는 하나도 바꾸지 않았다.
- 이슈가 정하지 않아 고른 것: (1) 이름이 적힌 세 곳 말고도 같은 흐름의 글 셋에서 ID를 뺐다(재지원 기록, 접수 거절, 정보 편집의 이메일 충돌). (2) 없는 포지션은 `미지정`으로 적는다. (3) 정정 창 안의 `수정할까요?`와 `수정 내역은 기록에 남습니다.`도 `정정`으로 바꿨다. 정정 창은 제 안내를 그대로 보이고, 종료 단계 안내는 일반 이동 창에만 있다. (4) 연락 줄은 연락의 글로 적고, 다른 내용을 적은 이전 저장의 줄은 남긴다. 저장한 날과 다른 연락일은 기록에 보이지 않는다(연락 폼에는 있다). (5) 날짜는 기록 글 속의 것만 맞췄고 줄 앞의 `MM.DD` 칸은 그대로다. (6) 줄 없는 이전 기록은 그것을 바꾼 저장의 때를 제 때로 삼는다. 입사 계획뿐 아니라 오퍼와 면접 일정에도 같은 규칙을 썼다. (7) 저장한 때를 모르는 앞날의 줄은 앞 칸에 제 날짜를 보인 채 오늘 저장한 줄 아래, 어제까지의 줄 위에 놓인다.
- 고치지 않고 남긴 것: (1) 상세의 "이 지원자의 다른 지원" 안에 접혀 있는 `지원 ID` 칸은 ID를 보이려고 둔 자리여서 그대로다. (2) 화면에 보이지 않는 접근성 이름(`지원자 상세 보기: 이름 · ID`, `연결 지원 보기: 이름 · ID`)은 같은 이름의 지원자를 가르는 데 쓰여 그대로다. (3) 이미 저장된 줄에 든 ID(`포지션 변경 position-a → position-b`, `이전 지원 applicant-…`)는 화면에서도 바꾸지 않는다. (4) 영구 삭제 확인의 `{지원 건 ID}와`는 ID 끝소리에 조사를 맞추지 않는다. (5) 지원 상태 줄이 사유를 두 번 적는다(`지원 상태 보류 · 사유 · 사유`). 저장된 글에 사유가 이미 있는데 줄을 그릴 때 사유를 한 번 더 붙여서다. `dev`도 같고 이슈에 없는 문구라 그대로 두었다.
- 확인하지 않은 것(`미검증`): Safari·Firefox, 실제 기기와 터치, 스크린 리더, 자정을 넘기는 순간과 다른 시간대에서의 줄 순서(테스트는 정오 시각으로 고정했다).

### 연결 커밋

- 예정 메시지:

  ```text
  fix(record-wording): 기록에 내부 ID와 겹친 줄이 없고 문구·날짜·순서가 맞게 함

  - 포지션 변경 기록, 평가 선택지, 접수의 연결 선택지와 같은 흐름의 안내에서 내부 ID를 빼고 포지션명·회차·기한으로 적음. 영구 삭제 확인의 지원 건 ID는 그대로 둠
  - 단계 확인 창과 필수 입력 안내의 조사를 받침에 맞춤
  - 창·안내·기록의 단계 수정을 메뉴와 같은 단계 정정으로 통일하고, 최종합격·불합격 안내는 그 단계로 옮길 때만 보임. 저장된 기록의 글은 바꾸지 않음
  - 연락 한 건이 기록 한 줄로 보임. 저장 기록이 없는 연락도 한 줄임
  - 기록 글 속 날짜를 화면에서 YYYY.MM.DD로 보임. 저장된 글과 줄 짝짓기는 그대로임
  - 기록 줄을 저장한 때에 놓음. 바뀐 이전 계획은 그것을 바꾼 저장 아래에, 저장한 때를 모르는 앞날의 기록은 오늘 저장한 줄 아래에 둠
  ```

- 해시: 최종 동기화 대기

## [current-screens] 문서의 지운 화면·함수 설명을 지금 화면에 맞춤

### 기록 출처

- hook 생성 기록이 아니다. 이 세션에는 `PROMPT_LOG_SESSION_ID` hook이 없어 수동으로 기록한다. 가짜 ID나 다른 세션 로그를 쓰지 않고, 에픽 #36의 "사용자 프롬프트" 20번과 21번 원문과 거기 적힌 맥락 설명만 그대로 옮긴다. 번호는 에픽의 번호다.
- `[work-dates]`와 같은 프롬프트다. 이슈 #51의 커밋 일곱 개가 이 두 문장에 걸친다.

### 프롬프트 20 — 네 탭의 구현 전후 화면을 본 뒤

조율 세션이 네 탭의 구현 전후 화면을 보여 주고 "화면이 괜찮으면 PR #50을 머지할까요?"라고 묻자 사용자가 답한 문장이다.

```text
ㅇㅇ
```

### 프롬프트 21 — PR #50 배포 뒤 재연락 문제를 들은 뒤

PR #50 배포 뒤, 조율 세션이 재연락한 지원자가 오늘 할 일에 남는 문제를 설명하고 "이 재연락 문제를 다음 작업으로 고칠까요?"라고 묻자 사용자가 답한 문장이다.

```text
문제 없을 때까지 알아서 계속해
```

### 작업 지시

- 작업 지시: https://github.com/callu9/recruitment-pipeline-board-fe/issues/51 (에픽 #36). 이 절은 그중 "7. `docs(current-screens)` 문서" 네 항목이다. 코드는 바꾸지 않는다.
- `README.md` 요구 대응표의 없는 이름(`StageActionButtons` 두 곳, 테스트 이름 다섯 개)을 지금 코드로 바꾸고, 표의 모든 파일·함수·테스트 이름이 실제로 있는지 스크립트로 확인한다.
- `DECISIONS.md` 28줄의 단계 이동 위치를 지금 화면(상세 패널의 단계 선택과 이동)으로 고친다. 사이의 경위는 지우지 않는다.
- `docs/PRD.md`(52, 145, 146, 159, 160, 450줄과 FR-11)와 `docs/TECH_SPEC.md`(8, 24, 26, 30, 31줄, 7장의 조회 상태 우선순위, 10장)의 지운 화면·함수 설명을 지금 동작에 맞춘다. 이 이슈에서 정한 규칙 넷은 `docs/decision-log.md`에 짧은 항목 하나로 적는다.

### AI 출력 요지

- `README.md` 요구 대응표: `StageActionButtons`를 적던 두 칸(Must 2, 웹 접근성)을 상세 패널의 단계 선택과 `이동` 버튼(`components/ApplicantDetail.tsx`), 보드 카드의 이동 폼(`components/ApplicantBoard.tsx`의 `Card`)으로 바꿨다. 없는 테스트 이름 다섯 개는 같은 것을 확인하는 지금 테스트로 바꿨다. 보드 첫 화면은 "opens on the board with the acting user's cards, folded ended columns, and switches to the list", 실패 복구는 "returns the same card to its column with a failure alert when the move fails, and focus on close", 빈 상태는 "an empty list and each empty column say 없음", 키보드로 상세 열기는 "opening the detail from a focused row with the keyboard keeps focus in the panel and returns it on Escape", 이동 뒤 포커스는 "moves a card optimistically from its detail, keeps it after success, and returns focus to it"다. 마지막 테스트도 버튼에 포커스를 준 뒤 `fireEvent.click`으로 눌러서, 키보드 입력 자체는 확인하지 않는다는 표의 설명은 그대로 맞다.
- `DECISIONS.md` 4번: 결정 문장을 "상세 패널에서 이동할 단계를 고르고 `이동`을 누른다, 보드 카드의 화살표 버튼도 같은 선택과 `이동`을 카드 안에 연다"로 고쳤다. 경위에는 처음 자리(표의 행마다 있던 다음 단계 버튼과 행 메뉴의 `불합격 처리`)와 옮긴 때(`pipeline-redesign`)를 한 문장으로 더했고, 토스트 경위(D-010, D-017)는 그대로 두었다. 같은 문장의 `App.tsx` 줄 번호는 지금 위치(141-154)로 맞췄다.
- `docs/PRD.md`: 3장 목표의 필터 문장(52줄), FR-02의 필터 표시 문장(145줄)과 정렬 문장(146줄), FR-03의 필터 목록, 18장 체크리스트의 필터 줄, FR-11의 상태 목록과 빈 상태 기준을 지금 화면으로 고쳤다. 지금 지원자 탭의 조건은 이름 검색, 포지션, `필터` 상자의 `내 담당만`·`급한 것만`·`종료 포함`이고, 정렬은 고르지 않고 항상 급한 순(`sortByUrgency`)이며, 보여 줄 지원자가 없으면 목록 자리와 보드의 빈 컬럼에 `없음`만 나온다.
- `docs/TECH_SPEC.md`: 8줄의 함수 이름(`filterPipelineApplicants`)과 10장 설명, 24줄의 Collapsible(소스를 지웠다), 26줄의 순서(`filterPipelineApplicants` → `getListApplicants` → `paginateApplicants`, 상태는 `useWorkspaceNavigation`이 주소에서 읽고 씀), 30줄(`FilterBox`와 `필터 초기화`), 31줄(`sortByUrgency`의 순서), 32줄(행에는 단계 이동 control이 없음), 7장 조회 상태 우선순위의 3~5번(빈 상태를 나누지 않음)을 고쳤다. 10장은 없는 컴포넌트 여덟 개의 명세 80여 줄을 지금 컴포넌트 이름과 역할 목록, 처음 설계에서 그대로 지키는 규칙 네 줄로 바꿨다.
- `docs/decision-log.md`에 D-023 한 항목을 더했다. 보류는 진행 중, 지금 단계의 일을 새 날짜로 저장하면 옛 업무 기한을 지움, 재개할 때 아직 오지 않은 예정·확정 면접만 되살림, 상세를 닫을 때 `replace`(그 대가로 같은 목록 주소가 기록에 둘 남음)다.

### 리뷰 / 검증

- 사용자 수동 검증: 대기. 조율 세션이 구현 화면의 전후 스크린샷을 사용자에게 보여 주고, 사용자가 확인한 뒤에만 머지한다.
- 실행(Node v24.18.0, 문서를 마지막으로 고친 뒤의 작업 트리): `npm run lint` 종료 코드 0. `npm run test` 종료 코드 0, 26파일 580개 통과(48.53초, 직전 `uptime`의 1분 load average 2.56). `npm run build` 종료 코드 0(청크 500kB 초과 경고만). `node --test .agents/skills/prompt-record/prompt-record.test.mjs` 5개 통과. `git diff --check` 종료 코드 0.
- README 표의 이름 확인(저장소 밖의 Node 스크립트, 의존성 없음): 표의 "구현 위치"와 "검증" 칸에서 백틱과 큰따옴표로 적힌 이름을 모두 읽어, 파일은 `src/` 아래(문서와 `.env`는 저장소 루트)에 하나 있는지, 테스트 이름은 바로 앞에 적힌 테스트 파일의 `test()`·`it()` 이름과 글자까지 같은지, 식별자는 "`파일`의 `이름`" 꼴이면 그 파일 안에(아니면 테스트가 아닌 소스 어딘가에) 있는지, `아래 "…"`와 "`문서`의 "…"" 꼴은 그 문서의 제목인지 본다. 줄이 네 칸이 아니거나 모르는 꼴의 이름을 만나면 멈춘다.
  - 고치기 전의 README(`git show HEAD:README.md`): 68개 가운데 7개가 없어 종료 코드 1이다. `StageActionButtons` 두 곳과 테스트 이름 다섯 개로, 이슈가 든 것과 같다.
  - 고친 뒤: 68개 모두 있고 종료 코드 0이다(파일 24, 테스트 파일 16, 테스트 이름 19, 식별자 6, 제목 2, glob 1).
- 문서에 적은 사실은 코드에서 하나씩 확인했다. 필터 상자와 초기화(`FilterBox.tsx`, `ApplicantsView.tsx`의 `FILTER_BOX`와 초기화 handler), 포지션 줄과 좁은 화면의 select(`ApplicantsView.tsx`), 정렬(`sortByUrgency`와 `getApplicantStatus`의 rank), 목록 순서(`App.tsx`의 `filterPipelineApplicants` → `getListApplicants` → `paginateApplicants`), 빈 상태(`App.test.tsx` "an empty list and each empty column say 없음"), 재개 조건(`operations.ts`의 `lifecycle`), 버튼을 옮긴 커밋(`git log -S StageActionButtons`: `9a7df85`), Collapsible을 지운 커밋(`7bbebe0`)이다.
- 확인 스크립트를 고친 일: 처음에는 `아래 "1,000건 모드"`와 "`DECISIONS.md`의 "기각한 것""을 테스트 이름으로, `button`을 식별자로 읽었다. 제목과 HTML 요소로 따로 다루게 고친 뒤 고치기 전 README에 다시 돌려 위 7개만 남는 것을 봤다.
- 이슈가 정하지 않아 고른 것: (1) FR-03의 필터 목록은 159·160줄(`일정 없음`, `기한 초과`)만이 아니라 목록 전체를 지금 조건 다섯 개로 바꿨다. `직무`·`담당자`·`단계`도 지금 없는 필터다. (2) TECH_SPEC 32줄의 `StageActionButtons` 문장도 고쳤다. 이슈가 README에서 없는 이름으로 든 것과 같은 이름이다. (3) DECISIONS 4번의 경위에 예전 자리를 한 문장 더했다. (4) TECH_SPEC 10장은 표가 아니라 목록으로 적었다. (5) 확인 스크립트는 저장소에 넣지 않았다.
- 고치지 않고 남긴 것(이슈 목록 밖의 옛 설명): `README.md` 50줄의 "기본은 `표`"와 50·62·66·92줄의 "컬럼당 50장"(지금은 보드가 기본이고 컬럼마다 6장씩 그린다), 76줄의 "다음 단계 버튼이나 행 메뉴의 `불합격 처리`". `DECISIONS.md` 5번과 `docs/PRD.md`·`docs/TECH_SPEC.md` 머리말의 "지원자 탭은 표가 기본". PRD의 FR-02 본문(단계 탭, 행 메뉴의 불합격), FR-03의 일부 수용 기준, FR-08의 액션 이름 표(`면접 집행` 등), TECH_SPEC 9장과 11장. 두 문서의 머리말은 본문에 넓어지기 전의 서술이 남아 있다고 이미 적고 있다.
- 확인하지 않은 것(`미검증`): 고친 문서가 GitHub에서 그려진 모습.

### 연결 커밋

- 예정 메시지:

  ```text
  docs(current-screens): 문서의 지운 화면·함수 설명을 지금 화면에 맞춤

  - README 요구 대응표의 없는 이름(StageActionButtons 두 곳, 테스트 이름 다섯 개)을 지금 코드의 이름으로 바꿈
  - DECISIONS 4번의 단계 이동 위치를 상세 패널의 단계 선택과 이동, 보드 카드의 이동 폼으로 고치고 경위에 예전 자리를 남김
  - PRD와 TECH_SPEC의 없어진 필터·정렬·빈 상태·컴포넌트 설명을 지금 동작으로 고침. TECH_SPEC 10장은 지금 컴포넌트 이름과 역할로 줄임
  - 이 이슈에서 정한 규칙 넷(보류는 진행 중, 옛 업무 기한 지움, 재개할 때 면접, 닫을 때 replace)을 decision-log D-023에 적음
  ```

- 해시: 최종 동기화 대기
