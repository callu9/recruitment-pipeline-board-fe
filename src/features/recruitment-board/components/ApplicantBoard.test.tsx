if (!HTMLDialogElement.prototype.show)
  HTMLDialogElement.prototype.show = function () {
    this.open = true
  }
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { afterEach, expect, test, vi } from 'vitest'
import App from '../../../App'
import { resetMockApiTestConfig, setMockApiTestConfig } from '../../../mocks/mockConfig'
import { saveApplicants } from '../../../mocks/mockDb'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'
import { server } from '../../../test/server'
import type { Applicant, ApplicantStage } from '../model/applicant.types'
import { shortDate, sortByUrgency } from '../model/applicantSelectors'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }

// The seed archives five applicants, who are not in the applicants tab. Here each fixture is given its stage, so none stays archived.
const OPEN = { archivedAt: undefined, talentPool: undefined, reconnectDate: undefined }
// ?mine=0 shows every owner's applicants; the default (내 담당만) has its own tests.
const renderBoard = (
  count = 2,
  url = '/?mine=0',
  stage: ApplicantStage | ((index: number) => ApplicantStage) = 'DOCUMENT_REVIEW',
  extra: (index: number) => Partial<Applicant> = () => ({}),
) => {
  window.history.replaceState(null, '', url)
  const applicants = createSeedApplicants(count).map((item, index) => ({
    ...item,
    ...OPEN,
    ...extra(index),
    stage: typeof stage === 'function' ? stage(index) : stage,
    appliedAt: `2026-09-0${index + 1}`,
    // A submitted screening review lets the move go through without a confirmation dialog.
    evaluations: [
      {
        ...item.evaluations![0],
        type: 'SCREEN' as const,
        status: 'SUBMITTED' as const,
        result: 'PASS' as const,
        judgements: [],
      },
    ],
  }))
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  saveApplicants(applicants)
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json(applicants)),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  return applicants
}
const column = (name: string) => screen.getByRole('region', { name })

const card = (applicant: { name: string }) =>
  screen.getByRole('button', { name: new RegExp(`지원자 상세 보기: ${applicant.name}`) })
const moveIcon = (applicant: { name: string }) =>
  screen.getByRole('button', { name: `${applicant.name} 단계 이동` })

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
  Reflect.deleteProperty(window, 'matchMedia')
  toast.dismiss()
  resetMockApiTestConfig()
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})

test("opens on the board with the acting user's cards, folded ended columns, and switches to the list", async () => {
  const [first, second] = renderBoard(2, '/')
  // 내 담당만 is on by default: the header user is 김하나, who owns the first applicant only.
  await screen.findByRole('region', { name: '서류검토 1명' })
  expect(screen.queryByRole('button', { name: new RegExp(second.name) })).toBeNull()
  const toggle = screen.getByRole('group', { name: '보기 방식' })
  expect(within(toggle).getByRole('button', { name: '보드' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(window.location.search).toBe('')
  ;['서류검토 1명', '면접 0명', '처우협의 0명'].forEach((name) =>
    expect(column(name)).toBeInTheDocument(),
  )
  // The ended stages are folded to a name and a count.
  ;['최종합격 0명', '불합격 0명'].forEach((name) => {
    expect(screen.getByRole('button', { name })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('region', { name })).not.toBeInTheDocument()
  })
  const item = card(first).closest('li')!
  // Name, team · position, applied date and the status band; the stage is the column.
  expect(item.textContent).toMatch(
    new RegExp(
      `^${first.name}웹플랫폼팀 · 프론트엔드 개발자 ${shortDate(first.appliedAt).replace('.', '\\.')} 지원 전형 진행 검토`,
    ),
  )
  expect(item).not.toHaveTextContent(first.owner!)
  expect(item).not.toHaveTextContent('서류검토')
  // One button opens the detail, the other opens the move form.
  expect(within(item).getAllByRole('button')).toHaveLength(2)
  expect(card(first)).toHaveAccessibleDescription(/프론트엔드 개발자.*지원.*전형 진행 검토/)
  expect(moveIcon(first)).toHaveAttribute('aria-expanded', 'false')
  expect(within(column('면접 0명')).getByText('없음')).toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: '단계별 지원자 필터' })).not.toBeInTheDocument()

  fireEvent.click(within(toggle).getByRole('button', { name: '목록' }))
  expect(await screen.findByRole('table', { name: '지원자 목록' })).toBeInTheDocument()
  expect(window.location.search).toBe('?layout=table')
  expect(screen.queryByRole('region', { name: '서류검토 1명' })).not.toBeInTheDocument()
})

test('내 담당만 follows the header user, and turning it off shows every owner with the owner on the card', async () => {
  const [first, second] = renderBoard(4, '/')
  await screen.findByRole('region', { name: '서류검토 1명' })
  expect(screen.queryByRole('button', { name: '필터 초기화' })).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('사용자'), { target: { value: second.owner } })
  expect(column('서류검토 1명')).toContainElement(card(second))
  expect(screen.queryByRole('button', { name: new RegExp(first.name) })).toBeNull()

  const filter = screen.getByRole('button', { name: '필터' })
  fireEvent.click(filter)
  expect(filter).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('checkbox', { name: '내 담당만' })).toBeChecked()
  expect(screen.getByRole('checkbox', { name: '급한 것만' })).not.toBeChecked()
  expect(screen.getByRole('checkbox', { name: '종료 포함' })).not.toBeChecked()
  fireEvent.click(screen.getByRole('checkbox', { name: '내 담당만' }))
  expect(column('서류검토 4명')).toBeInTheDocument()
  expect(window.location.search).toBe('?mine=0')
  expect(card(first).closest('li')).toHaveTextContent(
    `${first.owner} · ${shortDate(first.appliedAt)} 지원`,
  )
  // Escape closes the box and gives focus back to its button.
  fireEvent.keyDown(screen.getByRole('checkbox', { name: '내 담당만' }), { key: 'Escape' })
  expect(screen.queryByRole('checkbox', { name: '내 담당만' })).not.toBeInTheDocument()
  expect(filter).toHaveFocus()

  // The reset button is there only while a filter differs from its default.
  fireEvent.click(screen.getByRole('button', { name: '필터 초기화' }))
  expect(column('서류검토 1명')).toBeInTheDocument()
  expect(window.location.search).toBe('')
  expect(screen.queryByRole('button', { name: '필터 초기화' })).not.toBeInTheDocument()
  expect(screen.getByLabelText('이름 검색')).toHaveFocus()
})

test('starts on the board when the URL has layout=board and opens the detail panel', async () => {
  const [first] = renderBoard(2, '/?layout=board&mine=0')
  fireEvent.click(
    await screen.findByRole('button', { name: new RegExp(`지원자 상세 보기: ${first.name}`) }),
  )
  expect(screen.getByRole('dialog', { name: new RegExp(first.name) })).toBeInTheDocument()
})

const holdMove = (respond: (applicantId: string) => Response) => {
  let release!: () => void
  const requests: string[] = []
  const held = new Promise<void>((resolve) => (release = resolve))
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', async ({ params }) => {
      requests.push(String(params.applicantId))
      await held
      return respond(String(params.applicantId))
    }),
  )
  return Object.assign(release, { requests })
}
const openMove = async (applicant: { name: string }) => {
  const trigger = await screen.findByRole('button', {
    name: new RegExp(`지원자 상세 보기: ${applicant.name}`),
  })
  trigger.focus()
  fireEvent.click(trigger)
  const detail = screen.getByRole('dialog', { name: new RegExp(applicant.name) })
  expect(within(detail).getByLabelText('이동할 단계')).toHaveValue('INTERVIEW')
  const action = within(detail).getByRole('button', { name: '이동' })
  action.focus()
  return { detail, action }
}
const closeDetail = (detail: HTMLElement) =>
  fireEvent.click(within(detail).getByRole('button', { name: '상세 패널 닫기' }))

test('moves a card optimistically from its detail, keeps it after success, and returns focus to it', async () => {
  const [first] = renderBoard(2, '/?layout=board&mine=0')
  const scrollIntoView = vi.fn()
  HTMLElement.prototype.scrollIntoView = scrollIntoView
  const release = holdMove(() => HttpResponse.json({ ...first, stage: 'INTERVIEW' }))
  const { detail, action } = await openMove(first)
  fireEvent.click(action)

  const moved = within(await screen.findByRole('region', { name: '면접 1명' }))
    .getByRole('button', { name: new RegExp(`상세 보기: ${first.name}`) })
    .closest('li')!
  expect(column('서류검토 1명')).toBeInTheDocument()
  expect(moved).toHaveAttribute('aria-busy', 'true')
  // The panel follows the card into 면접: the evaluation the move opened has the foot, and waits for the save too.
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  const result = within(detail).getByRole('radiogroup', { name: '평가 결과' })
  expect(within(result.parentElement!).getByRole('button', { name: '저장 중' })).toBeDisabled()
  for (const radio of within(result).getAllByRole('radio')) expect(radio).toBeDisabled()

  release()
  await screen.findByText(/님을 .+으로 이동했습니다\./)
  expect(column('면접 1명')).toBeInTheDocument()
  expect(column('서류검토 1명')).toBeInTheDocument()
  const settled = within(column('면접 1명'))
    .getByRole('button', { name: new RegExp(`상세 보기: ${first.name}`) })
    .closest('li')!
  expect(settled).toHaveAttribute('aria-busy', 'false')
  // The panel holds focus while it is open; closing it hands focus to the card in its new column.
  expect(detail.contains(document.activeElement)).toBe(true)
  closeDetail(detail)
  await waitFor(() => expect(settled.contains(document.activeElement)).toBe(true))
  expect(scrollIntoView.mock.contexts).toContain(
    within(settled).getByRole('button', { name: /상세 보기/ }),
  )
  expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })
})

test('returns the same card to its column with a failure alert when the move fails, and focus on close', async () => {
  const [first] = renderBoard(2, '/?layout=board&mine=0')
  const release = holdMove(() => HttpResponse.json({ message: 'fail' }, { status: 503 }))
  const { detail, action } = await openMove(first)
  fireEvent.click(action)

  const pending = within(await screen.findByRole('region', { name: '면접 1명' })).getByRole(
    'button',
    { name: new RegExp(`상세 보기: ${first.name}`) },
  )
  expect(pending.closest('li')).toHaveAttribute('aria-busy', 'true')
  expect(column('서류검토 1명')).toBeInTheDocument()

  release()
  expect(await screen.findByText(/이전 상태로 복원했습니다/)).toBeInTheDocument()
  await waitFor(() => expect(column('서류검토 2명')).toBeInTheDocument())
  expect(column('면접 0명')).toBeInTheDocument()
  const back = within(column('서류검토 2명'))
    .getByRole('button', { name: new RegExp(`상세 보기: ${first.name}`) })
    .closest('li')!
  expect(back).toHaveAttribute('aria-busy', 'false')
  // The panel is back on the first stage and can retry the same move.
  expect(within(detail).getByRole('button', { name: '이동' })).toBeEnabled()
  expect(within(detail).getByLabelText('이동할 단계')).toHaveValue('INTERVIEW')
  closeDetail(detail)
  await waitFor(() => expect(back.contains(document.activeElement)).toBe(true))
})

test('a card moves from its own form: the select takes focus, the save shows on the card, and focus follows it', async () => {
  const [first, second] = renderBoard(2)
  const release = holdMove(() => HttpResponse.json({ ...first, stage: 'INTERVIEW' }))
  await screen.findByRole('region', { name: '서류검토 2명' })
  const icon = moveIcon(first)
  icon.focus()
  fireEvent.click(icon)
  expect(icon).toHaveAttribute('aria-expanded', 'true')
  const select = screen.getByRole('combobox', { name: `${first.name} 이동할 단계` })
  expect(select).toHaveFocus()
  expect(select).toHaveValue('INTERVIEW')
  expect(
    within(select)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['면접', '불합격'])
  // Only one card has its form open.
  fireEvent.click(moveIcon(second))
  expect(screen.queryByRole('combobox', { name: `${first.name} 이동할 단계` })).toBeNull()
  fireEvent.click(moveIcon(first))
  fireEvent.click(screen.getByRole('button', { name: '이동' }))

  const moved = within(await screen.findByRole('region', { name: '면접 1명' }))
    .getByRole('button', { name: new RegExp(`상세 보기: ${first.name}`) })
    .closest('li')!
  // The save shows as text in the band's place, not as a dimmed card.
  expect(moved).toHaveAttribute('aria-busy', 'true')
  expect(moved).toHaveTextContent('저장 중')
  expect(moved).not.toHaveTextContent('전형 진행 검토')
  expect(moveIcon(first)).toBeDisabled()
  expect(screen.queryByRole('combobox', { name: `${first.name} 이동할 단계` })).toBeNull()
  // The same pending guard as the panel: the request went out once.
  expect(release.requests).toEqual([first.id])
  const other = card(second).closest('li')!
  expect(other).toHaveAttribute('aria-busy', 'false')
  expect(other).not.toHaveTextContent('저장 중')

  release()
  await screen.findByText(/님을 .+으로 이동했습니다\./)
  const settled = within(column('면접 1명'))
    .getByRole('button', { name: new RegExp(`상세 보기: ${first.name}`) })
    .closest('li')!
  expect(settled).toHaveAttribute('aria-busy', 'false')
  expect(settled).not.toHaveTextContent('저장 중')
  expect(column('서류검토 1명')).toContainElement(card(second))
  expect(settled.contains(document.activeElement)).toBe(true)
})

test('a failed card move puts only that card back and leaves the other one as it was', async () => {
  const [first, second] = renderBoard(2)
  const release = holdMove(() => HttpResponse.json({ message: 'fail' }, { status: 503 }))
  await screen.findByRole('region', { name: '서류검토 2명' })
  const before = card(second).closest('li')!.textContent
  fireEvent.click(moveIcon(first))
  fireEvent.click(screen.getByRole('button', { name: '이동' }))
  expect(
    within(await screen.findByRole('region', { name: '면접 1명' })).getByRole('button', {
      name: new RegExp(`상세 보기: ${first.name}`),
    }),
  ).toBeInTheDocument()

  release()
  expect(await screen.findByText(/이전 상태로 복원했습니다/)).toHaveTextContent(first.name)
  await waitFor(() => expect(column('서류검토 2명')).toBeInTheDocument())
  expect(column('면접 0명')).toBeInTheDocument()
  const back = card(first).closest('li')!
  expect(back).toHaveAttribute('aria-busy', 'false')
  expect(back).toHaveTextContent('전형 진행 검토')
  expect(card(second).closest('li')!.textContent).toBe(before)
  // The card can be moved again.
  expect(moveIcon(first)).toBeEnabled()
})

test('Escape and 취소 close the card form and return focus to its icon; a rejection asks first', async () => {
  const [first] = renderBoard(2)
  const release = holdMove(() => HttpResponse.json({ ...first, stage: 'REJECTED' }))
  await screen.findByRole('region', { name: '서류검토 2명' })
  const icon = moveIcon(first)
  const select = () => screen.queryByRole('combobox', { name: `${first.name} 이동할 단계` })

  fireEvent.click(icon)
  fireEvent.keyDown(select()!, { key: 'Escape' })
  expect(select()).toBeNull()
  expect(icon).toHaveFocus()
  expect(icon).toHaveAttribute('aria-expanded', 'false')

  fireEvent.click(icon)
  fireEvent.click(screen.getByRole('button', { name: '취소' }))
  expect(select()).toBeNull()
  expect(icon).toHaveFocus()

  // The same confirmation rule as the panel: a rejection goes through the dialog.
  fireEvent.click(icon)
  fireEvent.change(select()!, { target: { value: 'REJECTED' } })
  fireEvent.click(screen.getByRole('button', { name: '이동' }))
  const dialog = screen.getByRole('dialog', { name: '단계 변경 확인' })
  expect(dialog).toHaveTextContent(`${first.name}님을 서류검토에서 불합격으로 변경할까요?`)
  expect(release.requests).toEqual([])
  fireEvent.click(within(dialog).getByRole('button', { name: '취소' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(release.requests).toEqual([])
  expect(column('서류검토 2명')).toBeInTheDocument()
  expect(icon).toHaveFocus()
})

test('keeps the board layout when browser back closes the detail panel', async () => {
  const [first] = renderBoard(2, '/?layout=board&mine=0')
  fireEvent.click(
    await screen.findByRole('button', { name: new RegExp(`지원자 상세 보기: ${first.name}`) }),
  )
  expect(new URLSearchParams(window.location.search).get('applicant')).toBe(first.id)
  expect(screen.getByRole('dialog', { name: new RegExp(first.name) })).toBeInTheDocument()
  const popped = new Promise((resolve) =>
    window.addEventListener('popstate', resolve, { once: true }),
  )
  window.history.back()
  await popped
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(window.location.search).toBe('?layout=board&mine=0')
  expect(column('서류검토 2명')).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
})

test('applies the name search to board cards', async () => {
  const [first, second] = renderBoard(2, '/?layout=board&mine=0')
  await screen.findByRole('region', { name: '서류검토 2명' })
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: second.name } })
  expect(column('서류검토 1명')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: new RegExp(`상세 보기: ${first.name}`) })).toBeNull()
  expect(
    screen.getByRole('button', { name: new RegExp(`상세 보기: ${second.name}`) }),
  ).toBeVisible()
})

test('a column shows six cards, most urgent first, and six more on demand with focus on the first new one', async () => {
  const applicants = renderBoard(20)
  const todo = await screen.findByRole('region', { name: '서류검토 20명' })
  const cards = () => within(todo).getAllByRole('listitem')
  const order = sortByUrgency(applicants).map(({ id }) => id)
  expect(cards().map((item) => item.dataset.applicantId)).toEqual(order.slice(0, 6))
  const more = within(todo).getByRole('button', { name: '서류검토 지원자 6명 더 보기' })
  expect(more).toHaveTextContent('+14')
  fireEvent.click(more)
  expect(cards().map((item) => item.dataset.applicantId)).toEqual(order.slice(0, 12))
  expect(within(cards()[6]).getByRole('button', { name: /상세 보기/ })).toHaveFocus()
  fireEvent.click(within(todo).getByRole('button', { name: '서류검토 지원자 6명 더 보기' }))
  // The last step names what is left.
  const last = within(todo).getByRole('button', { name: '서류검토 지원자 2명 더 보기' })
  expect(last).toHaveTextContent('+2')
  fireEvent.click(last)
  expect(cards()).toHaveLength(20)
  expect(within(todo).queryByRole('button', { name: /더 보기/ })).not.toBeInTheDocument()
})

test('an ended column unfolds on click with a fold button, and folds back with focus kept', async () => {
  const applicants = renderBoard(5, '/?mine=0', 'REJECTED')
  const fold = await screen.findByRole('button', { name: '불합격 5명' })
  expect(fold).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('button', { name: /지원자 상세 보기:/ })).toBeNull()
  fireEvent.click(fold)
  const ended = screen.getByRole('region', { name: '불합격 5명' })
  expect(
    within(ended)
      .getAllByRole('button', { name: /지원자 상세 보기:/ })
      .map((item) => item.closest('li')!.dataset.applicantId)
      .sort(),
  ).toEqual(applicants.map(({ id }) => id).sort())
  // An ended applicant has no status band and no move button.
  expect(within(ended).queryByRole('button', { name: /단계 이동/ })).toBeNull()
  const close = within(ended).getByRole('button', { name: '불합격 접기' })
  expect(close).toHaveAttribute('aria-expanded', 'true')
  expect(close).toHaveFocus()
  fireEvent.click(close)
  expect(screen.queryByRole('region', { name: '불합격 5명' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: '불합격 5명' })).toHaveFocus()
})

test('종료 포함 and a matching name search open the ended columns by themselves', async () => {
  const [first] = renderBoard(5, '/?mine=0', 'REJECTED')
  await screen.findByRole('button', { name: '불합격 5명' })
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: first.name } })
  const matches = within(screen.getByRole('region', { name: /^불합격 \d명$/ })).getAllByRole(
    'button',
    { name: /지원자 상세 보기:/ },
  )
  expect(matches.length).toBeGreaterThan(0)
  // Opened by the search, so there is nothing to fold; the column without a match stays folded.
  expect(screen.queryByRole('button', { name: '불합격 접기' })).toBeNull()
  expect(screen.getByRole('button', { name: '최종합격 0명' })).toHaveAttribute(
    'aria-expanded',
    'false',
  )
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: '' } })
  expect(screen.getByRole('button', { name: '불합격 5명' })).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: '필터' }))
  fireEvent.click(screen.getByRole('checkbox', { name: '종료 포함' }))
  expect(window.location.search).toBe('?mine=0&closed=1')
  expect(screen.getByRole('region', { name: '불합격 5명' })).toBeInTheDocument()
  expect(screen.getByRole('region', { name: '최종합격 0명' })).toBeInTheDocument()
})

test('a position cell filters the board, shows the hired count of its goal, and an old role link opens it', async () => {
  const applicants = renderBoard(12, '/?mine=0&role=Frontend%20Developer')
  // Every sixth seed applicant is on the frontend position; hire one of them.
  const frontend = applicants.filter(({ positionId }) => positionId === 'position-frontend')
  expect(frontend).toHaveLength(2)
  await screen.findByRole('region', { name: '서류검토 2명' })
  const strip = screen.getByRole('group', { name: '포지션' })
  const cell = within(strip).getByRole('button', { name: /프론트엔드 개발자/ })
  // The old English role name stands for the one position of that role.
  expect(cell).toHaveAttribute('aria-pressed', 'true')
  expect(cell).toHaveAccessibleName('프론트엔드 개발자 웹플랫폼팀 합격 0/3')
  // With a position picked the card shows the years of experience instead of repeating it.
  expect(card(frontend[0]).closest('li')).toHaveTextContent(`경력 ${frontend[0].experienceYears}년`)
  expect(card(frontend[0]).closest('li')).not.toHaveTextContent('프론트엔드 개발자')
  // Only positions still hiring have a cell.
  expect(
    within(strip)
      .getAllByRole('button')
      .map((item) => item.textContent),
  ).toEqual([
    '전체 포지션 진행 12',
    '프론트엔드 개발자 웹플랫폼팀 합격 0/3',
    '백엔드 개발자 플랫폼팀 합격 0/2',
    '프로덕트 디자이너 디자인팀 합격 0/1',
    '데이터 분석가 데이터팀 합격 0/1',
  ])

  const all = within(strip).getByRole('button', { name: /전체 포지션/ })
  fireEvent.click(all)
  expect(all).toHaveAttribute('aria-pressed', 'true')
  expect(window.location.search).toBe('?mine=0')
  expect(column('서류검토 12명')).toBeInTheDocument()
  fireEvent.click(within(strip).getByRole('button', { name: /백엔드 개발자/ }))
  expect(window.location.search).toBe('?position=position-backend&mine=0')
  expect(column('서류검토 2명')).toBeInTheDocument()
})

test('합격 n/m counts the applicants of the position who are in the hired stage', async () => {
  window.history.replaceState(null, '', '/?mine=0')
  const applicants = createSeedApplicants(12).map((item, index) => ({
    ...item,
    ...OPEN,
    stage: (index === 0 || index === 6 ? 'HIRED' : 'DOCUMENT_REVIEW') as ApplicantStage,
  }))
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  saveApplicants(applicants)
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json(applicants)),
    http.get('*/api/positions', () => HttpResponse.json(SEED_POSITIONS)),
  )
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  const strip = await screen.findByRole('group', { name: '포지션' })
  await waitFor(() =>
    expect(within(strip).getByRole('button', { name: /프론트엔드 개발자/ })).toHaveTextContent(
      '합격 2/3',
    ),
  )
  expect(within(strip).getByRole('button', { name: /백엔드 개발자/ })).toHaveTextContent('합격 0/2')
  expect(within(strip).getByRole('button', { name: /전체 포지션/ })).toHaveTextContent('진행 10')
  expect(screen.getByRole('button', { name: '최종합격 2명' })).toBeInTheDocument()
})

test('below 760px the position is a select and the stages are tabs over one column of cards', async () => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  })
  const applicants = renderBoard(8, '/?mine=0&layout=table')
  const tabs = await screen.findByRole('group', { name: '단계' })
  await waitFor(() => expect(within(tabs).getByRole('button', { name: '서류검토 8' })).toBeTruthy())
  expect(
    within(tabs)
      .getAllByRole('button')
      .map((item) => item.textContent!.trim()),
  ).toEqual(['서류검토 8', '면접 0', '처우협의 0', '최종합격 0', '불합격 0'])
  expect(within(tabs).getByRole('button', { name: '서류검토 8' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  // No strip, no view switch and no table: the list address shows the same stage view.
  expect(screen.queryByRole('group', { name: '포지션' })).not.toBeInTheDocument()
  expect(screen.queryByRole('group', { name: '보기 방식' })).not.toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  const position = screen.getByRole('combobox', { name: '포지션' })
  expect(
    within(position)
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual([
    '전체 포지션',
    '프론트엔드 개발자 · 웹플랫폼팀 · 합격 0/3',
    '백엔드 개발자 · 플랫폼팀 · 합격 0/2',
    '프로덕트 디자이너 · 디자인팀 · 합격 0/1',
    '데이터 분석가 · 데이터팀 · 합격 0/1',
  ])
  const stage = screen.getByRole('region', { name: '서류검토 8명' })
  expect(within(stage).getAllByRole('listitem')).toHaveLength(6)
  fireEvent.click(within(stage).getByRole('button', { name: '서류검토 지원자 2명 더 보기' }))
  expect(within(stage).getAllByRole('listitem')).toHaveLength(8)
  expect(moveIcon(applicants[0])).toBeInTheDocument()

  fireEvent.click(within(tabs).getByRole('button', { name: '면접 0' }))
  expect(within(screen.getByRole('region', { name: '면접 0명' })).getByText('없음')).toBeVisible()
  fireEvent.change(position, { target: { value: 'position-backend' } })
  expect(window.location.search).toBe('?layout=table&position=position-backend&mine=0')
})

test('PR #40 R2: below 760px a name search with no match in the chosen stage shows the first stage that has one', async () => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  })
  const [first, , third, , , rejected] = renderBoard(6, '/?mine=0', (index) =>
    index === 5 ? 'REJECTED' : 'DOCUMENT_REVIEW',
  )
  const tabs = await screen.findByRole('group', { name: '단계' })
  await waitFor(() => expect(within(tabs).getByRole('button', { name: '서류검토 5' })).toBeTruthy())
  const pressed = () =>
    within(tabs)
      .getAllByRole('button', { pressed: true })
      .map((item) => item.textContent!.trim())
  const search = (value: string) =>
    fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value } })
  expect(pressed()).toEqual(['서류검토 5'])

  // The reviewer's case: the only match is in a stage the user did not choose.
  search(rejected.name)
  expect(
    within(tabs)
      .getAllByRole('button')
      .map((item) => item.textContent!.trim()),
  ).toEqual(['서류검토 0', '면접 0', '처우협의 0', '최종합격 0', '불합격 1'])
  expect(pressed()).toEqual(['불합격 1'])
  expect(
    within(screen.getByRole('region', { name: '불합격 1명' })).getByRole('button', {
      name: new RegExp(`지원자 상세 보기: ${rejected.name}`),
    }),
  ).toBeVisible()
  expect(screen.queryByText('없음')).not.toBeInTheDocument()

  // The chosen stage is back as soon as it has a match, and when the search is cleared.
  search(first.name)
  expect(pressed()).toEqual(['서류검토 1'])
  search(rejected.name)
  expect(pressed()).toEqual(['불합격 1'])
  search('')
  expect(pressed()).toEqual(['서류검토 5'])

  // A chosen stage that has a match is kept even when an earlier stage has one too.
  fireEvent.click(within(tabs).getByRole('button', { name: '불합격 1' }))
  const shared = rejected.name.slice(-1)
  expect(third.name.endsWith(shared)).toBe(true)
  search(shared)
  expect(within(tabs).getByRole('button', { name: '서류검토 1' })).toBeInTheDocument()
  expect(pressed()).toEqual(['불합격 1'])

  // No match anywhere: the chosen stage says so.
  search('없는 이름')
  expect(pressed()).toEqual(['불합격 0'])
  expect(within(screen.getByRole('region', { name: '불합격 0명' })).getByText('없음')).toBeVisible()
})

test('issue #51 2: one on hold stays on the board, in the list and in the strip count; one who withdrew leaves the columns before a result until 종료 포함 or a name search asks', async () => {
  const [active, held, withdrawn] = renderBoard(
    3,
    '/?layout=board&mine=0',
    'DOCUMENT_REVIEW',
    (index) =>
      [
        {},
        { lifecycle: 'ON_HOLD' as const, lifecycleReason: '지원자 요청으로 2주 보류' },
        { lifecycle: 'WITHDRAWN' as const, lifecycleReason: '다른 회사 입사 결정' },
      ][index]!,
  )
  const gone = () =>
    screen.queryByRole('button', { name: new RegExp(`상세 보기: ${withdrawn.name}`) })
  await screen.findByRole('region', { name: '서류검토 2명' })
  expect(card(active)).toBeVisible()
  expect(card(held)).toBeVisible()
  expect(gone()).toBeNull()
  expect(
    within(screen.getByRole('group', { name: '포지션' })).getByRole('button', {
      name: /^전체 포지션/,
    }),
  ).toHaveTextContent('진행 2')

  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: withdrawn.name } })
  expect(within(column('서류검토 1명')).getByRole('button', { name: /상세 보기/ })).toBe(
    card(withdrawn),
  )
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: '' } })
  expect(column('서류검토 2명')).toBeInTheDocument()

  fireEvent.click(screen.getByRole('button', { name: '필터' }))
  fireEvent.click(screen.getByRole('checkbox', { name: '종료 포함' }))
  expect(within(column('서류검토 3명')).getAllByRole('button', { name: /상세 보기/ })).toContain(
    card(withdrawn),
  )
  fireEvent.click(screen.getByRole('checkbox', { name: '종료 포함' }))
  expect(column('서류검토 2명')).toBeInTheDocument()

  // The list has the same two by default.
  fireEvent.click(
    within(screen.getByRole('group', { name: '보기 방식' })).getByRole('button', { name: '목록' }),
  )
  const table = await screen.findByRole('table', { name: '지원자 목록' })
  expect(
    [...table.querySelectorAll('[data-applicant-id]')]
      .map((row) => row.getAttribute('data-applicant-id'))
      .sort(),
  ).toEqual([active.id, held.id].sort())
})

test('issue #51 5-9: with a position picked, a card says nothing of experience the applicant was never asked for', async () => {
  // A new intake is stored with 0 years: its form has no such field.
  const applicants = renderBoard(
    12,
    '/?mine=0&role=Frontend%20Developer',
    'DOCUMENT_REVIEW',
    (index) => (index === 0 ? { experienceYears: 0 } : {}),
  )
  const [asked, other] = applicants.filter(({ positionId }) => positionId === 'position-frontend')
  await screen.findByRole('region', { name: '서류검토 2명' })
  const text = (applicant: Applicant) => card(applicant).closest('li')
  expect(text(asked)).not.toHaveTextContent('경력')
  // The rest of the card is as it was.
  expect(text(asked)).toHaveTextContent(`${shortDate(asked.appliedAt)} 지원`)
  expect(text(other)).toHaveTextContent(`경력 ${other.experienceYears}년`)
})
