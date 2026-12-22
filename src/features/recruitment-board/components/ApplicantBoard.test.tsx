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
import type { ApplicantStage } from '../model/applicant.types'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }

const renderBoard = (count = 2, url = '/', stage: ApplicantStage = 'DOCUMENT_REVIEW') => {
  window.history.replaceState(null, '', url)
  const applicants = createSeedApplicants(count).map((item, index) => ({
    ...item,
    stage,
    appliedAt: `2026-09-0${index + 1}`,
    // A submitted screening review lets the move go through without a confirmation dialog.
    evaluations: [
      {
        ...item.evaluations![0],
        type: 'SCREEN' as const,
        status: 'SUBMITTED' as const,
        score: 80,
        comment: '검증된 평가',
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

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
  toast.dismiss()
  resetMockApiTestConfig()
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})

test('opens on the board with five columns of one-button cards and switches to the list', async () => {
  const [first] = renderBoard()
  await screen.findByRole('region', { name: '서류검토 2명' })
  const toggle = screen.getByRole('group', { name: '보기 방식' })
  expect(within(toggle).getByRole('button', { name: '보드' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(window.location.search).toBe('')
  ;['서류검토 2명', '면접 0명', '처우협의 0명', '최종합격 0명', '불합격 0명'].forEach((name) =>
    expect(column(name)).toBeInTheDocument(),
  )
  const card = within(column('서류검토 2명'))
    .getByRole('button', { name: new RegExp(`지원자 상세 보기: ${first.name}`) })
    .closest('li')!
  // A card is the name, 직무 · 담당 and the next action, as one button: no badge, move button or menu.
  expect(card.textContent).toMatch(
    new RegExp(`^${first.name}${first.role} · ${first.owner}전형 진행 검토( · .+)?$`),
  )
  expect(within(card).getAllByRole('button')).toHaveLength(1)
  expect(card).not.toHaveTextContent('서류검토')
  expect(within(column('면접 0명')).getByText('지원자 없음')).toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: '단계별 지원자 필터' })).not.toBeInTheDocument()

  fireEvent.click(within(toggle).getByRole('button', { name: '목록' }))
  expect(await screen.findByRole('table', { name: '지원자 목록' })).toBeInTheDocument()
  expect(window.location.search).toBe('?layout=table')
  expect(screen.queryByRole('region', { name: '서류검토 2명' })).not.toBeInTheDocument()
})

test('starts on the board when the URL has layout=board and opens the detail panel', async () => {
  const [first] = renderBoard(2, '/?layout=board')
  fireEvent.click(
    await screen.findByRole('button', { name: new RegExp(`지원자 상세 보기: ${first.name}`) }),
  )
  expect(screen.getByRole('dialog', { name: new RegExp(first.name) })).toBeInTheDocument()
})

const holdMove = (respond: (applicantId: string) => Response) => {
  let release!: () => void
  const held = new Promise<void>((resolve) => (release = resolve))
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', async ({ params }) => {
      await held
      return respond(String(params.applicantId))
    }),
  )
  return release
}
// The card has no move button: the move starts from the detail panel the card opens.
const openMove = async (applicant: { name: string }) => {
  const card = await screen.findByRole('button', {
    name: new RegExp(`지원자 상세 보기: ${applicant.name}`),
  })
  card.focus()
  fireEvent.click(card)
  const detail = screen.getByRole('dialog', { name: new RegExp(applicant.name) })
  expect(within(detail).getByLabelText('이동할 단계')).toHaveValue('INTERVIEW')
  const action = within(detail).getByRole('button', { name: '이동' })
  action.focus()
  return { detail, action }
}
const closeDetail = (detail: HTMLElement) =>
  fireEvent.click(within(detail).getByRole('button', { name: '상세 패널 닫기' }))

test('moves a card optimistically from its detail, keeps it after success, and returns focus to it', async () => {
  const [first] = renderBoard(2, '/?layout=board')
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
  const moveRow = within(within(detail).getByRole('group', { name: '현재 채용 단계' }))
  expect(moveRow.getByRole('button', { name: '저장 중' })).toBeDisabled()
  expect(moveRow.getByLabelText('이동할 단계')).toBeDisabled()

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
  expect(scrollIntoView.mock.contexts).toContain(within(settled).getByRole('button'))
  expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' })
})

test('returns the same card to its column with a failure alert when the move fails, and focus on close', async () => {
  const [first] = renderBoard(2, '/?layout=board')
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

test('keeps the board layout when browser back closes the detail panel', async () => {
  const [first] = renderBoard(2, '/?layout=board')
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
  expect(window.location.search).toBe('?layout=board')
  expect(column('서류검토 2명')).toBeInTheDocument()
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
})

test('applies the name search to board cards', async () => {
  const [first, second] = renderBoard(2, '/?layout=board')
  await screen.findByRole('region', { name: '서류검토 2명' })
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: second.name } })
  expect(column('서류검토 1명')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: new RegExp(`상세 보기: ${first.name}`) })).toBeNull()
  expect(
    screen.getByRole('button', { name: new RegExp(`상세 보기: ${second.name}`) }),
  ).toBeVisible()
})

test('draws 50 cards per column and loads 50 more on demand', async () => {
  renderBoard(120, '/?layout=board')
  const todo = await screen.findByRole('region', { name: '서류검토 120명' })
  expect(within(todo).getAllByRole('listitem')).toHaveLength(51)
  fireEvent.click(within(todo).getByRole('button', { name: '더 보기' }))
  expect(within(todo).getAllByRole('listitem')).toHaveLength(101)
})

test('an ended column shows name and role only, three cards first, and opens the rest on request', async () => {
  const applicants = renderBoard(5, '/', 'REJECTED')
  const ended = await screen.findByRole('region', { name: '불합격 5명' })
  const cards = () => within(ended).getAllByRole('button', { name: /지원자 상세 보기:/ })
  expect(cards()).toHaveLength(3)
  fireEvent.click(within(ended).getByRole('button', { name: '2명 더 보기' }))
  expect(cards()).toHaveLength(5)
  expect(within(ended).queryByRole('button', { name: /더 보기/ })).not.toBeInTheDocument()
  expect(
    cards()
      .map((card) => card.textContent)
      .sort(),
  ).toEqual(applicants.map(({ name, role }) => `${name}${role}`).sort())
})

test('a long ended column names only what the next click opens, then pages by 50', async () => {
  renderBoard(120, '/', 'REJECTED')
  const ended = await screen.findByRole('region', { name: '불합격 120명' })
  const cards = () => within(ended).getAllByRole('button', { name: /지원자 상세 보기:/ })
  expect(cards()).toHaveLength(3)
  fireEvent.click(within(ended).getByRole('button', { name: '47명 더 보기' }))
  expect(cards()).toHaveLength(50)
  fireEvent.click(within(ended).getByRole('button', { name: '더 보기' }))
  expect(cards()).toHaveLength(100)
})
