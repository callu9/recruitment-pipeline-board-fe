# 채용 파이프라인 보드 개발 명세

## 과제 원문과의 차이

- 과제(`docs/ASSIGNMENT.md`)는 단계별 컬럼 보드 하나를 요구했다.
- 이 구현은 탭 여섯 개(지원자, 오늘 할 일, 캘린더, 포지션, 리포트, 보관·인재풀)의 채용 운영 화면으로 넓혔다.
- 지원자 탭은 표가 기본이고, `보드` 보기로 바꾸면 과제의 컬럼 보드가 나온다.
- 이 문서의 본문은 넓어지기 전에 쓴 부분을 그대로 두었다. 9장(검색·필터)의 선택 함수는 `filterApplicants`로 적혀 있지만 현재 지원자 탭은 `filterPipelineApplicants`(`model/applicantSelectors.ts`)를 쓴다. 10장(UI 컴포넌트)은 지금 컴포넌트 이름과 역할로 다시 적었다. 0장의 `applicants-workspace-ux` 절과 끝의 `workspace-workflow` 절이 이후 구현을 설명한다.
- 범위를 넓힌 이유와 보기 전환을 둔 경위는 `DECISIONS.md`의 5번에 있다.

## 0. 기술 기준안

- 빌드 도구: Vite
- UI: React + TypeScript strict
- 서버 상태: TanStack Query
- mock API: MSW(Mock Service Worker) + Fetch API
- mock 영속 저장소: `localStorage`
- 스타일: CSS Modules
- 테스트: Vitest + React Testing Library + MSW Node server
- 전역 클라이언트 상태 라이브러리: 사용하지 않음

### Applicants UIUX 기반 (`applicants-workspace-ux`)

- 필요한 UI만 shadcn Radix 기반으로 도입한다. CLI `4.21.3`으로 Button, Pagination, Native Select, Table, Badge, Input, Dropdown Menu, Sonner 소스를 생성했다. 함께 만든 Collapsible은 고급 조건 접기를 없앤 뒤 지웠다. Sonner만 추가 런타임으로 사용하며 미사용 next-themes는 제거했다. Tailwind v4 Vite plugin과 `@/* -> ./src/*` alias를 병합하며 배포 base와 Vitest 설정을 유지한다.
- `@shadcn/lint` `0.2.0`을 기존 `npm run lint`에 연결한다. 새 `src/features/recruitment-board/components/**`와 `src/components/ui/**`의 TS/TSX에 여섯 디자인 규칙을 error로 적용한다. UI 정의 내부의 no-restyle/no-arbitrary-values/require-static-classes만 해제한다. 기존 App CSS Modules는 디자인 lint 적용 대상이 아니다.
- 탭, 보기 방식, 필터, page, pageSize, 선택 지원자는 `useWorkspaceNavigation`이 주소에서 읽고 쓴다. 정렬 값은 없다. `paginateApplicants(applicants, page, pageSize)`는 `filterPipelineApplicants`(조건으로 거르고 급한 순으로 정렬) → `getListApplicants`(종료 포함이나 이름 검색이 없으면 진행 중만) → `paginateApplicants` 순서의 결과를 clamp/slice하며 원본을 변경하지 않는다. 크기는 `20 | 50 | 100`이고 빈 결과는 page=1/totalPages=0/from=0/to=0이다.
- 필터·정렬 변경 이벤트와 Positions 진입에서 page=1을 함께 설정한다. 결과 개수 변화만으로 필터 변경을 추론하지 않는다. 조회 성공 후 cache 변경으로 범위를 벗어나면 layout effect에서 보정값을 state와 URL에 반영한다. 최초 조회 중에는 URL의 페이지를 빈 cache로 보정하지 않는다.
- ApplicantsView는 현재 페이지 행만 렌더한다. 상세 선택 ID는 전체 cache에서 찾고 pending guard와 rollback은 기존 hook을 유지한다. 페이지 이동 때문에 GET/PATCH나 localStorage 갱신을 실행하지 않는다.
- `지원자 N`·진행/평가 요약은 전체 cache를 계산한다. 표 위 왼쪽 `총 N명 · A–B명`, 오른쪽 표시 크기 select를 스크롤 밖에 둔다. 표 뒤 footer는 중앙 정렬·상하 16px·간격 8px이며 이전/다음은 80×44px 이상이다.
- `필터` 버튼이 여는 상자(`FilterBox`)에 `내 담당만`·`급한 것만`·`종료 포함`이 있고, 상자를 닫아도 조건은 filter state에 남는다. 상자 밖을 누르거나 `Esc`로 닫으며 `Esc`는 버튼에 focus를 돌려준다. 조건이 기본값과 다르면 `필터 초기화`가 나오고, 누르면 이름과 세 조건을 되돌린 뒤 검색 입력에 focus한다. 조건 칩은 없다.
- `sortByUrgency`는 배열을 복사해 비교한다. `getApplicantStatus`의 rank가 큰 순이다(기한이 지난 날수 + 1, 오늘이 기한이면 1, 그 밖은 0). 동률은 지원일 역순/ID순이다. 정렬 방식을 고르는 UI는 없다.
- TableRow의 클릭은 interactive ancestor와 비어 있지 않은 selection을 제외한다. 이름 button을 상세 trigger로 저장한다. 행에는 단계 이동 control이 없고, 이동은 상세 패널과 보드 카드에서 한다.
- mutation 결과는 App instance·지원자·작업별 toast ID를 사용한다. success duration=4000, stage error duration=Infinity다. Sonner는 한 번 mount하며 createPortal의 고정 host를 가장 마지막 native dialog 또는 body로 옮긴다. 큰 z-index만으로 top layer를 우회하지 않는다. form/query 오류의 기존 inline alert는 유지한다.
- 명시적 페이지 이동은 제목 focus/scroll, 행 제거는 유실된 focus에만 제목 fallback을 적용한다. dialog가 열려 있으면 배경 focus를 옮기지 않는다. 페이지 상태는 이름 있는 role=status로 범위와 페이지를 함께 알린다.

### 선택 이유

- 서버 렌더링·라우팅이 필요 없는 단일 화면이므로 Next.js보다 Vite 기반 SPA가 과제 핵심에 집중하기 쉽다.
- 지원자 목록은 서버 상태로 보고 TanStack Query 캐시를 단일 진실 공급원으로 사용한다.
- 검색어, 직무 필터, 상세 패널 선택 ID, 알림은 화면 로컬 UI 상태로 충분하다.
- MSW로 실제 `fetch` 호출 경계를 유지하면서 지연·실패·HTTP 오류를 표현한다.
- 드래그앤드롭 대신 네이티브 선택 컨트롤과 버튼을 사용해 접근성·테스트·오류 재현 비용을 줄인다.

### 결정 기록에서 옮긴 구현 세부

- Vite 기반 SPA를 사용한다. 이번 제품에는 서버 렌더링·인증·복잡한 라우팅이 없으므로, Next.js의 서버 기능보다 낙관적 업데이트와 실패 복구 검증에 시간을 쓴다.
- 기능별 스타일은 CSS Modules로 두고 전역 CSS는 reset과 공통 토큰에만 사용한다. 별도 CSS-in-JS 의존성이나 런타임 설정은 추가하지 않는다.

## 1. 전체 구조

```mermaid
flowchart LR
  UI[Recruitment Board UI]
  Q[TanStack Query Cache]
  API[applicantsApi / fetch]
  MSW[MSW Handlers]
  DB[mockDb / localStorage]

  UI -->|query| Q
  UI -->|move mutation| Q
  Q --> API
  API --> MSW
  MSW --> DB
  DB --> MSW
  MSW --> API
  API --> Q
  Q --> UI
```

### 데이터 흐름

1. 앱 시작 시 MSW worker를 등록한다.
2. `useApplicantsQuery`가 `GET /api/applicants`를 호출한다.
3. MSW handler가 200~800ms 지연과 실패 여부를 결정한다.
4. 성공 시 `mockDb`에서 데이터를 읽어 반환한다.
5. 이동 submit은 확인 dialog를 열고, 확인 전에는 mutation을 호출하지 않는다.
6. 확인 시 Query cache를 먼저 수정하고 `PATCH /api/applicants/:id/stage`를 호출한다.
7. 성공하면 응답 엔티티를 캐시에 병합하고, 실패하면 해당 지원자의 이전 엔티티만 복원한다.

## 2. 권장 폴더 구조

```text
.
├─ AGENTS.md
├─ README.md
├─ PROMPTS.md
├─ DECISIONS.md
├─ docs/
│  ├─ ASSIGNMENT.md
│  ├─ PRD.md
│  ├─ TECH_SPEC.md
│  └─ IMPLEMENTATION_AND_COMMIT_PLAN.md
├─ public/
│  └─ mockServiceWorker.js
├─ src/
│  ├─ app/
│  │  ├─ App.tsx
│  │  └─ AppProviders.tsx
│  ├─ features/
│  │  └─ recruitment-board/
│  │     ├─ api/
│  │     │  └─ applicantsApi.ts
│  │     ├─ components/
│  │     │  ├─ RecruitmentBoard.tsx
│  │     │  ├─ BoardToolbar.tsx
│  │     │  ├─ StageColumn.tsx
│  │     │  ├─ ApplicantCard.tsx
│  │     │  ├─ StageMoveForm.tsx
│  │     │  ├─ ApplicantDetailDialog.tsx
│  │     │  └─ BoardStatus.tsx
│  │     ├─ hooks/
│  │     │  ├─ useApplicantsQuery.ts
│  │     │  └─ useMoveApplicantStage.ts
│  │     ├─ model/
│  │     │  ├─ applicant.types.ts
│  │     │  ├─ stages.ts
│  │     │  ├─ applicantSelectors.ts
│  │     │  └─ applicantCache.ts
│  │     └─ styles/
│  │        └─ recruitmentBoard.module.css
│  ├─ mocks/
│  │  ├─ browser.ts
│  │  ├─ handlers.ts
│  │  ├─ mockDb.ts
│  │  ├─ mockConfig.ts
│  │  └─ seedApplicants.ts
│  ├─ test/
│  │  ├─ setup.ts
│  │  └─ server.ts
│  ├─ main.tsx
│  └─ index.css
└─ vite.config.ts
```

원칙:

- 같은 기능에서 함께 변경되는 파일을 기능 폴더에 둔다.
- 핵심 상태 변환은 React 컴포넌트 밖의 순수 함수로 둔다.
- 한 파일이 API 호출, 캐시 조작, UI 렌더링을 동시에 책임지지 않는다.
- 테스트는 대상 파일 옆 또는 기능 폴더 내부에 배치해도 되지만 프로젝트 전체에서 한 방식을 유지한다.

## 3. 도메인 모델

```ts
export type ApplicantStage =
  | 'DOCUMENT_REVIEW'
  | 'INTERVIEW'
  | 'OFFER'
  | 'HIRED'
  | 'REJECTED';

export type ApplicantRole =
  | 'Frontend Developer'
  | 'Backend Developer'
  | 'Product Designer'
  | 'Product Manager'
  | 'Data Analyst'
  | 'QA Engineer';

export interface Applicant {
  id: string;
  name: string;
  role: ApplicantRole;
  appliedAt: string;       // ISO 8601
  stage: ApplicantStage;
  email: string;
  phone: string;
  experienceYears: number;
  skills: string[];
  note: string;
}

export interface MoveApplicantStageRequest {
  stage: ApplicantStage;
}

export interface ApiErrorBody {
  code: 'MOCK_FAILURE' | 'NOT_FOUND' | 'INVALID_STAGE' | 'INVALID_TRANSITION' | 'INVALID_BODY';
  message: string;
}
```

### 단계 메타데이터

```ts
export const STAGES = [
  { code: 'DOCUMENT_REVIEW', label: '서류검토' },
  { code: 'INTERVIEW', label: '면접' },
  { code: 'OFFER', label: '처우협의' },
  { code: 'HIRED', label: '최종합격' },
  { code: 'REJECTED', label: '불합격' },
] as const;
```

단계 라벨·순서·필터는 문자열을 여러 파일에 중복 작성하지 않고 `STAGES`를 기준으로 생성한다.

### 단계 전이 정책

```ts
export const ALLOWED_NEXT_STAGES: Readonly<Record<ApplicantStage, readonly ApplicantStage[]>> = {
  DOCUMENT_REVIEW: ['INTERVIEW', 'REJECTED'],
  INTERVIEW: ['OFFER', 'REJECTED'],
  OFFER: ['HIRED', 'REJECTED'],
  HIRED: [],
  REJECTED: [],
};

export function getAllowedNextStages(currentStage: ApplicantStage): readonly ApplicantStage[];
export function canTransitionTo(currentStage: ApplicantStage, targetStage: ApplicantStage): boolean;
```

UI는 `getAllowedNextStages`로 선택지를 만들고 빈 배열이면 종료 상태 문구를 표시한다. MSW handler도 동일한 `canTransitionTo`를 사용해 API 직접 호출을 검증하므로 전이표를 중복 작성하지 않는다.

## 4. API 계약

### 4.1 지원자 목록 조회

```http
GET /api/applicants
```

성공:

```json
[
  {
    "id": "applicant-001",
    "name": "김민지",
    "role": "Frontend Developer",
    "appliedAt": "2026-08-12T09:00:00.000Z",
    "stage": "INTERVIEW",
    "email": "minji.kim@example.com",
    "phone": "010-1234-5678",
    "experienceYears": 4,
    "skills": ["React", "TypeScript"],
    "note": "B2B SaaS 경험 보유"
  }
]
```

오류:

```http
503 Service Unavailable
```

```json
{
  "code": "MOCK_FAILURE",
  "message": "지원자 목록을 불러오지 못했습니다."
}
```

### 4.2 지원자 단계 변경

```http
PATCH /api/applicants/:applicantId/stage
Content-Type: application/json
```

요청:

```json
{
  "stage": "OFFER"
}
```

성공:

```http
200 OK
```

응답은 변경된 `Applicant` 한 건이다.

검증 오류:

- 존재하지 않는 ID: `404 NOT_FOUND`
- 유효하지 않은 단계: `400 INVALID_STAGE`
- 유효하지만 현재 단계에서 허용되지 않은 전이: `409 INVALID_TRANSITION`
- 잘못된 JSON body: `400 INVALID_BODY`
- 랜덤 실패: `503 MOCK_FAILURE`

중요:

- 랜덤 실패 여부는 저장 전에 판정한다.
- handler는 ID와 stage를 검증한 뒤 동일 전이 정책으로 현재 stage를 확인한다. 허용되지 않은 전이는 저장하지 않는다.
- 성공 시 `stage`만 갱신한다.
- handler는 지연과 실패 판정을 마친 뒤 `updateApplicantStage`를 호출한다. 이 함수는 최신 `localStorage` 값을 읽고 대상 한 건만 바꾼 뒤, 중간 `await` 없이 즉시 저장한다.
- PATCH body는 stage 문자열 하나만 받으므로 입력 형태와 stage 값은 검증하되, 별도 요청 크기 제한은 두지 않는다. 실제 서버나 큰 payload가 추가되면 인프라 수준 제한과 함께 다시 검토한다.

## 5. mock API와 저장소 명세

### 5.1 저장 키

```ts
const STORAGE_KEY = 'recruitment-pipeline-board:applicants:v3';
```

### 5.2 저장소 함수

```ts
export function loadApplicants(): Applicant[];
export function saveApplicants(applicants: Applicant[]): void;
export function resetApplicants(size?: number): Applicant[];
export function updateApplicantStage(
  applicantId: string,
  stage: ApplicantStage,
): Applicant;
```

### 5.3 초기화 규칙

- 저장 키가 없으면 시드 데이터를 생성하고 저장한다.
- 시드 데이터는 같은 크기에서 같은 ID·이름·단계가 나오도록 index 기반으로 결정적으로 생성한다. 작은 고정 한글·영문 이름 목록을 순환해 기본 seed에서 영문 대소문자 무시 검색을 수동 확인할 수 있게 한다. 실패 시뮬레이션의 난수와 시드 데이터 생성을 분리한다.
- 유효한 기존 저장 데이터는 그대로 반환한다. 혼합 seed는 저장 키가 없거나 저장 데이터가 손상된 경우에만 생성·저장하며, 저장 키 변경·migration·자동 reset은 추가하지 않는다.
- 파싱 실패 또는 스키마가 깨진 경우 시드로 복구하되 콘솔에 원인을 남긴다.
- 기본 시드 크기는 240건이다.
- 개발용 데이터 초기화 액션을 제공한다면 사용자 실수 방지를 위해 확인 절차를 둔다.

### 5.4 지연·실패 규칙

```ts
const MIN_DELAY_MS = 200;
const MAX_DELAY_MS = 800;
const DEFAULT_FAILURE_RATE = 0.15;
```

- 각 handler는 응답 전에 200~800ms 지연한다.
- 기본 실패율은 `VITE_MOCK_FAILURE_RATE ?? 0.15`이며 0~1 범위로 제한한다.
- 제출 기본값은 약 15%를 유지한다. 개발 중에는 `0` 또는 `1`로 설정해 성공·실패 UI를 결정적으로 재현할 수 있다.
- 테스트에서는 handler override로 성공·실패를 결정적으로 만든다.
- 사용자가 실패를 확인해야 하므로 단계 mutation의 자동 재시도는 끈다.

## 6. 서버 상태와 UI 상태 소유권

| 상태 | 소유 위치 | 이유 |
|---|---|---|
| 지원자 원본 목록 | TanStack Query cache | mock API에서 읽고 쓰는 서버 상태 |
| 이동 중인 지원자 ID | `useMoveApplicantStage` 내부 pending set/ref | 동일 카드 중복 요청 방지 |
| 이름 검색어 | `RecruitmentBoard` 로컬 state | 현재 화면에서만 사용 |
| 직무 필터 | `RecruitmentBoard` 로컬 state | 현재 화면에서만 사용 |
| 선택 지원자 ID | `RecruitmentBoard` 로컬 state | 상세 패널 열림 상태 |
| 단계 변경 확인 대기 | 보드 수준 로컬 state의 applicantId·targetStage | 확인 전 요청을 막고 dialog 표시 정보만 식별 |
| 성공·진행 알림 | 보드 수준 로컬 state | 최근 상태 메시지 |
| 실패 알림 | 보드 수준 로컬 state | 성공 메시지가 실패를 즉시 덮지 않도록 별도 보관 |

Zustand는 사용하지 않는다. 이 범위에서 전역 저장소를 추가하면 상태 소유권과 검증 비용만 늘어난다.

## 7. 조회 명세

### Query key

```ts
export const applicantsQueryKey = ['applicants'] as const;
```

### Query 함수

```ts
export async function getApplicants(signal?: AbortSignal): Promise<Applicant[]>;
```

### Query 옵션

- `retry: 0`
- `staleTime`: 과제에서는 짧게 두거나 0으로 두되 일관성 있게 결정
- `select`: 정렬·그룹화 같은 무거운 변환을 Query 옵션에 과도하게 넣지 않음
- 다시 시도 버튼은 `refetch()` 호출

### 조회 상태 우선순위

1. `isPending` → 로딩 상태
2. `isLoadingError`(받은 목록이 없음) → 조회 오류 상태. 목록이 있는 재조회 실패(`isError`)는 아래 상태의 화면을 유지하고 본문 위에 `불러오기 실패` 안내만 더한다
3. 그 외 → 고른 탭의 화면. 지원자 탭은 보드(기본) 또는 목록이다. 보여 줄 지원자가 없으면 목록 자리와 보드의 빈 컬럼에 `없음`만 표시하고, 원본이 빈 것과 조건에 맞는 지원자가 없는 것을 나누지 않는다

## 8. 단계 이동과 낙관적 업데이트 명세

### 8.1 순수 캐시 함수

```ts
export function replaceApplicant(
  applicants: Applicant[],
  replacement: Applicant,
): Applicant[];

export function moveApplicantOptimistically(
  applicants: Applicant[],
  applicantId: string,
  targetStage: ApplicantStage,
): Applicant[];
```

요구사항:

- 입력 배열과 기존 엔티티를 직접 변경하지 않는다.
- 대상이 없으면 원본을 반환하거나 명시적 오류를 내되 한 방식을 일관되게 사용한다.

### 8.2 Mutation 입력·컨텍스트

```ts
export interface MoveStageVariables {
  applicantId: string;
  targetStage: ApplicantStage;
}

export interface MoveStageContext {
  previousApplicant: Applicant;
}
```

### 8.3 처리 알고리즘

#### 실행 직전 guard

1. `pendingIdsRef.current`에 applicant ID가 있으면 요청하지 않는다.
2. 없다면 ref에 즉시 ID를 추가한다.
3. 렌더링용 pending set도 갱신한다.
4. mutation을 실행한다.

이 guard는 버튼의 `disabled` 속성만 믿지 않는다. 빠른 더블 클릭처럼 React가 다시 렌더링되기 전에 들어온 두 번째 호출도 차단한다.

#### `onMutate`

1. 지원자 조회 query를 취소한다.
2. 현재 캐시에서 대상 지원자 전체 엔티티를 찾는다.
3. `previousApplicant`를 context에 저장한다.
4. 대상 지원자의 단계만 낙관적으로 변경한다.
5. 전체 목록 스냅샷을 롤백 컨텍스트로 사용하지 않는다.

#### `onError`

1. `previousApplicant`를 캐시에 다시 병합한다.
2. 실패 알림을 `role="alert"`로 표시한다.
3. 저장소는 handler가 실패 판정 뒤 수정하지 않았으므로 별도 보정하지 않는다.

#### `onSuccess`

1. API가 반환한 확정 `Applicant`를 캐시에 병합한다.
2. 성공 알림을 표시한다.

#### `onSettled`

1. pending ref와 렌더링 set에서 ID를 제거한다.
2. 무조건 전체 목록을 즉시 refetch하지 않는다.
3. 서버 응답을 캐시에 병합했으므로 UI·mock 저장소는 일치한다.
4. 전체 재검증을 추가한다면 다른 pending mutation을 덮지 않는지 테스트한 뒤 적용한다.

### 8.4 전체 스냅샷 롤백을 사용하지 않는 이유

지원자 A와 B가 동시에 이동하는 상황에서 각각 전체 목록을 snapshot하면, A 요청 실패 시 오래된 전체 snapshot을 복원하면서 B의 성공 또는 pending 상태까지 지울 수 있다. 따라서 이 과제에서는 실패한 지원자 엔티티 한 건만 복원한다.

### 8.5 동일 카드 경쟁 상태 기준안

- 동일 ID: pending 중 추가 이동 차단
- 다른 ID: 병렬 처리 허용
- 차단 시 컨트롤 비활성화 및 처리 중 상태 표시
- 접근성 속성: `aria-busy="true"`, `disabled`
- 이 방식은 요청 순서 재정렬 문제를 사전에 제거한다.

고급 확장으로 연속 의도를 큐에 넣을 수 있으나 Must 완성 전에는 구현하지 않는다.

## 9. 검색·필터 명세

### 필터 타입

```ts
export interface ApplicantFilters {
  nameQuery: string;
  role: ApplicantRole | 'ALL';
}
```

### 선택 함수

```ts
export function filterApplicants(
  applicants: Applicant[],
  filters: ApplicantFilters,
): Applicant[];

export function groupApplicantsByStage(
  applicants: Applicant[],
): Record<ApplicantStage, Applicant[]>;
```

### 규칙

- `nameQuery.trim().toLowerCase()`를 사용한다.
- 지원자 이름도 동일한 규칙으로 정규화한다.
- 이름과 직무는 AND 조건이다.
- 직무 옵션은 현재 조회된 지원자 목록에서 `Set`으로 중복을 제거해 생성한다.
- 필터 후 단계별 그룹화를 수행한다.
- 기본 240건에서는 필터와 그룹화를 직접 계산한다.
- 체감 지연이 실제로 재현되기 전에는 `useDeferredValue`, 별도 검색 인덱스, 가상화를 추가하지 않는다.

### 확장 제외 기준

- GET 응답은 별도 `total` 없이 `Applicant[]`를 반환한다.
- 실제 다중 사용자 충돌 검출에 쓰이지 않는 `version`과 별도 정렬용 `stageUpdatedAt`은 두지 않는다.
- Undo는 단계 변경에 연결될 수 있는 외부 알림 상태와 불일치할 수 있어 구현하지 않는다.
- 서버 페이지네이션, 실제 다중 사용자 충돌 처리, 1,000건 렌더링 병목이 확인되면 그때 필요한 계약과 최적화를 추가한다.

## 10. UI 컴포넌트 명세

처음 설계한 컬럼 보드 한 장의 컴포넌트(`RecruitmentBoard`, `BoardToolbar`, `StageColumn`, `ApplicantCard`, `StageMoveForm`, `ApplicantDetailDialog`, `StageChangeConfirmationDialog`, `BoardStatus`)는 지금 없다. 화면은 `src/App.tsx`와 `src/features/recruitment-board/components/`의 다음 컴포넌트로 이뤄진다.

- `App`: 조회 상태 분기, 탭과 주소 상태(`useWorkspaceNavigation`), 단계 이동 요청과 확인(`requestMove`), 상세 선택, 결과 토스트.
- `ApplicantsView`: 지원자 탭. 포지션 줄, 이름 검색, 필터 상자, 보기 방식, 지원 접수 버튼, 보드 또는 목록 표와 페이지 탐색.
- `ApplicantBoard`와 그 안의 `Card`: 다섯 단계 컬럼과 카드. 카드는 상세를 여는 버튼과 단계 이동 폼을 따로 둔다. 종료 단계 컬럼은 접혀 있다.
- `ApplicantDetail`: 오른쪽에서 덮는 native `<dialog>` 상세 패널. 지원 정보, 단계에 맞는 할 일 블록, 평가, 기록, 단계 선택과 `이동`, ⋯ 메뉴.
- `ApplicantOperations`와 `OperationForm`: 상세에서 여는 업무 폼(면접 일정, 오퍼, 입사, 연락, 후속 업무, 보관·복원 등)과 그 공통 틀.
- `FeedbackForm`, `EvaluationRecord`, `RequirementList`: 현재 전형의 평가 작성, 제출한 평가 읽기, 포지션 요건별 최신 판정.
- `StageConfirmationDialog`: 최종합격·불합격으로 옮길 때, 경고가 있는 이동, 단계 정정의 확인 창.
- `TodayView`, `CalendarView`, `PositionsView`, `RecruitmentInsights`, `ArchiveView`: 오늘 할 일, 캘린더, 포지션, 리포트, 보관·인재풀 탭.
- `IntakeDialog`, `RecruitmentManagement`, `PositionPanel`: 지원 접수와 일괄 가져오기 창, 포지션 등록·수정 패널.
- `MutationToaster`: 단계 이동과 평가 저장 결과 토스트(Sonner).
- `FilterBox`, `Segments`, `Pager`, `PressRow`, `StatusPill`, `HireFill`: 여러 탭이 같이 쓰는 필터 상자, 구분 버튼, 페이지 탐색, 눌러서 여는 표 행, 상태 띠, 합격 / 목표 표시.

처음 설계에서 그대로 지키는 규칙:

- 카드나 행 전체를 button으로 만들지 않는다. 상세를 여는 버튼과 이동 폼을 나눠 버튼이 겹치지 않게 한다.
- 상세와 확인 창은 `showModal()`로 열고 제목을 `aria-labelledby`로 잇는다. 닫으면 연 요소로 포커스가 돌아간다.
- 취소와 `Esc`는 창만 닫고 cache·localStorage·mutation을 바꾸지 않는다. 실제 저장은 확인 handler가 `useMoveApplicantStage`의 `move()`를 부를 때만 일어난다.
- 성공과 실패 알림은 지원자와 작업마다 따로 두어, 다른 지원자의 성공이 실패 알림을 덮지 않는다.

## 11. 로딩·오류·빈 상태 명세

### 로딩

- 보드 영역에 `aria-busy="true"`와 `지원자 정보를 불러오는 중입니다.` 문구를 표시한다.
- 별도 스켈레톤 컴포넌트는 만들지 않는다.

### 조회 오류

- 페이지 수준 `role="alert"`
- 다시 시도 버튼
- 기술적인 오류 객체를 그대로 노출하지 않음

### 전체 빈 상태

- 원본 데이터가 0건일 때 보드 대신 전체 빈 상태 표시

### 검색 결과 빈 상태

- 원본은 있으나 필터 결과가 0건일 때 표시
- 현재 필터 조건 요약과 초기화 버튼 제공

### 컬럼 빈 상태

- 전체 필터 결과는 있으나 특정 단계만 0건이면 해당 컬럼 안에 짧은 빈 상태 표시

## 12. 테스트 명세

테스트는 가능한 한 해당 기능 커밋에 함께 포함한다. 예를 들어 낙관적 업데이트 테스트는 `feat(optimistic-update)` 커밋에, 검색 selector 테스트는 `feat(search-filter)` 커밋에 포함한다. 별도 `test(...)` 커밋은 이미 구현된 동작의 회귀 시나리오를 추가하거나 테스트에서 새 결함을 분리해 기록할 때 사용한다.

### 12.1 순수 함수 테스트

`applicantCache.test.ts`

- 대상 지원자만 목표 단계로 변경한다.
- 원본 배열과 원본 엔티티를 변경하지 않는다.
- 다른 지원자는 동일 참조 또는 동일 값으로 유지된다.
- `replaceApplicant`가 대상 한 건만 교체한다.

`applicantSelectors.test.ts`

- 이름 부분 검색
- 앞뒤 공백 무시
- 영문 대소문자 무시
- 직무 필터
- 현재 데이터에 존재하는 직무 옵션만 생성
- 이름 + 직무 AND 조건
- 단계별 그룹화

### 12.2 핵심 통합 테스트

1. **낙관적 이동 성공**
   - 이동 버튼 실행 후 확인 dialog가 열리고 PATCH가 아직 호출되지 않았는지 확인한다.
   - 확인 후 PATCH 응답을 제어된 promise로 지연하고, API resolve 전 목표 컬럼에서 카드를 찾는다.
   - resolve 후 목표 컬럼 유지와 성공 알림을 확인한다.

2. **실패 롤백**
   - PATCH를 503으로 강제한다.
   - 실행 직후 목표 컬럼으로 이동했음을 확인한다.
   - 실패 응답 후 원래 컬럼으로 돌아왔음을 확인한다.
   - `role="alert"` 메시지를 확인한다.

3. **엔티티 단위 롤백**
   - A와 B를 동시에 이동한다.
   - A는 실패, B는 성공시킨다.
   - A만 이전 단계로 돌아가고 B는 목표 단계에 남는지 확인한다.

4. **서로 다른 지원자의 동시 저장**
   - A와 B의 PATCH를 모두 성공시킨다.
   - 앱을 다시 렌더해 GET 결과에서 두 단계 변경이 모두 유지되는지 확인한다.

5. **동일 카드 중복 요청 차단**
   - 같은 카드 이동 액션을 빠르게 두 번 실행한다.
   - PATCH가 한 번만 호출되는지 확인한다.
   - pending 동안 컨트롤이 비활성화되는지 확인한다.

6. **새로고침 영속성**
   - 성공 이동 뒤 query client를 새로 만들거나 앱을 다시 렌더한다.
   - GET 결과가 변경된 단계를 반환하는지 확인한다.

7. **검색·필터**
   - 이름과 직무를 조합했을 때 기대 카드만 남는지 확인한다.
   - 초기화 버튼으로 전체 목록이 복구되는지 확인한다.

8. **상세와 키보드**
   - Tab으로 상세 버튼에 이동한다.
   - Enter로 dialog를 연다.
   - Esc로 닫고 포커스가 trigger로 돌아오는지 확인한다.
   - 검색·필터 적용과 보드 스크롤 뒤 dialog를 열고 닫아 기존 맥락이 유지되는지 확인한다.

9. **단계 변경 확인**
   - dialog의 지원자명·현재 단계·변경 단계, `aria-labelledby`, 취소 button을 확인한다.
   - 취소와 Esc 후 PATCH 0회, Query cache·localStorage 불변, 이동 button focus 복귀를 확인한다.
   - 확인 후에만 PATCH 1회와 기존 optimistic update·rollback·pending guard·다른 카드 병렬 처리가 시작되는지 확인한다.

### 12.3 mock 설정 테스트

- fake timer로 지연 helper가 최솟값 200ms와 최댓값 800ms 범위를 벗어나지 않는지 확인한다.
- 기본 실패율 상수가 `0.15`인지 확인한다.
- 확률을 반복 실행해 비율을 추정하는 flaky 테스트는 작성하지 않는다.

### 12.4 테스트 인프라

- 테스트에서는 `setupServer(...handlers)`를 사용한다.
- 각 테스트 후 runtime handler를 reset한다.
- localStorage를 테스트마다 초기화한다.
- 알 수 없는 API 요청은 테스트 실패로 처리한다.
- 랜덤 실패에 의존하는 flaky test를 작성하지 않는다.

## 13. 품질 명령

최소 scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

각 기능 커밋 전 실행 기준:

```bash
npm run lint
npm run test
npm run build
```

기능 범위가 작다면 먼저 관련 테스트 파일만 실행하고, 커밋 직전 전체 명령을 실행한다.

## 14. 주요 리스크와 대응

| 리스크 | 대응 |
|---|---|
| 전체 snapshot rollback이 다른 이동을 덮음 | 지원자 엔티티 단위 rollback |
| 동일 카드 더블 클릭 | synchronous pending ref guard + disabled |
| random API 때문에 테스트가 flaky | 테스트 handler 강제 성공·실패 |
| 서로 다른 PATCH가 오래된 배열을 저장 | 지연·실패 판정 뒤 최신 저장소를 읽고 동기적으로 한 엔티티만 저장 |
| 초기 GET 실패로 검토가 막힘 | 명확한 오류 UI와 retry, README에 실패율 명시 |
| DnD 접근성·테스트 비용 | 명시적 select + 이동 button |
| PROMPTS 기록을 마지막에 몰아서 부정확 | 기능 검증 직후 코드와 함께 기록·커밋 |

## 15. 완료 정의

기능은 다음을 모두 만족해야 완료로 본다.

- 해당 기능의 수용 기준을 수동 또는 자동으로 확인했다.
- 관련 테스트가 통과한다.
- lint와 build가 통과한다.
- 불필요한 파일·코드·의존성이 없다.
- 실제 프롬프트와 AI 출력 요지를 `PROMPTS.md`에 남겼다.
- `리뷰/검증`에 실제로 확인한 사실과 수정 판단을 썼다.
- 관련 설계 결정이 있으면 `DECISIONS.md`를 갱신했다.
- 기능 코드와 기록이 같은 scope의 한 커밋에 들어간다.


## 업무 중심 표시·패널 수명 — workspace-workflow

- `model/applicantWork.ts`의 `getApplicantWork`는 기존 활성 업무 predicate로 표시용 추천을 계산한다. 변환·API·단계 선행조건 정책을 변경하지 않는다. 실행 가능한 종료 통보는 지원 상태 재개보다 먼저 연결한다.
- desktop detail은 native `show()`로 목록 조작을 유지한다. 모달인 확인/접수는 `showModal()`을 유지한다. 지원자 변경 전 저장소 quota로 보존할 수 없는 초안은 기존 명시적 버리기 확인을 유지한다.
- 지원자 교체/업무 재진입은 session draft를 복원한다. 상세 영역은 mounted hidden pane으로 유지한다. 평가 진입은 현재 활성·PENDING·선택된 마감의 평가에만 포커스한다.
- 접수 `RecruitmentManagement`를 modal open 상태와 무관하게 유지하여 component-local lock/pending을 보존한다. 닫힌 접수 dialog는 Sonner host 대상에서 제외한다. 상세 재진입 sequence/확인/접수 상태로 기존 portal host를 현재 dialog에 다시 연결한다.
- 검증용 Chrome profile/context와 합성 localStorage는 실제 사용자 데이터 및 브라우저 profile과 분리한다. 관련 전체 회귀와 실제 Chrome E2E를 기록하며 실제 운영 BE/권한 검증으로 주장하지 않는다.
