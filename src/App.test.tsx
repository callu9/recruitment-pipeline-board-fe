if (!HTMLDialogElement.prototype.show)
  HTMLDialogElement.prototype.show = function () {
    this.open = true
  }
import { saveApplicants } from './mocks/mockDb'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { toast } from 'sonner'
import { http, HttpResponse } from 'msw'
import App from './App'
import styles from './App.module.css'
import { applicantsQueryKey } from './features/recruitment-board/api/useApplicantsQuery'
import { sortByUrgency } from './features/recruitment-board/model/applicantSelectors'
import {
  getLocalDateString,
  isInProgress,
  STAGE_EVALUATION_TYPES,
} from './features/recruitment-board/model/stages'
import { getTodayActionableApplicants } from './features/recruitment-board/model/workspaceSelectors'
import { positionsQueryKey } from './features/recruitment-board/api/usePositionsQuery'
import { resetMockApiTestConfig, setMockApiTestConfig } from './mocks/mockConfig'
import { createSeedApplicants as seedApplicants, SEED_POSITIONS } from './mocks/seedApplicants'
import { server } from './test/server'
import type { Applicant } from './features/recruitment-board/model/applicant.types'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }

// Equal dates keep ID-based interaction fixtures stable; sorting tests override dates explicitly.
// Each fixture keeps one finished evaluation for its stage, none where the stage has no evaluation, and no interview left over from an earlier stage.
// None is archived or in the talent pool: the archive tests say who is.
const createSeedApplicants = (count: number): Applicant[] =>
  seedApplicants(count).map((item) => ({
    ...item,
    archivedAt: undefined,
    talentPool: undefined,
    reconnectDate: undefined,
    appliedAt: '2026-09-01',
    evaluations: STAGE_EVALUATION_TYPES[item.stage]
      ? [
          {
            ...item.evaluations![0],
            active: true,
            type: STAGE_EVALUATION_TYPES[item.stage]!,
            status: 'SUBMITTED' as const,
            judgements: [],
            result: 'PASS' as const,
          },
        ]
      : [],
    schedule:
      item.stage === 'INTERVIEW' && item.schedule
        ? { ...item.schedule, status: 'COMPLETED' as const }
        : null,
  }))
const successToast = () =>
  screen.findByText(/님을 .+으로 이동했습니다\.|님의 피드백을 저장했습니다\./)
const filterBox = (label: string) => {
  const toggle = screen.getByRole('button', { name: '필터' })
  if (toggle.getAttribute('aria-expanded') === 'false') fireEvent.click(toggle)
  return screen.getByLabelText(label)
}

// Most tests here work on the list with every owner and the ended applicants in it; the defaults have their own tests.
beforeEach(() => window.history.replaceState(null, '', '/?layout=table&mine=0&closed=1'))
const applicantRow = (name: string) =>
  within(screen.getByRole('table', { name: '지원자 목록' })).getByRole('row', {
    name: new RegExp(name),
  })
const stageCell = (name: string) => within(applicantRow(name)).getAllByRole('cell')[3]!
// Rows and cards carry no action buttons: every stage move starts in the detail panel.
const openDetail = (name: string) => {
  fireEvent.click(applicantRow(name))
  return screen.getByRole('dialog', { name: new RegExp(name) })
}
const closeDetail = () => fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
const moveRow = (detail: HTMLElement) =>
  within(within(detail).getByRole('group', { name: '현재 채용 단계' }))
const stageSelect = (detail: HTMLElement) =>
  moveRow(detail).getByLabelText<HTMLSelectElement>('이동할 단계')
const stageOptions = (detail: HTMLElement) =>
  [...stageSelect(detail).options].map((option) => option.textContent)
const move = (detail: HTMLElement) =>
  fireEvent.click(moveRow(detail).getByRole('button', { name: '이동' }))
// While an evaluation waits in the stage the foot is its result and save; ⋯ → 단계 이동 brings the move row.
const showMoveRow = (detail: HTMLElement) => {
  fireEvent.click(within(detail).getByRole('button', { name: '다른 작업' }))
  fireEvent.click(within(detail).getByRole('button', { name: '단계 이동' }))
}

const renderApp = (applicants = createSeedApplicants(12), strict = false) => {
  let applicantRequests = 0
  server.use(
    http.get('*/api/applicants', () => {
      applicantRequests += 1
      return HttpResponse.json(applicants)
    }),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const content = (
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  )
  return {
    ...render(strict ? <StrictMode>{content}</StrictMode> : content),
    queryClient,
    applicantRequests: () => applicantRequests,
  }
}

afterEach(() => {
  toast.dismiss()
  window.getSelection()?.removeAllRanges()
  resetMockApiTestConfig()
  localStorage.clear()
  sessionStorage.clear()
})

test('renders the workspace tabs and the board first, with a header of tabs and the acting user only', async () => {
  window.history.replaceState(null, '', '/')
  renderApp()

  expect(await screen.findByRole('region', { name: /^서류검토 \d+명$/ })).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  // The header holds the tabs and the acting user; the app title stays for screen readers and the date is gone.
  const header = screen.getByRole('navigation', { name: '주 메뉴' }).parentElement!
  expect(within(header).getByRole('heading', { level: 1, name: '채용 관리' })).toHaveClass(
    'sr-only',
  )
  expect(within(header).getByLabelText('사용자')).toHaveValue('김하나')
  expect(header).not.toHaveTextContent(/\d+월 \d+일/)
  expect(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^지원자/,
    }),
  ).toHaveTextContent('12')
  expect(screen.getByRole('heading', { name: '지원자 12' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: '요약 지표' })).not.toBeInTheDocument()
  expect(screen.queryByText('채용 단계 보드')).not.toBeInTheDocument()
})

test('the list starts with applicants in recruiting, late ones first, and 종료 포함 or a name search brings back ended ones', async () => {
  window.history.replaceState(null, '', '/?layout=table&mine=0')
  const [onTime, late, ended] = createSeedApplicants(3).map((item, index) => ({
    ...item,
    stage: index === 2 ? ('REJECTED' as const) : ('DOCUMENT_REVIEW' as const),
    dueDate: index === 1 ? '2026-01-01' : undefined,
    followUps: [],
  }))
  renderApp([onTime!, late!, ended!])
  await screen.findByRole('table', { name: '지원자 목록' })
  const ids = () => tableRows().map((row) => row.getAttribute('data-applicant-id'))
  // The stage chips and the sort select of the earlier list are gone: the order is always by urgency.
  expect(screen.queryByRole('navigation', { name: '단계별 지원자 필터' })).not.toBeInTheDocument()
  expect(screen.queryByLabelText('정렬')).not.toBeInTheDocument()
  expect(ids()).toEqual([late!.id, onTime!.id])
  expect(within(applicantRow(late!.name)).getAllByRole('cell')[1]).toHaveTextContent(/일 지연$/)
  fireEvent.click(filterBox('종료 포함'))
  expect(ids()).toEqual([late!.id, onTime!.id, ended!.id])
  expect(window.location.search).toBe('?layout=table&mine=0&closed=1')
  fireEvent.click(filterBox('종료 포함'))
  expect(ids()).toEqual([late!.id, onTime!.id])
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: ended!.name } })
  expect(ids()).toEqual([ended!.id])
})

test('renders the header and tabs before applicants load, with empty tab badges', async () => {
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  server.use(
    http.get('*/api/applicants', async () => {
      await gate
      return HttpResponse.json(createSeedApplicants(12))
    }),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  expect(screen.getByRole('heading', { level: 1, name: '채용 관리' })).toBeInTheDocument()
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  expect(nav.getByRole('button', { name: '지원자' })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('지원자 정보를 불러오는 중입니다.')
  fireEvent.click(nav.getByRole('button', { name: '캘린더' }))
  expect(nav.getByRole('button', { name: '캘린더' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('status')).toBeInTheDocument()
  release()
  await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument())
  expect(nav.getByRole('button', { name: /^캘린더/ })).toHaveTextContent(/\d+건/)
})

test('scrolls the current tab into view again once the badges appear', async () => {
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  let release: () => void = () => {}
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  server.use(
    http.get('*/api/applicants', async () => {
      await gate
      return HttpResponse.json(createSeedApplicants(12))
    }),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  try {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <App />
      </QueryClientProvider>,
    )
    const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView.mock.contexts[0]).toBe(nav.getByRole('button', { name: '지원자' }))
    release()
    await screen.findByRole('table', { name: '지원자 목록' })
    expect(scrollIntoView).toHaveBeenCalledTimes(2)
    expect(scrollIntoView.mock.contexts[1]).toBe(nav.getByRole('button', { name: /^지원자/ }))
  } finally {
    // @ts-expect-error jsdom has no scrollIntoView; remove the stub
    delete Element.prototype.scrollIntoView
  }
})

test('scrolls the current tab into view again when the badges arrive after a failed first load', async () => {
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  let fail = true
  server.use(
    http.get('*/api/applicants', () =>
      fail
        ? HttpResponse.json({ message: 'fail' }, { status: 503 })
        : HttpResponse.json(createSeedApplicants(12)),
    ),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  try {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <App />
      </QueryClientProvider>,
    )
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
    expect(nav.getByRole('button', { name: '지원자' })).toBeInTheDocument()
    const callsWithoutBadges = scrollIntoView.mock.calls.length
    fail = false
    fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
    await screen.findByRole('table', { name: '지원자 목록' })
    expect(nav.getByRole('button', { name: /^지원자/ })).toHaveTextContent('12명')
    expect(scrollIntoView.mock.calls.length).toBeGreaterThan(callsWithoutBadges)
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(nav.getByRole('button', { name: /^지원자/ }))
  } finally {
    // @ts-expect-error jsdom has no scrollIntoView; remove the stub
    delete Element.prototype.scrollIntoView
  }
})

test('issue #51 4-4: scrolls the current tab into view again whenever a tab changes its width', async () => {
  const scrollIntoView = vi.fn()
  Element.prototype.scrollIntoView = scrollIntoView
  // jsdom has no ResizeObserver: this one keeps what it was asked to watch and is fired by hand.
  const observers: Array<{ fire: () => void; watched: Element[] }> = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      watched: Element[] = []
      fire: () => void
      constructor(callback: () => void) {
        this.fire = callback
        observers.push(this)
      }
      observe(element: Element) {
        this.watched.push(element)
      }
      disconnect() {
        this.watched = []
      }
    },
  )
  try {
    renderApp(createSeedApplicants(12))
    await screen.findByRole('table', { name: '지원자 목록' })
    const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
    fireEvent.click(nav.getByRole('button', { name: /^포지션/ }))
    const tabs = nav.getAllByRole('button')
    const watching = observers.filter(({ watched }) => watched.length)
    // One observer at a time, on every tab: a count or the web font can widen any of them.
    expect(watching).toHaveLength(1)
    expect(watching[0]!.watched).toEqual(tabs)
    const calls = scrollIntoView.mock.calls.length
    watching[0]!.fire()
    expect(scrollIntoView).toHaveBeenCalledTimes(calls + 1)
    expect(scrollIntoView.mock.contexts.at(-1)).toBe(nav.getByRole('button', { name: /^포지션/ }))
  } finally {
    vi.unstubAllGlobals()
    // @ts-expect-error jsdom has no scrollIntoView; remove the stub
    delete Element.prototype.scrollIntoView
  }
})

test('keeps the header and tabs when applicants fail to load', async () => {
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json({ message: 'fail' }, { status: 503 })),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent(/^불러오기 실패다시 시도$/)
  expect(screen.getByRole('heading', { level: 1, name: '채용 관리' })).toBeInTheDocument()
  expect(screen.getByRole('navigation', { name: '주 메뉴' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '다시 시도' })).toBeEnabled()
})

// Applicants with an evaluation to write, due on the given days from today: what the today tab lists.
const dueEvaluations = (days: Array<[number, Applicant['owner']]>): Applicant[] =>
  createSeedApplicants(days.length).map((applicant, index) => {
    const due = new Date()
    due.setDate(due.getDate() + days[index]![0])
    return {
      ...applicant,
      stage: 'DOCUMENT_REVIEW' as const,
      owner: days[index]![1],
      dueDate: undefined,
      schedule: null,
      followUps: [],
      evaluations: [
        {
          id: `evaluation-${applicant.id}`,
          type: 'SCREEN' as const,
          status: 'PENDING' as const,
          dueDate: getLocalDateString(due),
          reviewer: '김하나' as const,
          active: true,
        },
      ],
    }
  })

test("the today tab is one list in 지연, 오늘 and 예정 without summary cards, and its count is the acting user's own", async () => {
  window.history.replaceState(null, '', '/?view=today')
  const applicants = dueEvaluations([
    [-2, '김하나'],
    [0, '이서준'],
    [3, '김하나'],
    [-1, '이서준'],
  ])
  renderApp(applicants)
  const table = () => within(screen.getByRole('table', { name: '오늘 할 일' }))
  const groups = () =>
    table()
      .getAllByRole('rowheader')
      .map((group) => group.textContent)
  await waitFor(() => expect(groups()).toEqual(['지연1', '예정1']))
  expect(screen.queryByRole('region', { name: '요약 지표' })).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: '오늘 할 일' })).toHaveClass('sr-only')
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  const owners = within(screen.getByRole('group', { name: '담당자' }))
  expect(nav.getByRole('button', { name: /^오늘 할 일/ })).toHaveTextContent('2명')
  expect(owners.getByRole('button', { name: /^내 담당/ })).toHaveAttribute('aria-pressed', 'true')
  expect(owners.getByRole('button', { name: /^내 담당/ })).toHaveTextContent('내 담당2')
  expect(owners.getByRole('button', { name: /^전체/ })).toHaveTextContent('전체4')

  fireEvent.click(owners.getByRole('button', { name: /^전체/ }))
  expect(groups()).toEqual(['지연2', '오늘1', '예정1'])
  // By date in a group: two days late before one day late.
  expect(
    table()
      .getAllByRole('button', { name: /^지원자 상세 보기:/ })
      .map((name) => name.textContent),
  ).toEqual([applicants[0]!.name, applicants[3]!.name, applicants[1]!.name, applicants[2]!.name])
  expect(table().getByRole('row', { name: new RegExp(applicants[0]!.name) })).toHaveTextContent(
    '2일 지연',
  )
  // The same value as the applicants tab's 내 담당만, and the tab still counts the user's own.
  expect(new URLSearchParams(window.location.search).get('mine')).toBe('0')
  expect(nav.getByRole('button', { name: /^오늘 할 일/ })).toHaveTextContent('2명')
  fireEvent.change(screen.getByLabelText('사용자'), { target: { value: '이서준' } })
  expect(nav.getByRole('button', { name: /^오늘 할 일/ })).toHaveTextContent('2명')
  fireEvent.change(screen.getByLabelText('사용자'), { target: { value: '박민지' } })
  expect(nav.getByRole('button', { name: /^오늘 할 일/ })).toHaveTextContent('0명')
  fireEvent.click(owners.getByRole('button', { name: /^내 담당/ }))
  expect(screen.queryByRole('table', { name: '오늘 할 일' })).not.toBeInTheDocument()
  expect(screen.getByText('할 일이 없습니다.')).toBeInTheDocument()
  fireEvent.click(nav.getByRole('button', { name: /^지원자/ }))
  expect(filterBox('내 담당만')).toBeChecked()
})

test('a today row opens the detail from its name or anywhere on it, its work opens that work, and focus returns to what was pressed', async () => {
  window.history.replaceState(null, '', '/?view=today')
  const [applicant] = dueEvaluations([[0, '김하나']])
  renderApp([applicant!])
  const name = await screen.findByRole('button', { name: /^지원자 상세 보기:/ })
  const row = name.closest('tr')!
  // A press on the row, outside its buttons, is a press on the name.
  fireEvent.click(within(row).getByText('오늘'))
  expect(screen.getByRole('dialog', { name: new RegExp(applicant!.name) })).toBeInTheDocument()
  closeDetail()
  expect(document.activeElement).toBe(name)
  // The work is its own button: the row does not open the detail a second time.
  const work = within(row).getByRole('button', { name: /^평가 작성:/ })
  fireEvent.click(work)
  await waitFor(() =>
    expect(document.activeElement?.closest('[data-work-target="evaluation"]')).not.toBeNull(),
  )
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  closeDetail()
  expect(document.activeElement).toBe(work)
  // Selecting text in a row is not a press on it.
  const selection = window.getSelection()!
  selection.selectAllChildren(within(row).getByText('오늘'))
  fireEvent.click(within(row).getByText('오늘'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

// Below 760px a column is left out by this class: a heading that keeps it while its cells drop it is read over the wrong cell.
const leftOutWhenNarrow = (cells: HTMLElement[]) =>
  cells.map((cell) => cell.classList.contains(styles.wideOnly))

test('PR #50 R1: the today table says 미지정 for an applicant nobody owns, and leaves out a heading at narrow widths exactly where it leaves out the cells', async () => {
  window.history.replaceState(null, '', '/?view=today&mine=0')
  const [applicant] = dueEvaluations([[0, undefined]])
  renderApp([applicant!])
  const table = within(await screen.findByRole('table', { name: '오늘 할 일' }))
  const cells = within(table.getByRole('row', { name: new RegExp(applicant!.name) })).getAllByRole(
    'cell',
  )
  expect(cells[3]).toHaveTextContent(/^미지정$/)
  expect(leftOutWhenNarrow(cells)).toEqual([false, true, false, true, false])
  expect(leftOutWhenNarrow(table.getAllByRole('columnheader'))).toEqual(leftOutWhenNarrow(cells))
})

test('orders the calendar week buttons as previous, next, today', async () => {
  renderApp()
  await screen.findByRole('table', { name: '지원자 목록' })
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^캘린더/,
    }),
  )
  const names = ['이전 주', '다음 주', '오늘'].map((name) => screen.getByRole('button', { name }))
  expect(names[0].compareDocumentPosition(names[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(names[1].compareDocumentPosition(names[2]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  // The start date is no longer typed in.
  expect(screen.queryByLabelText('표시 시작일')).not.toBeInTheDocument()
})

const daysFromToday = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return getLocalDateString(date)
}
// Tomorrow on the calendar: an evaluation of 김하나's applicant, an interview of 이서준's with its own evaluation, and 박민지's applicant still without an interview date.
const calendarApplicants = (): Applicant[] => {
  const [first, second, third] = createSeedApplicants(3)
  const pending = (id: string, type: 'SCREEN' | 'INTERVIEW') => ({
    id,
    type,
    status: 'PENDING' as const,
    dueDate: daysFromToday(1),
    reviewer: '박민지' as const,
    active: true,
  })
  const blank = { dueDate: undefined, followUps: [], schedule: null }
  return [
    {
      ...first!,
      ...blank,
      stage: 'DOCUMENT_REVIEW',
      owner: '김하나',
      evaluations: [pending('evaluation-1', 'SCREEN')],
    },
    {
      ...second!,
      ...blank,
      stage: 'INTERVIEW',
      owner: '이서준',
      schedule: {
        date: daysFromToday(1),
        startTime: '15:00',
        endTime: '16:00',
        format: 'VIDEO',
        interviewer: '박민지',
      },
      evaluations: [pending('evaluation-2', 'INTERVIEW')],
    },
    { ...third!, ...blank, stage: 'INTERVIEW', owner: '박민지', evaluations: [] },
  ]
}
const calendarDay = (offset: number) =>
  screen.findByRole('region', { name: daysFromToday(offset).replaceAll('-', '.') })
const eventsOf = (day: HTMLElement) =>
  within(day)
    .queryAllByRole('button')
    .map((button) => button.textContent)
const calendarFilter = (name: string) => {
  const toggle = screen.getByRole('button', { name: '필터' })
  if (toggle.getAttribute('aria-expanded') === 'false') fireEvent.click(toggle)
  return screen.getByRole('combobox', { name })
}

test("the calendar lists a day's deadlines over its interviews, marks today, and counts the acting user's own", async () => {
  window.history.replaceState(null, '', '/?view=calendar&mine=0')
  const applicants = calendarApplicants()
  renderApp(applicants)
  const tomorrow = await calendarDay(1)
  const interview = `15:00 화상 면접이하은${applicants[1]!.role}`
  // A deadline has no time: name over type. The interview comes after them: time and format, name, role.
  expect(eventsOf(tomorrow)).toEqual(['김민지평가 마감', '이하은평가 마감', interview])
  expect(screen.getAllByRole('region', { name: /^\d{4}\.\d{2}\.\d{2}$/ })).toHaveLength(7)
  expect(await calendarDay(0)).toHaveAttribute('aria-current', 'date')
  expect(tomorrow).not.toHaveAttribute('aria-current')
  const short = (offset: number) => daysFromToday(offset).slice(5).replace('-', '.')
  expect(screen.getByText(`${short(0)} – ${short(6)}`)).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 2, name: '캘린더' })).toHaveClass('sr-only')
  expect(screen.getByText('면접 일정 미정')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^일정 미정 상세 보기: 최현우/ })).toHaveTextContent(
    `최현우 ${applicants[2]!.role}`,
  )
  // The tab counts the acting user's events, whichever of 내 담당 | 전체 is shown.
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  const owners = within(screen.getByRole('group', { name: '담당자' }))
  expect(nav.getByRole('button', { name: /^캘린더/ })).toHaveTextContent('1건')
  fireEvent.click(owners.getByRole('button', { name: '내 담당' }))
  expect(eventsOf(tomorrow)).toEqual(['김민지평가 마감'])
  // 면접 일정 미정 leaves with its last applicant.
  expect(screen.queryByText('면접 일정 미정')).not.toBeInTheDocument()
  expect(new URLSearchParams(window.location.search).has('mine')).toBe(false)
  expect(nav.getByRole('button', { name: /^캘린더/ })).toHaveTextContent('1건')
  fireEvent.change(screen.getByLabelText('사용자'), { target: { value: '이서준' } })
  expect(nav.getByRole('button', { name: /^캘린더/ })).toHaveTextContent('2건')
  expect(eventsOf(tomorrow)).toEqual(['이하은평가 마감', interview])
  // An event opens its applicant, and closing returns to the event.
  const event = within(tomorrow).getByRole('button', { name: /^이하은 15:00 화상 면접/ })
  fireEvent.click(event)
  expect(screen.getByRole('dialog', { name: /이하은/ })).toBeInTheDocument()
  closeDetail()
  expect(document.activeElement).toBe(event)
})

test('the calendar filter box narrows by type, role and owner, keeps the owner for 전체, and resets', async () => {
  window.history.replaceState(null, '', '/?view=calendar&mine=0')
  const applicants = calendarApplicants()
  renderApp(applicants)
  const tomorrow = await calendarDay(1)
  const interview = `15:00 화상 면접이하은${applicants[1]!.role}`
  const unscheduled = () => screen.queryByRole('button', { name: /^일정 미정 상세 보기: 최현우/ })
  expect(screen.queryByRole('button', { name: '필터 초기화' })).not.toBeInTheDocument()
  fireEvent.change(calendarFilter('유형'), { target: { value: 'INTERVIEW' } })
  expect(eventsOf(tomorrow)).toEqual([interview])
  // An applicant without an interview date is interview work, so the same filters keep or drop it.
  expect(unscheduled()).toBeInTheDocument()
  fireEvent.change(calendarFilter('담당자'), { target: { value: '박민지' } })
  expect(eventsOf(tomorrow)).toEqual([])
  expect(unscheduled()).toBeInTheDocument()
  fireEvent.change(calendarFilter('직무'), { target: { value: applicants[0]!.role } })
  expect(unscheduled()).not.toBeInTheDocument()
  fireEvent.change(calendarFilter('직무'), { target: { value: 'ALL' } })
  fireEvent.change(calendarFilter('유형'), { target: { value: 'EVALUATION' } })
  expect(eventsOf(tomorrow)).toEqual([])
  expect(unscheduled()).not.toBeInTheDocument()
  // On 내 담당 the owner filter is neither shown nor applied: 김하나 sees her own evaluation deadline.
  const owners = within(screen.getByRole('group', { name: '담당자' }))
  fireEvent.click(owners.getByRole('button', { name: '내 담당' }))
  expect(screen.queryByRole('combobox', { name: '담당자' })).not.toBeInTheDocument()
  expect(eventsOf(tomorrow)).toEqual(['김민지평가 마감'])
  // Escape closes the box and returns to its button.
  fireEvent.keyDown(calendarFilter('유형'), { key: 'Escape' })
  expect(screen.queryByRole('combobox', { name: '유형' })).not.toBeInTheDocument()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: '필터' }))
  // The reset clears every filter, the hidden owner too, and leaves focus on the filter button.
  fireEvent.click(screen.getByRole('button', { name: '필터 초기화' }))
  expect(screen.queryByRole('button', { name: '필터 초기화' })).not.toBeInTheDocument()
  expect(document.activeElement).toBe(screen.getByRole('button', { name: '필터' }))
  fireEvent.click(owners.getByRole('button', { name: '전체' }))
  expect(eventsOf(tomorrow)).toEqual(['김민지평가 마감', '이하은평가 마감', interview])
  expect(calendarFilter('담당자')).toHaveValue('ALL')
})

// The archive tab's people: each was rejected from 면접 and archived the given number of days ago. A second number is the day to be contacted again, which puts them in the talent pool.
const archivedApplicants = (days: Array<[archived: number, reconnect?: number]>): Applicant[] =>
  createSeedApplicants(days.length).map((applicant, index) => {
    const [archived, reconnect] = days[index]!
    return {
      ...applicant,
      stage: 'REJECTED' as const,
      rejectionReason: '면접 평가 미흡',
      followUps: [],
      timeline: [
        {
          id: `rejected-${applicant.id}`,
          at: daysFromToday(archived),
          label: '불합격',
          fromStage: 'INTERVIEW' as const,
          toStage: 'REJECTED' as const,
        },
      ],
      archivedAt: daysFromToday(archived),
      ...(reconnect === undefined
        ? {}
        : { talentPool: true, reconnectDate: daysFromToday(reconnect) }),
    }
  })
const archiveTable = () => within(screen.getByRole('table', { name: '보관·인재풀' }))
const archiveNames = () =>
  archiveTable()
    .getAllByRole('button', { name: /^지원자 상세 보기:/ })
    .map((name) => name.textContent)

test('the archive tab lists the talent pool by the day to contact again and then the archived, counts both, and the applicants tab counts neither', async () => {
  window.history.replaceState(null, '', '/?view=archive&layout=table&mine=0&closed=1')
  const [open] = createSeedApplicants(5).slice(4)
  const [late, archivedOnly, later, older] = archivedApplicants([[-9, -1], [-3], [-2, 12], [-20]])
  renderApp([open!, archivedOnly!, older!, later!, late!])
  await waitFor(() =>
    expect(archiveNames()).toEqual([late!.name, later!.name, archivedOnly!.name, older!.name]),
  )
  expect(screen.getByRole('heading', { level: 2, name: '보관·인재풀' })).toHaveClass('sr-only')
  expect(
    archiveTable()
      .getAllByRole('columnheader')
      .map((header) => header.textContent),
  ).toEqual(['지원자', '포지션', '종료 단계', '담당자', '재연락'])
  // Position and team, the stage they were rejected from and why, the owner, and the day as the today tab shows it.
  const position = SEED_POSITIONS.find(({ id }) => id === late!.positionId)!
  expect(
    within(archiveTable().getByRole('row', { name: new RegExp(late!.name) }))
      .getAllByRole('cell')
      .map((cell) => cell.textContent),
  ).toEqual([
    `${late!.name}${position.title}`,
    `${position.title}${position.department}`,
    '면접면접 평가 미흡',
    late!.owner,
    '1일 지연',
  ])
  expect(archiveTable().getByRole('row', { name: new RegExp(later!.name) })).toHaveTextContent(
    daysFromToday(12).slice(5).replace('-', '.'),
  )
  expect(
    within(archiveTable().getByRole('row', { name: new RegExp(older!.name) })).getAllByRole(
      'cell',
    )[4],
  ).toHaveTextContent(/^–$/)
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  expect(nav.getByRole('button', { name: /^보관·인재풀/ })).toHaveTextContent('4명')
  expect(nav.getByRole('button', { name: /^지원자/ })).toHaveTextContent('1명')
  const kinds = within(screen.getByRole('group', { name: '보관·인재풀' }))
  const counts = () => kinds.getAllByRole('button').map((kind) => kind.textContent)
  expect(counts()).toEqual(['전체4', '인재풀2', '보관2'])
  fireEvent.click(kinds.getByRole('button', { name: /^인재풀/ }))
  expect(archiveNames()).toEqual([late!.name, later!.name])
  fireEvent.click(kinds.getByRole('button', { name: /^보관/ }))
  expect(archiveNames()).toEqual([archivedOnly!.name, older!.name])
  // The counts are of each segment, whichever is shown.
  expect(counts()).toEqual(['전체4', '인재풀2', '보관2'])
  // The archived are not in the applicants tab.
  fireEvent.click(nav.getByRole('button', { name: /^지원자/ }))
  expect(screen.getByRole('heading', { name: '지원자 1' })).toBeInTheDocument()
  expect(tableRows().map((row) => row.getAttribute('data-applicant-id'))).toEqual([open!.id])
})

test('the archive search and filter box narrow the rows without the address, say when nothing matches, and reset to the search', async () => {
  window.history.replaceState(null, '', '/?view=archive')
  const applicants = archivedApplicants([[-1, 3], [-2], [-3]]).map((applicant, index) => ({
    ...applicant,
    name: ['강채원', '장예린', 'Alex Kim'][index]!,
    role: index === 2 ? ('데이터 분석가' as const) : ('프론트엔드 개발자' as const),
    owner: index === 1 ? ('박민지' as const) : ('김하나' as const),
  }))
  renderApp(applicants)
  await waitFor(() => expect(archiveNames()).toEqual(['강채원', '장예린', 'Alex Kim']))
  expect(screen.queryByRole('button', { name: '필터 초기화' })).not.toBeInTheDocument()
  const address = window.location.href
  const search = screen.getByLabelText('이름 검색')
  expect(search).toHaveAttribute('placeholder', '지원자 이름 검색')
  fireEvent.change(search, { target: { value: ' alex ' } })
  expect(archiveNames()).toEqual(['Alex Kim'])
  fireEvent.change(search, { target: { value: '없는 지원자' } })
  expect(screen.queryByRole('table', { name: '보관·인재풀' })).not.toBeInTheDocument()
  expect(screen.getByText('조건에 맞는 지원자가 없습니다.')).toBeInTheDocument()
  // The reset clears the search and the box, keeps the segment, and goes to the search it stood next to.
  fireEvent.click(screen.getByRole('button', { name: '필터 초기화' }))
  expect(search).toHaveValue('')
  expect(document.activeElement).toBe(search)
  expect(screen.queryByRole('button', { name: '필터 초기화' })).not.toBeInTheDocument()
  expect(archiveNames()).toEqual(['강채원', '장예린', 'Alex Kim'])
  fireEvent.change(filterBox('직무'), { target: { value: '프론트엔드 개발자' } })
  expect(archiveNames()).toEqual(['강채원', '장예린'])
  fireEvent.change(filterBox('담당자'), { target: { value: '박민지' } })
  expect(archiveNames()).toEqual(['장예린'])
  // The stage, schedule and deadline filters, the sort and the page size are gone.
  expect(screen.queryByRole('navigation', { name: '단계별 지원자 필터' })).not.toBeInTheDocument()
  for (const label of ['포지션', '일정 없음', '기한 초과', '정렬', '페이지당 표시'])
    expect(screen.queryByLabelText(label)).not.toBeInTheDocument()
  // A segment without a match says the same, and the filters stay for the other segments.
  const kinds = within(screen.getByRole('group', { name: '보관·인재풀' }))
  fireEvent.click(kinds.getByRole('button', { name: /^인재풀/ }))
  expect(screen.getByText('조건에 맞는 지원자가 없습니다.')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '필터 초기화' }))
  expect(kinds.getByRole('button', { name: /^인재풀/ })).toHaveAttribute('aria-pressed', 'true')
  expect(archiveNames()).toEqual(['강채원'])
  expect(window.location.href).toBe(address)
})

test('the archive tab without anyone archived says so and shows nothing else', async () => {
  window.history.replaceState(null, '', '/?view=archive')
  renderApp(createSeedApplicants(3))
  expect(await screen.findByText('보관한 지원자가 없습니다.')).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(screen.queryByRole('group', { name: '보관·인재풀' })).not.toBeInTheDocument()
  expect(screen.queryByLabelText('이름 검색')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '필터' })).not.toBeInTheDocument()
  expect(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^보관·인재풀/,
    }),
  ).toHaveTextContent('0명')
})

test('an archive row opens the detail from its name or anywhere on it, on 연락 기록 once the day to contact again has come, and focus returns to the name', async () => {
  window.history.replaceState(null, '', '/?view=archive')
  const [due, later] = archivedApplicants([
    [-9, 0],
    [-3, 5],
  ])
  renderApp([due!, later!])
  await waitFor(() => expect(archiveNames()).toEqual([due!.name, later!.name]))
  const name = (applicant: Applicant) =>
    archiveTable().getByRole('button', { name: new RegExp(`^지원자 상세 보기: ${applicant.name}`) })
  // A press on the row, outside its name, is a press on the name.
  fireEvent.click(within(name(due!).closest('tr')!).getByText('오늘'))
  const contact = within(screen.getByRole('dialog', { name: new RegExp(due!.name) })).getByRole(
    'form',
    { name: '연락 기록' },
  )
  await waitFor(() => expect(contact).toContainElement(document.activeElement as HTMLElement))
  expect(contact.closest('details')).toHaveAttribute('open')
  expect(screen.getAllByRole('dialog')).toHaveLength(1)
  closeDetail()
  expect(document.activeElement).toBe(name(due!))
  // Before the day the detail opens as it is, with 기록 closed.
  fireEvent.click(name(later!))
  const detail = screen.getByRole('dialog', { name: new RegExp(later!.name) })
  expect(
    within(detail).getByRole('form', { name: '연락 기록' }).closest('details:not([open])'),
  ).not.toBeNull()
  closeDetail()
  expect(document.activeElement).toBe(name(later!))
})

test('PR #50 R1: the archive tab says positions failed to load, and its rows show the position and team after the retry', async () => {
  window.history.replaceState(null, '', '/?view=archive')
  const [archived] = archivedApplicants([[-3]])
  let requests = 0
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json([archived])),
    http.get('*/api/positions', () => {
      requests += 1
      return requests === 1
        ? HttpResponse.json({ message: 'fail' }, { status: 503 })
        : HttpResponse.json(SEED_POSITIONS)
    }),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  // The sentence the applicants tab starts with; its half about the position filter has nothing to name here.
  const notice = await screen.findByRole('alert')
  expect(notice).toHaveTextContent(/^포지션 정보를 불러오지 못했습니다\.포지션 정보 다시 시도$/)
  const position = SEED_POSITIONS.find(({ id }) => id === archived!.positionId)!
  const cell = () =>
    within(archiveTable().getByRole('row', { name: new RegExp(archived!.name) })).getAllByRole(
      'cell',
    )[1]
  // Until then the row has the role only, without the team.
  expect(cell()).toHaveTextContent(new RegExp(`^${archived!.role}$`))
  fireEvent.click(within(notice).getByRole('button', { name: '포지션 정보 다시 시도' }))
  await waitFor(() => expect(cell()).toHaveTextContent(`${position.title}${position.department}`))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('PR #50 R1: the archive table says 미지정 for an applicant nobody owns, and leaves out a heading at narrow widths exactly where it leaves out the cells', async () => {
  window.history.replaceState(null, '', '/?view=archive')
  const [archived] = archivedApplicants([[-3]])
  renderApp([{ ...archived!, owner: undefined }])
  await waitFor(() => expect(archiveNames()).toEqual([archived!.name]))
  const cells = within(
    archiveTable().getByRole('row', { name: new RegExp(archived!.name) }),
  ).getAllByRole('cell')
  expect(cells[3]).toHaveTextContent(/^미지정$/)
  expect(leftOutWhenNarrow(cells)).toEqual([false, true, false, true, false])
  expect(leftOutWhenNarrow(archiveTable().getAllByRole('columnheader'))).toEqual(
    leftOutWhenNarrow(cells),
  )
})

test('the archive pages its rows by twenty with the pager of the applicants tab and keeps the page out of the address', async () => {
  // What the earlier archive wrote into the address is ignored: nobody is filtered out or sorted by it.
  window.history.replaceState(
    null,
    '',
    `/?view=archive&stage=INTERVIEW&owner=${encodeURIComponent('박민지')}&noSchedule=1&overdue=1&sort=APPLIED`,
  )
  const applicants = archivedApplicants(Array.from({ length: 45 }, (_, index) => [-1 - index]))
  renderApp(applicants)
  await waitFor(() => expect(archiveNames()).toHaveLength(20))
  expect(archiveNames()[0]).toBe(applicants[0]!.name)
  expect(pageStatus()).toHaveTextContent('총 45명 · 1–20명 · 1 / 3 페이지')
  const pager = within(screen.getByRole('navigation', { name: '지원자 페이지 탐색' }))
  expect(pager.getByRole('button', { name: '이전 페이지' })).toBeDisabled()
  fireEvent.click(pager.getByRole('button', { name: '다음 페이지' }))
  fireEvent.click(pager.getByRole('button', { name: '다음 페이지' }))
  expect(archiveNames()).toHaveLength(5)
  expect(pageStatus()).toHaveTextContent('총 45명 · 41–45명 · 3 / 3 페이지')
  expect(pager.getByRole('button', { name: '다음 페이지' })).toBeDisabled()
  // The next page is read from the top of the tab.
  expect(document.activeElement).toBe(
    screen.getByRole('heading', { level: 2, name: '보관·인재풀' }),
  )
  expect(new URLSearchParams(window.location.search).has('page')).toBe(false)
  // A change of what is listed starts at page one again.
  fireEvent.click(
    within(screen.getByRole('group', { name: '보관·인재풀' })).getByRole('button', {
      name: /^보관/,
    }),
  )
  expect(pageStatus()).toHaveTextContent('총 45명 · 1–20명 · 1 / 3 페이지')
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: applicants[44]!.name } })
  expect(screen.queryByRole('navigation', { name: '지원자 페이지 탐색' })).not.toBeInTheDocument()
  // The first move to another tab drops what the earlier archive wrote.
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^오늘 할 일/,
    }),
  )
  expect(window.location.search).toBe('?view=today')
})

test('opens the context-preserving detail panel and restores trigger focus', async () => {
  renderApp(createSeedApplicants(1))
  const table = await screen.findByRole('table', { name: '지원자 목록' })
  const trigger = applicantRow('김민지')
  fireEvent.click(trigger)

  const detail = screen.getByRole('dialog', { name: /김민지/ })
  expect(within(detail).getByText(/^기록 \d+$/, { selector: 'summary' })).toBeInTheDocument()
  expect(within(detail).getAllByText('프론트엔드 개발자').length).toBeGreaterThan(0)
  expect(within(detail).queryByText('position-frontend')).not.toBeInTheDocument()
  // The panel covers the list instead of replacing it.
  expect(table).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(document.activeElement).toBe(trigger)
})

test('moves ordinary stages without a confirmation and shows the updated row', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  saveApplicants(createSeedApplicants(1))
  renderApp(createSeedApplicants(1))
  await screen.findByRole('table', { name: '지원자 목록' })
  const detail = openDetail('김민지')
  expect(stageOptions(detail)).toEqual(['면접', '불합격'])
  expect(stageSelect(detail)).toHaveValue('INTERVIEW')
  move(detail)

  expect(screen.queryByRole('heading', { name: '단계 변경 확인' })).not.toBeInTheDocument()
  expect(await successToast()).toHaveTextContent('면접')
  expect(stageCell('김민지')).toHaveTextContent('면접')
  // The interview evaluation the move opened has the foot now.
  expect(within(detail).getByRole('form', { name: '면접 1회차 피드백' })).toBeInTheDocument()
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  showMoveRow(detail)
  expect(stageOptions(detail)).toEqual(['처우협의', '불합격'])
  expect(stageSelect(detail)).toHaveValue('OFFER')
})

test('offers exactly destination and rejection stages and requires a rejection reason', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  renderApp(createSeedApplicants(1))
  await screen.findByRole('table', { name: '지원자 목록' })
  const detail = openDetail('김민지')
  expect(stageOptions(detail)).toEqual(['면접', '불합격'])
  fireEvent.change(stageSelect(detail), { target: { value: 'REJECTED' } })
  move(detail)
  const confirm = within(await screen.findByRole('dialog', { name: '단계 변경 확인' }))
  fireEvent.click(confirm.getByRole('button', { name: '확인' }))
  expect(confirm.getByText('불합격 사유를 입력해 주세요.')).toBeInTheDocument()
  fireEvent.change(confirm.getByLabelText('불합격 사유'), { target: { value: '경력 요건 불일치' } })
  fireEvent.click(confirm.getByRole('button', { name: '확인' }))
  expect(await successToast()).toHaveTextContent('불합격')
  expect(stageCell('김민지')).toHaveTextContent('불합격')
  // A rejected applicant has no further stage to move to.
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
})

test('lists every applicant of the today tab instead of silently clipping after eight', async () => {
  const today = getLocalDateString()
  const applicants = createSeedApplicants(30).map((applicant) => ({
    ...applicant,
    stage: 'INTERVIEW' as const,
    schedule: {
      ...(applicant.schedule ?? {
        date: today,
        startTime: '09:00',
        endTime: '10:00',
        format: 'VIDEO' as const,
        interviewer: '김하나',
      }),
      date: today,
    },
  }))
  renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  fireEvent.click(screen.getByRole('button', { name: /^오늘 할 일/ }))
  const listed = getTodayActionableApplicants(applicants, today)
  expect(listed.length).toBeGreaterThan(8)
  expect(
    screen.getAllByRole('button', { name: /^지원자 상세 보기:/ }).map((name) => name.textContent),
  ).toEqual(expect.arrayContaining(listed.map(({ name }) => name)))
  expect(screen.getAllByRole('button', { name: /^지원자 상세 보기:/ })).toHaveLength(listed.length)
})

test('shows a positions retry error from Applicants rather than silently hiding position data', async () => {
  let requests = 0
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json(createSeedApplicants(1))),
    http.get('*/api/positions', () => {
      requests += 1
      return requests === 1
        ? HttpResponse.json({ message: 'fail' }, { status: 503 })
        : HttpResponse.json(SEED_POSITIONS)
    }),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('table', { name: '지원자 목록' })
  expect(await screen.findByRole('alert')).toHaveTextContent('포지션 정보를 불러오지 못했습니다.')
  fireEvent.click(screen.getByRole('button', { name: '포지션 정보 다시 시도' }))
  await waitFor(() => expect(requests).toBe(2))
})

test('the report tab says positions failed in the words of the positions tab and shows its tables after the retry', async () => {
  let requests = 0
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json(createSeedApplicants(12))),
    http.get('*/api/positions', () => {
      requests += 1
      return requests === 1
        ? HttpResponse.json({ message: 'fail' }, { status: 503 })
        : HttpResponse.json(SEED_POSITIONS)
    }),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('table', { name: '지원자 목록' })
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: '리포트',
    }),
  )
  const notice = await screen.findByRole('alert')
  expect(notice).toHaveTextContent('포지션 정보를 불러오지 못했습니다.')
  // Without positions neither table is drawn: the stage table alone would read as the whole report.
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  fireEvent.click(within(notice).getByRole('button', { name: '다시 시도' }))
  const positions = await screen.findByRole('table', { name: '포지션별 현황' })
  expect(within(positions).getAllByRole('row')).toHaveLength(SEED_POSITIONS.length + 1)
  expect(screen.getByRole('table', { name: '단계별 현황' })).toBeInTheDocument()
})

test('opens the detail from a unique applicant card and moves focus into the mobile-safe dialog', async () => {
  window.history.replaceState(null, '', '/?mine=0')
  renderApp([
    { ...createSeedApplicants(1)[0], name: '동명이인' },
    { ...createSeedApplicants(2)[1], name: '동명이인' },
  ])
  const triggers = await screen.findAllByRole('button', { name: /지원자 상세 보기: 동명이인/ })
  expect(new Set(triggers.map((trigger) => trigger.getAttribute('aria-label'))).size).toBe(2)
  fireEvent.click(triggers[0]!)
  const dialog = await screen.findByRole('dialog', { name: /동명이인/ })
  expect(dialog).toContainElement(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(document.activeElement).toBe(screen.getByRole('button', { name: '상세 패널 닫기' }))
  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect(screen.queryByRole('dialog', { name: /동명이인/ })).not.toBeInTheDocument()
  expect(document.activeElement).toBe(triggers[0])
  fireEvent.click(triggers[1]!)
  expect(screen.getByRole('dialog', { name: /동명이인/ })).toBeInTheDocument()
  closeDetail()
  expect(screen.queryByRole('dialog', { name: /동명이인/ })).not.toBeInTheDocument()
  expect(document.activeElement).toBe(triggers[1])
})

test('requires confirmation only for terminal stage moves', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const applicant = {
    ...createSeedApplicants(1)[0],
    stage: 'OFFER' as const,
    evaluations: [],
    // Accepted, so the move has nothing to warn about: hiring without it asks for a reason.
    offer: {
      conditions: '연봉 5,800만 원',
      proposedAt: '2026-10-01',
      responseDueDate: '2026-10-08',
      status: 'ACCEPTED' as const,
      reason: '',
    },
  }
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', () =>
      HttpResponse.json({ ...applicant, stage: 'HIRED' }),
    ),
  )
  renderApp([applicant])
  await screen.findByRole('table', { name: '지원자 목록' })
  const detail = openDetail('김민지')
  expect(stageOptions(detail)).toEqual(['최종합격', '불합격'])
  expect(stageSelect(detail)).toHaveValue('HIRED')
  move(detail)
  expect(screen.getByRole('heading', { name: '단계 변경 확인' })).toBeInTheDocument()
  expect(screen.queryByText(/님을 .+으로 이동했습니다\./)).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '확인' }))
  expect(await successToast()).toHaveTextContent('최종합격')
})

test('keeps terminal confirmation open in StrictMode and restores originating focus', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const applicant = {
    ...createSeedApplicants(1)[0],
    stage: 'OFFER' as const,
    evaluations: [],
  }
  let patchCount = 0
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', () => {
      patchCount += 1
      return HttpResponse.json({ ...applicant, stage: 'HIRED' })
    }),
  )
  renderApp([applicant], true)
  await screen.findByRole('table', { name: '지원자 목록' })
  const actionButton = moveRow(openDetail('김민지')).getByRole('button', { name: '이동' })
  const confirmation = () => screen.getByRole('dialog', { name: '단계 변경 확인' })

  fireEvent.click(actionButton)
  expect(confirmation()).toBeInTheDocument()
  fireEvent.click(within(confirmation()).getByRole('button', { name: '취소' }))
  expect(document.activeElement).toBe(actionButton)
  expect(patchCount).toBe(0)

  fireEvent.click(actionButton)
  fireEvent(confirmation(), new Event('cancel', { cancelable: true }))
  expect(document.activeElement).toBe(actionButton)
  expect(patchCount).toBe(0)
})

test('exposes Today, Calendar, and Positions operations views', async () => {
  renderApp(createSeedApplicants(12))
  await screen.findByRole('table', { name: '지원자 목록' })

  fireEvent.click(screen.getByRole('button', { name: /^오늘 할 일/ }))
  expect(screen.getByRole('heading', { name: '오늘 할 일' })).toBeInTheDocument()
  expect(screen.getByRole('table', { name: '오늘 할 일' })).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /상세 보기:/ }).length).toBeGreaterThan(0)
  expect(screen.queryByRole('button', { name: '평가 열기' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '일정 등록' })).not.toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: /^캘린더/ }))
  expect(screen.getByRole('heading', { name: '캘린더' })).toBeInTheDocument()
  expect(screen.getByText('면접 일정 미정')).toBeInTheDocument()

  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^포지션/,
    }),
  )
  expect(screen.getByRole('heading', { name: '포지션' })).toBeInTheDocument()
  expect(
    within(screen.getByRole('table', { name: '포지션 목록' })).getByText('프론트엔드 개발자'),
  ).toBeInTheDocument()
})

test('retries applicants after one initial failure and exposes the active refetch', async () => {
  let requests = 0
  server.use(
    http.get('*/api/applicants', () => {
      requests += 1
      if (requests === 1) return HttpResponse.json({ message: 'fail' }, { status: 503 })
      return new Promise((resolve) =>
        setTimeout(() => resolve(HttpResponse.json(createSeedApplicants(1))), 50),
      )
    }),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('불러오기 실패')
  const retryButton = screen.getByRole('button', { name: '다시 시도' })
  fireEvent.click(retryButton)
  await waitFor(() => expect(retryButton).toBeDisabled())
  expect(screen.getByRole('alert')).toHaveAttribute('aria-busy', 'true')
  fireEvent.click(retryButton)
  expect(await screen.findByRole('table', { name: '지원자 목록' })).toBeInTheDocument()
  expect(requests).toBe(2)
})

test('keeps optimistic rollback scoped to the failed applicant', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const applicants = createSeedApplicants(2)
  let patchCount = 0
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', ({ params }) => {
      patchCount += 1
      return params.applicantId === applicants[0]?.id
        ? HttpResponse.json({ message: 'fail' }, { status: 503 })
        : HttpResponse.json({ ...applicants[1], stage: 'INTERVIEW' })
    }),
  )
  renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  const first = openDetail('김민지')
  expect(stageSelect(first)).toHaveValue('INTERVIEW')
  move(first)
  closeDetail()
  const second = openDetail('이하은')
  expect(stageSelect(second)).toHaveValue('OFFER')
  move(second)
  await waitFor(() => expect(patchCount).toBe(2))
  const failure = await screen.findByText(/이전 상태로 복원했습니다/)
  expect(failure).toHaveTextContent('김민지님의 단계 저장에 실패해 이전 상태로 복원했습니다.')
  expect(failure).not.toHaveTextContent('applicant-')
  const success = screen.getByText(/님을 .+으로 이동했습니다\.|님의 피드백을 저장했습니다\./)
  expect(success).toHaveTextContent('이하은')
  expect(stageCell('김민지')).toHaveTextContent('서류검토')
  fireEvent.click(within(failure.closest('li')!).getByRole('button', { name: '알림 닫기' }))
  await waitFor(() => expect(failure).not.toBeInTheDocument())
  expect(success).toBeInTheDocument()
})

test('submits the current-stage feedback from the detail panel', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const feedbackApplicant = createSeedApplicants(1)[0]!
  feedbackApplicant.evaluations![0].status = 'PENDING'
  renderApp([feedbackApplicant])
  await screen.findByRole('table', { name: '지원자 목록' })
  const dialog = openDetail('김민지')

  const form = screen.getByRole('form', { name: '서류검토 피드백' })
  fireEvent.click(
    within(within(form).getByRole('radiogroup', { name: 'TypeScript' })).getByRole('radio', {
      name: '충족',
    }),
  )
  fireEvent.change(within(form).getByLabelText('TypeScript 근거'), {
    target: { value: '타입 설계 경험 확인' },
  })
  // The result and the save are the foot of the panel.
  fireEvent.click(within(dialog).getByRole('radio', { name: '합격' }))
  fireEvent.click(within(dialog).getByRole('button', { name: '평가 저장' }))

  expect(await successToast()).toHaveTextContent('피드백을 저장했습니다')
  // The form gives way to the requirement block, which reads the saved verdict and its ground.
  expect(within(dialog).getByText('서류 · 충족')).toBeInTheDocument()
  expect(within(dialog).getByText('타입 설계 경험 확인')).toBeInTheDocument()
  expect(screen.queryByRole('form', { name: '서류검토 피드백' })).not.toBeInTheDocument()
  // The save moves nobody: the foot becomes the move row, set to the next stage.
  expect(stageCell('김민지')).toHaveTextContent('서류검토')
  expect(stageSelect(dialog)).toHaveValue('INTERVIEW')
  await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement))
})

test('a saved 불합격 leaves the applicant where they are, with 불합격 picked and the reason still asked for', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const feedbackApplicant = createSeedApplicants(1)[0]!
  feedbackApplicant.evaluations![0].status = 'PENDING'
  saveApplicants([feedbackApplicant])
  renderApp([feedbackApplicant])
  await screen.findByRole('table', { name: '지원자 목록' })
  const dialog = openDetail('김민지')
  fireEvent.click(within(dialog).getByRole('radio', { name: '불합격' }))
  fireEvent.click(within(dialog).getByRole('button', { name: '평가 저장' }))
  expect(await successToast()).toHaveTextContent('피드백을 저장했습니다')
  expect(stageCell('김민지')).toHaveTextContent('서류검토')
  expect(stageSelect(dialog)).toHaveValue('REJECTED')
  move(dialog)
  const confirm = within(await screen.findByRole('dialog', { name: '단계 변경 확인' }))
  expect(confirm.getByLabelText('불합격 사유')).toBeInTheDocument()
  expect(stageCell('김민지')).toHaveTextContent('서류검토')
})

test('keeps feedback input after a failed save', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  server.use(
    http.patch('*/api/applicants/:applicantId/evaluations/:evaluationId', () =>
      HttpResponse.json({ code: 'MOCK_FAILURE' }, { status: 503 }),
    ),
  )
  const feedbackApplicant = createSeedApplicants(1)[0]!
  feedbackApplicant.evaluations![0].status = 'PENDING'
  renderApp([feedbackApplicant])
  await screen.findByRole('table', { name: '지원자 목록' })
  const dialog = openDetail('김민지')

  const form = screen.getByRole('form', { name: '서류검토 피드백' })
  fireEvent.change(within(form).getByLabelText('TypeScript 근거'), {
    target: { value: '입력 유지 확인' },
  })
  fireEvent.click(within(dialog).getByRole('radio', { name: '보류' }))
  fireEvent.change(within(dialog).getByLabelText('다음에 확인할 것'), {
    target: { value: '과제 결과 확인' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: '평가 저장' }))

  expect(await within(form).findByRole('alert')).toHaveTextContent('피드백을 저장하지 못했습니다')
  expect(within(form).getByLabelText('TypeScript 근거')).toHaveValue('입력 유지 확인')
  expect(within(dialog).getByRole('radio', { name: '보류' })).toBeChecked()
  expect(within(dialog).getByLabelText('다음에 확인할 것')).toHaveValue('과제 결과 확인')
  // The evaluation is still to be written, so its form keeps the foot.
  expect(within(dialog).getByRole('button', { name: '평가 저장' })).toBeEnabled()
})

test('blocks duplicate feedback submissions for the same applicant', async () => {
  const applicant = createSeedApplicants(1)[0]!
  applicant.evaluations![0].status = 'PENDING'
  const evaluation = applicant.evaluations![0]!
  let patchCount = 0
  let releaseRequest: (() => void) | undefined
  server.use(
    http.patch('*/api/applicants/:applicantId/evaluations/:evaluationId', async () => {
      patchCount += 1
      await new Promise<void>((resolve) => {
        releaseRequest = resolve
      })
      return HttpResponse.json({
        ...applicant,
        evaluations: [
          {
            ...evaluation,
            status: 'SUBMITTED',
            judgements: [],
            result: 'PASS',
            submittedAt: '2026-09-08',
          },
        ],
      })
    }),
  )
  renderApp([applicant])
  await screen.findByRole('table', { name: '지원자 목록' })
  const dialog = openDetail('김민지')

  const form = screen.getByRole('form', { name: '서류검토 피드백' })
  fireEvent.click(within(dialog).getByRole('radio', { name: '합격' }))
  fireEvent.click(within(dialog).getByRole('button', { name: '평가 저장' }))
  expect(form).toHaveAttribute('aria-busy', 'true')
  const foot = within(dialog).getByRole('radiogroup', { name: '평가 결과' }).parentElement!
  expect(within(foot).getByRole('button', { name: '저장 중' })).toBeDisabled()
  fireEvent.submit(form)
  await waitFor(() => expect(patchCount).toBe(1))

  releaseRequest?.()
  expect(await successToast()).toHaveTextContent('피드백을 저장했습니다')
  expect(patchCount).toBe(1)
})

const tableRows = () =>
  within(screen.getByRole('table', { name: '지원자 목록' }))
    .getAllByRole('row')
    .slice(1)
const pageStatus = () => screen.getByRole('status', { name: '지원자 페이지 상태' })

test('pages all 240 IDs once without fetching or changing the full cache/storage', async () => {
  const applicants = createSeedApplicants(240)
  const storageBefore = localStorage.getItem('recruitment-pipeline-board:applicants:v3')
  const app = renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  const pager = within(screen.getByRole('navigation', { name: '지원자 페이지 탐색' }))
  expect(tableRows().length).toBe(20)
  expect(pageStatus()).toHaveTextContent('총 240명')
  expect(pageStatus()).toHaveTextContent('총 240명 · 1–20명')
  expect(pageStatus()).toHaveTextContent('1 / 12 페이지')
  expect(pager.getByRole('button', { name: '이전 페이지' })).toBeDisabled()
  const ids: string[] = []
  for (let page = 1; page <= 12; page += 1) {
    ids.push(...tableRows().map((row) => row.getAttribute('data-applicant-id')!))
    if (page < 12) fireEvent.click(pager.getByRole('button', { name: '다음 페이지' }))
  }
  // Every applicant once, most urgent first.
  expect(ids).toEqual(sortByUrgency(applicants).map(({ id }) => id))
  expect(pageStatus()).toHaveTextContent('총 240명 · 221–240명')
  expect(pager.getByRole('button', { name: '다음 페이지' })).toBeDisabled()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: /^지원자 \d/ }))
  expect(app.applicantRequests()).toBe(1)
  expect(app.queryClient.getQueryData(applicantsQueryKey)).toEqual(applicants)
  expect(localStorage.getItem('recruitment-pipeline-board:applicants:v3')).toBe(storageBefore)
}, 10_000)

test.each([50, 100])(
  'resets to page one for size %i, preserves select focus, and keeps the final 40 rows',
  async (size) => {
    renderApp(createSeedApplicants(240))
    await screen.findByRole('table', { name: '지원자 목록' })
    const pager = within(screen.getByRole('navigation', { name: '지원자 페이지 탐색' }))
    fireEvent.click(pager.getByRole('button', { name: '다음 페이지' }))
    const select = screen.getByLabelText('페이지당 표시')
    select.focus()
    fireEvent.change(select, { target: { value: String(size) } })
    expect(tableRows().length).toBe(size)
    expect(pageStatus()).toHaveTextContent(`1 / ${Math.ceil(240 / size)} 페이지`)
    expect(document.activeElement).toBe(select)
    for (let page = 1; page < Math.ceil(240 / size); page += 1)
      fireEvent.click(pager.getByRole('button', { name: '다음 페이지' }))
    expect(tableRows().length).toBe(40)
    fireEvent.change(select, { target: { value: '30' } })
    expect(tableRows().length).toBe(40)
  },
  10_000,
)

test.each(['이름 검색', '포지션', '내 담당만', '급한 것만', '종료 포함', '필터 초기화'])(
  'resets the page at the %s change event and keeps the page size',
  async (filter) => {
    renderApp(createSeedApplicants(240))
    await screen.findByRole('table', { name: '지원자 목록' })
    fireEvent.change(screen.getByLabelText('페이지당 표시'), { target: { value: '50' } })
    fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
    expect(pageStatus()).toHaveTextContent('2 / 5 페이지')
    if (filter === '이름 검색') {
      const control = screen.getByLabelText(filter)
      control.focus()
      fireEvent.change(control, { target: { value: '김' } })
      expect(document.activeElement).toBe(control)
    } else if (filter === '포지션')
      fireEvent.click(
        within(screen.getByRole('group', { name: '포지션' })).getByRole('button', {
          name: /^프론트엔드 개발자/,
        }),
      )
    else if (filter === '필터 초기화') fireEvent.click(screen.getByRole('button', { name: filter }))
    else fireEvent.click(filterBox(filter))
    const address = new URLSearchParams(window.location.search)
    expect(address.get('page')).toBeNull()
    expect(address.get('size')).toBe('50')
    expect(pageStatus()).not.toHaveTextContent('2 /')
  },
)

test('resets same-count searches and preserves tab context', async () => {
  const applicants = createSeedApplicants(240).map((applicant, index) => ({
    ...applicant,
    name: index < 120 ? 'Alpha' : 'Beta',
  }))
  renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: 'Alpha' } })
  fireEvent.change(screen.getByLabelText('페이지당 표시'), { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
  fireEvent.click(screen.getByRole('button', { name: /^오늘 할 일/ }))
  expect(screen.getByRole('table', { name: '오늘 할 일' })).toBeInTheDocument()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^지원자/,
    }),
  )
  expect(screen.getByLabelText('이름 검색')).toHaveValue('Alpha')
  expect(pageStatus()).toHaveTextContent('2 / 3 페이지')
  expect(screen.getByLabelText('페이지당 표시')).toHaveValue('50')
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: 'Beta' } })
  expect(pageStatus()).toHaveTextContent('1 / 3 페이지')
})

test('applies position navigation with page one while preserving page size', async () => {
  const applicants = createSeedApplicants(240).map((applicant, index) => ({
    ...applicant,
    name: index < 120 ? 'Alpha' : 'Beta',
  }))
  renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: 'Beta' } })
  fireEvent.change(screen.getByLabelText('페이지당 표시'), { target: { value: '50' } })
  fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
  expect(pageStatus()).toHaveTextContent('2 / 3 페이지')
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^포지션/,
    }),
  )
  // The position's name is the way to its applicants; the 지원자 보기 link is gone.
  expect(screen.queryByRole('button', { name: '지원자 보기' })).not.toBeInTheDocument()
  fireEvent.click(
    within(screen.getByRole('table', { name: '포지션 목록' })).getByRole('button', {
      name: SEED_POSITIONS[0]!.title,
    }),
  )
  // The positions tab counts every owner, so the list it opens shows them all: 내 담당만 is off.
  expect(
    within(screen.getByRole('group', { name: '포지션' })).getByRole('button', {
      name: new RegExp(`^${SEED_POSITIONS[0]!.title}`),
    }),
  ).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByLabelText('이름 검색')).toHaveValue('')
  expect(pageStatus()).toHaveTextContent('1 / 1 페이지')
  expect(window.location.search).toBe(
    `?layout=table&position=${SEED_POSITIONS[0]!.id}&mine=0&size=50`,
  )
})

test.each([1, 20])(
  'shows no pager for %i applicants, which fit one page of any size, and 없음 for a filtered-out list',
  async (size) => {
    renderApp(createSeedApplicants(size))
    await screen.findByRole('table', { name: '지원자 목록' })
    expect(screen.queryByRole('navigation', { name: '지원자 페이지 탐색' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('페이지당 표시')).not.toBeInTheDocument()
    expect(pageStatus()).toHaveTextContent(`총 ${size}명 · 1–${size}명 · 1 / 1 페이지`)
    fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: '없는 지원자' } })
    expect(screen.getByText('없음')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(pageStatus()).toHaveTextContent('총 0명')
    expect(screen.queryByText(/1–0명|1 \/ 0 페이지/)).not.toBeInTheDocument()
  },
)

test('shows the pager below the table from the 21st applicant on', async () => {
  renderApp(createSeedApplicants(21))
  const table = await screen.findByRole('table', { name: '지원자 목록' })
  const pager = screen.getByRole('navigation', { name: '지원자 페이지 탐색' })
  for (const control of [screen.getByLabelText('페이지당 표시'), pager])
    expect(table.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(within(pager).getByRole('button', { name: '이전 페이지' })).toBeDisabled()
  expect(within(pager).getByRole('button', { name: '다음 페이지' })).toBeEnabled()
  expect(pageStatus()).toHaveTextContent('총 21명 · 1–20명 · 1 / 2 페이지')
})

test('an empty list and each empty column say 없음', async () => {
  renderApp([])
  expect(await screen.findByText('없음')).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: '지원자 페이지 탐색' })).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '보드' }))
  // 종료 포함 is on here, so all five columns are open.
  for (const column of screen.getAllByRole('region', { name: /0명$/ }))
    expect(column).toHaveTextContent(/없음$/)
  expect(screen.getAllByRole('region', { name: /0명$/ })).toHaveLength(5)
})

test('clamps the vanished last page, keeps detail and failed rollback, and restores fallback focus', async () => {
  // Without 종료 포함 a rejected applicant leaves the list, which empties the last page.
  window.history.replaceState(null, '', '/?layout=table&mine=0')
  const applicants = createSeedApplicants(21).map((applicant) => ({
    ...applicant,
    stage: 'DOCUMENT_REVIEW' as const,
    evaluations: [{ ...applicant.evaluations![0], type: 'SCREEN' as const }],
  }))
  let release: (() => void) | undefined
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', async () => {
      await new Promise<void>((resolve) => {
        release = resolve
      })
      return HttpResponse.json({ code: 'MOCK_FAILURE' }, { status: 503 })
    }),
  )
  const app = renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
  const last = sortByUrgency(applicants).at(-1)!
  expect(tableRows().map((row) => row.getAttribute('data-applicant-id'))).toEqual([last.id])
  const detail = openDetail(last.name)
  fireEvent.change(stageSelect(detail), { target: { value: 'REJECTED' } })
  move(detail)
  const confirm = within(await screen.findByRole('dialog', { name: '단계 변경 확인' }))
  fireEvent.change(confirm.getByLabelText('불합격 사유'), { target: { value: '경력 요건 불일치' } })
  fireEvent.click(confirm.getByRole('button', { name: '확인' }))
  await waitFor(() => expect(pageStatus()).toHaveTextContent('1 / 1 페이지'))
  expect(tableRows().length).toBe(20)
  // The open panel follows the optimistic stage: the rejection line replaces the steps and the move row.
  expect(within(detail).queryByRole('list', { name: '전형' })).not.toBeInTheDocument()
  expect(within(detail).getByText(/^서류에서 불합격/)).toHaveTextContent('경력 요건 불일치')
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  expect(detail).toContainElement(document.activeElement as HTMLElement)
  await waitFor(() => expect(release).toBeTypeOf('function'))
  release?.()
  const alert = await screen.findByText(/이전 상태로 복원했습니다/)
  expect(alert).toHaveTextContent(last.name)
  expect(alert).not.toHaveTextContent(last.id)
  expect(pageStatus()).toHaveTextContent('1 / 2 페이지')
  expect(tableRows().length).toBe(20)
  expect(app.queryClient.getQueryData(applicantsQueryKey)).toEqual(applicants)
  expect(within(detail).getByRole('list', { name: '전형' })).toBeInTheDocument()
  expect(stageSelect(detail)).toBeEnabled()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: /^지원자 \d/ }))
  fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
  expect(tableRows().length).toBe(1)
})

test('restores heading focus when the row that opened the panel disappears and preserves unrelated input focus', async () => {
  const applicants = createSeedApplicants(21).map((applicant) => ({
    ...applicant,
    stage: 'DOCUMENT_REVIEW' as const,
    evaluations: [{ ...applicant.evaluations![0], type: 'SCREEN' as const }],
  }))
  const last = sortByUrgency(applicants).at(-1)!
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', () =>
      HttpResponse.json({ ...last, stage: 'REJECTED' }),
    ),
  )
  // Without 종료 포함 a rejected applicant leaves the list.
  window.history.replaceState(null, '', '/?layout=table&mine=0')
  renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
  const row = applicantRow(last.name)
  row.focus()
  fireEvent.keyDown(row, { key: 'Enter' })
  const detail = screen.getByRole('dialog', { name: new RegExp(last.name) })
  fireEvent.change(stageSelect(detail), { target: { value: 'REJECTED' } })
  move(detail)
  const confirm = within(await screen.findByRole('dialog', { name: '단계 변경 확인' }))
  fireEvent.change(confirm.getByLabelText('불합격 사유'), { target: { value: '경력 요건 불일치' } })
  fireEvent.click(confirm.getByRole('button', { name: '확인' }))
  await waitFor(() => expect(pageStatus()).toHaveTextContent('1 / 1 페이지'))
  closeDetail()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: /^지원자 \d/ }))
  const input = screen.getByLabelText('이름 검색')
  input.focus()
  await successToast()
  expect(document.activeElement).toBe(input)
})

test('allows page navigation while pending, blocks the same ID, and rolls back only A after B succeeds on another page', async () => {
  // Nothing is due, so the urgency order is the fixture's own and a move cannot push a row to the other page.
  const applicants = createSeedApplicants(21).map((applicant) => ({
    ...applicant,
    stage: 'DOCUMENT_REVIEW' as const,
    evaluations: [{ ...applicant.evaluations![0], type: 'SCREEN' as const }],
    dueDate: undefined,
    followUps: [],
  }))
  const first = applicants[0]!,
    last = applicants[20]!
  expect(sortByUrgency(applicants)).toEqual(applicants)
  const releases = new Map<string, () => void>()
  let patches = 0
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', async ({ params }) => {
      patches += 1
      const id = String(params.applicantId)
      await new Promise<void>((resolve) => {
        releases.set(id, resolve)
      })
      return id === first.id
        ? HttpResponse.json({ code: 'MOCK_FAILURE' }, { status: 503 })
        : HttpResponse.json({ ...last, stage: 'INTERVIEW' })
    }),
  )
  const app = renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  const firstDetail = openDetail(first.name)
  expect(stageSelect(firstDetail)).toHaveValue('INTERVIEW')
  const action = moveRow(firstDetail).getByRole('button', { name: '이동' })
  fireEvent.click(action)
  fireEvent.click(action)
  await waitFor(() => expect(releases.has(first.id)).toBe(true))
  expect(action).toBeDisabled()
  closeDetail()
  fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
  const lastDetail = openDetail(last.name)
  expect(stageSelect(lastDetail)).toHaveValue('INTERVIEW')
  move(lastDetail)
  await waitFor(() => expect(releases.has(last.id)).toBe(true))
  releases.get(last.id)!()
  await successToast()
  closeDetail()
  fireEvent.click(screen.getByRole('button', { name: '이전 페이지' }))
  // The pending applicant shows its optimistic stage and cannot start another move.
  expect(applicantRow(first.name)).toHaveAttribute('aria-busy', 'true')
  expect(stageCell(first.name)).toHaveTextContent('면접')
  const pending = openDetail(first.name)
  // The panel is on 면접 already, where the evaluation the move opened has the foot.
  showMoveRow(pending)
  expect(stageSelect(pending)).toHaveValue('OFFER')
  expect(stageSelect(pending)).toBeDisabled()
  expect(moveRow(pending).getByRole('button', { name: '저장 중' })).toBeDisabled()
  closeDetail()
  fireEvent.click(screen.getByRole('button', { name: '다음 페이지' }))
  releases.get(first.id)!()
  expect(await screen.findByText(/이전 상태로 복원했습니다/)).toHaveTextContent(first.name)
  expect(
    screen.getByText(/님을 .+으로 이동했습니다\.|님의 피드백을 저장했습니다\./),
  ).toHaveTextContent(last.name)
  expect(app.queryClient.getQueryData(applicantsQueryKey)).toEqual(
    applicants.map((applicant) =>
      applicant.id === last.id ? { ...last, stage: 'INTERVIEW' } : applicant,
    ),
  )
  expect(patches).toBe(2)
  expect(app.applicantRequests()).toBe(1)
}, 15_000)

test('counts applicants in progress in the position strip', async () => {
  const applicants = createSeedApplicants(240)
  renderApp(applicants)
  await screen.findByRole('table', { name: '지원자 목록' })
  expect(screen.getByRole('heading', { name: '지원자 240' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: '요약 지표' })).not.toBeInTheDocument()
  // The summary line of the earlier screen is gone; the first cell of the strip carries the count.
  expect(screen.queryByText(/진행 중 .*평가 대기/)).not.toBeInTheDocument()
  expect(
    within(screen.getByRole('group', { name: '포지션' })).getByRole('button', {
      name: /^전체 포지션/,
    }),
  ).toHaveTextContent(`진행 ${applicants.filter(isInProgress).length}`)
})

test('opens detail from a general cell, the row, and Enter or Space on the row, but not while text is selected', async () => {
  renderApp(createSeedApplicants(1))
  const table = await screen.findByRole('table', { name: '지원자 목록' })
  const row = within(table).getAllByRole('row')[1]!
  expect(within(row).queryByRole('button')).not.toBeInTheDocument()
  fireEvent.click(within(row).getByText('김하나'))
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(document.activeElement).toBe(row)
  fireEvent.click(row)
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  const selection = window.getSelection()!
  const range = document.createRange()
  range.selectNodeContents(within(row).getByText('김하나'))
  selection.removeAllRanges()
  selection.addRange(range)
  expect(selection.toString()).toBe('김하나')
  fireEvent.click(row)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  selection.removeAllRanges()
  // PR #40 R1: Space opens the row as Enter does, and is consumed so that the page does not scroll.
  const space = createEvent.keyDown(row, { key: ' ' })
  fireEvent(row, space)
  expect(space.defaultPrevented).toBe(true)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(document.activeElement).toBe(row)
  fireEvent.keyDown(row, { key: 'Enter' })
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('PR #40 R1: rows of applicants with the same name carry their own ID as the accessible description', async () => {
  const [a, b] = createSeedApplicants(2).map((item) => ({ ...item, name: '동명이인' }))
  renderApp([a!, b!])
  await screen.findByRole('table', { name: '지원자 목록' })
  const rows = tableRows()
  expect(rows).toHaveLength(2)
  for (const row of rows) {
    expect(row).toHaveAccessibleDescription(row.getAttribute('data-applicant-id')!)
    // The ID is for the description only: it is not drawn in the row.
    expect(within(row).getByText(row.getAttribute('data-applicant-id')!)).not.toBeVisible()
  }
  expect(new Set(rows.map((row) => row.getAttribute('aria-describedby'))).size).toBe(2)
})

test('PR #40 R1: the stage correction notice names the 기록 section of the panel', async () => {
  renderApp(createSeedApplicants(1))
  await screen.findByRole('table', { name: '지원자 목록' })
  const detail = openDetail('김민지')
  expect(within(detail).getByText(/^기록 \d+$/, { selector: 'summary' })).toBeInTheDocument()
  fireEvent.click(within(detail).getByRole('button', { name: '다른 작업' }))
  fireEvent.click(within(detail).getByRole('button', { name: '단계 정정' }))
  expect(await screen.findByRole('dialog', { name: '단계 정정 확인' })).toHaveTextContent(
    '정정 내역은 기록에 남습니다.',
  )
})

test('keeps failure A after success B expires and replaces only A on retry, with one stable modal live region', async () => {
  const applicants = createSeedApplicants(2).map((item) => ({
    ...item,
    stage: 'DOCUMENT_REVIEW' as const,
    evaluations: [{ ...item.evaluations![0], type: 'SCREEN' as const }],
  }))
  const [first, second] = applicants
  let failed = false
  server.use(
    http.patch('*/api/applicants/:id/stage', ({ params }) => {
      if (params.id === first!.id && !failed) {
        failed = true
        return HttpResponse.json({ code: 'MOCK_FAILURE' }, { status: 503 })
      }
      return HttpResponse.json({
        ...applicants.find(({ id }) => id === params.id)!,
        stage: 'INTERVIEW',
      })
    }),
  )
  renderApp(applicants, true)
  await screen.findByRole('table', { name: '지원자 목록' })
  const firstDetail = openDetail(first!.name)
  move(firstDetail)
  const failure = await screen.findByText(/이전 상태로 복원했습니다/)
  expect(failure).toHaveTextContent(first!.name)
  const toaster = document.querySelector<HTMLElement>('[data-sonner-toaster]')!
  const liveRegion = toaster.closest('[aria-live]')!
  expect(document.querySelectorAll('[aria-live="polite"]')).toHaveLength(1)
  expect(failure.closest('[role="alert"]')).toBeNull()
  // The toasts sit inside whichever modal is open, and in the page when none is.
  expect(firstDetail).toContainElement(toaster)
  closeDetail()
  expect(document.body).toContainElement(toaster)
  expect(toaster.closest('dialog')).toBeNull()
  move(openDetail(second!.name))
  const success = await successToast()
  expect(success).toHaveTextContent(second!.name)
  await waitFor(() => expect(success).not.toBeInTheDocument(), { timeout: 5500 })
  expect(failure).toBeInTheDocument()
  closeDetail()
  const dialog = openDetail(first!.name)
  expect(dialog).toContainElement(toaster)
  expect(toaster.closest('[aria-live]')).toBe(liveRegion)
  fireEvent.change(stageSelect(dialog), { target: { value: 'REJECTED' } })
  move(dialog)
  const confirm = await screen.findByRole('dialog', { name: '단계 변경 확인' })
  expect(confirm).toContainElement(toaster)
  fireEvent.click(within(confirm).getByRole('button', { name: '취소' }))
  expect(dialog).toContainElement(toaster)
  fireEvent.change(stageSelect(dialog), { target: { value: 'INTERVIEW' } })
  move(dialog)
  const retried = await successToast()
  expect(retried).toHaveTextContent(first!.name)
  expect(screen.queryByText(/이전 상태로 복원했습니다/)).not.toBeInTheDocument()
  expect(document.querySelectorAll('[data-sonner-toast]')).toHaveLength(1)
  await waitFor(() => expect(retried).not.toBeInTheDocument(), { timeout: 5500 })
}, 15_000)

test('list rows have no buttons, show the work with its due day in the band, and leave an ended row without one', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const today = getLocalDateString()
  const [first, second] = createSeedApplicants(2)
  const active: Applicant = {
    ...first!,
    stage: 'INTERVIEW',
    dueDate: undefined,
    followUps: [],
    schedule: {
      date: today,
      startTime: '14:00',
      endTime: '15:00',
      format: 'VIDEO',
      interviewer: '이서준',
    },
    evaluations: [
      { ...first!.evaluations![0]!, type: 'INTERVIEW', status: 'PENDING', dueDate: today },
    ],
  }
  const ended: Applicant = { ...second!, stage: 'HIRED', owner: undefined }
  renderApp([active, ended])
  const table = await screen.findByRole('table', { name: '지원자 목록' })
  expect(
    within(table)
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent),
  ).toEqual(['지원자', '할 일', '포지션', '단계', '지원', '담당'])
  expect(within(table).queryByRole('button')).not.toBeInTheDocument()
  // The hidden ID of the name cell is the row's accessible description.
  const cells = (applicant: Applicant) =>
    within(applicantRow(applicant.name))
      .getAllByRole('cell')
      .map((cell) => cell.textContent)
  expect(cells(active)).toEqual([
    `${active.name}${active.id}`,
    '평가 작성 오늘',
    '웹플랫폼팀 · 프론트엔드 개발자',
    '면접',
    '09.01',
    active.owner,
  ])
  expect(cells(ended)).toEqual([
    `${ended.name}${ended.id}`,
    '',
    '플랫폼팀 · 백엔드 개발자',
    '최종합격',
    '09.01',
    '—',
  ])
  expect(table).not.toHaveTextContent('종료')
  expect(table).not.toHaveTextContent('미정')
  // 담당 is a column only while other owners' applicants are listed.
  fireEvent.click(filterBox('내 담당만'))
  expect(
    within(screen.getByRole('table', { name: '지원자 목록' }))
      .getAllByRole('columnheader')
      .map((cell) => cell.textContent),
  ).toEqual(['지원자', '할 일', '포지션', '단계', '지원'])
  expect(tableRows()).toHaveLength(1)
})

test('the block of the detail has the same next action and due date as the list row', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const [applicant] = createSeedApplicants(1).map((item) => ({
    ...item,
    stage: 'OFFER' as const,
    nextAction: '오퍼 발송',
  }))
  renderApp([applicant])
  await screen.findByRole('table', { name: '지원자 목록' })
  const band = within(applicantRow(applicant.name)).getAllByRole('cell')[1]!.textContent!
  const dialog = openDetail(applicant.name)
  // The title of the block and its due date are the row's own words.
  const title = within(dialog).getAllByRole('heading', { level: 3 })[0]!
  expect(title.firstChild!.textContent).not.toBe('')
  expect(Array.from(title.childNodes, (node) => node.textContent).join(' ')).toBe(band)
  expect(within(dialog).queryByText('오퍼 발송')).not.toBeInTheDocument()
})

test('an ended applicant keeps its open follow-up as the block of the detail, not on the card', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  window.history.replaceState(null, '', '/?mine=0&closed=1')
  const ended: Applicant = {
    ...createSeedApplicants(1)[0]!,
    stage: 'REJECTED',
    followUps: [{ id: 'task-1', label: '결과 통보', dueDate: getLocalDateString(), done: false }],
  }
  renderApp([ended])
  const open = await screen.findByRole('button', {
    name: new RegExp(`지원자 상세 보기: ${ended.name}`),
  })
  expect(open.closest('li')).not.toHaveTextContent('후속 업무 처리')
  fireEvent.click(open)
  const dialog = screen.getByRole('dialog', { name: new RegExp(ended.name) })
  const title = within(dialog).getAllByRole('heading', { level: 3 })[0]!
  expect(title).toHaveTextContent('후속 업무 처리')
  expect(within(title.parentElement!).getByRole('listitem')).toHaveTextContent('결과 통보')
  // The button of the block leads to the form that closes the work.
  fireEvent.click(within(title.parentElement!).getByRole('button', { name: '후속 업무 관리' }))
  const form = dialog.querySelector<HTMLElement>('[data-operation-title="후속 업무 관리"]')!
  await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
})

test('opening the detail from a focused row with the keyboard keeps focus in the panel and returns it on Escape', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  renderApp(createSeedApplicants(2))
  const row = (await screen.findAllByRole('row'))[1]!
  row.focus()
  expect(document.activeElement).toBe(row)
  const enter = createEvent.keyDown(row, { key: 'Enter' })
  fireEvent(row, enter)
  // A browser sends the rest of the key press to the close button that now has focus, unless it is consumed.
  expect(enter.defaultPrevented).toBe(true)
  const dialog = await screen.findByRole('dialog')
  expect(dialog).toContainElement(document.activeElement as HTMLElement)
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(document.activeElement).toBe(row)
})

test('hides the positions badge while positions load and after they fail, and shows it after a retry succeeds', async () => {
  let release!: () => void
  const gate = new Promise<void>((resolve) => (release = resolve))
  let attempt = 0
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json(createSeedApplicants(12))),
    http.get('*/api/positions', async () => {
      attempt += 1
      if (attempt === 1) {
        await gate
        return HttpResponse.json({ message: 'fail' }, { status: 503 })
      }
      return HttpResponse.json(SEED_POSITIONS)
    }),
  )
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('table', { name: '지원자 목록' })
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  expect(nav.getByRole('button', { name: /^포지션/ })).toHaveTextContent(/^포지션$/)
  release()
  await waitFor(() => expect(attempt).toBe(1))
  await waitFor(() => expect(queryClient.isFetching({ queryKey: positionsQueryKey })).toBe(0))
  expect(nav.getByRole('button', { name: /^포지션/ })).toHaveTextContent(/^포지션$/)
  expect(nav.getByRole('button', { name: /^포지션/ })).not.toHaveTextContent('0개')
  await queryClient.refetchQueries({ queryKey: positionsQueryKey })
  await waitFor(() =>
    expect(nav.getByRole('button', { name: /^포지션/ })).toHaveTextContent(
      `${SEED_POSITIONS.length}개`,
    ),
  )
})
