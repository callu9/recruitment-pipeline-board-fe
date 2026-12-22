if (!HTMLDialogElement.prototype.show)
  HTMLDialogElement.prototype.show = function () {
    this.open = true
  }
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { afterEach, expect, test } from 'vitest'
import App from '../../../App'
import { resetMockApiTestConfig, setMockApiTestConfig } from '../../../mocks/mockConfig'
import { saveApplicants } from '../../../mocks/mockDb'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'
import { server } from '../../../test/server'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }

const renderBoard = (count = 2, url = '/') => {
  window.history.replaceState(null, '', url)
  const applicants = createSeedApplicants(count).map((item, index) => ({
    ...item,
    stage: 'DOCUMENT_REVIEW' as const,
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
  toast.dismiss()
  resetMockApiTestConfig()
  localStorage.clear()
  sessionStorage.clear()
  window.history.replaceState(null, '', '/')
})

test('switches to the board and shows five columns with applicant cards', async () => {
  const [first] = renderBoard()
  await screen.findByRole('table', { name: '지원자 목록' })
  const toggle = screen.getByRole('group', { name: '보기 방식' })
  expect(within(toggle).getByRole('button', { name: '표' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(within(toggle).getByRole('button', { name: '보드' }))

  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  expect(window.location.search).toBe('?layout=board')
  ;['서류검토 2명', '면접 0명', '처우협의 0명', '최종합격 0명', '불합격 0명'].forEach((name) =>
    expect(column(name)).toBeInTheDocument(),
  )
  const card = within(column('서류검토 2명'))
    .getByRole('button', { name: new RegExp(`지원자 상세 보기: ${first.name}`) })
    .closest('li')!
  expect(card).toHaveTextContent(first.name)
  expect(card).toHaveTextContent(first.role)
  expect(card).toHaveTextContent('지원 2026.09.01')
  expect(card).toHaveTextContent('서류검토')
  expect(within(column('면접 0명')).getByText('지원자 없음')).toBeInTheDocument()
  expect(screen.queryByRole('navigation', { name: '단계별 지원자 필터' })).not.toBeInTheDocument()
})

test('starts on the board when the URL has layout=board and opens the detail panel', async () => {
  const [first] = renderBoard(2, '/?layout=board')
  fireEvent.click(
    await screen.findByRole('button', { name: new RegExp(`지원자 상세 보기: ${first.name}`) }),
  )
  expect(screen.getByRole('dialog', { name: new RegExp(first.name) })).toBeInTheDocument()
})

test('moves a card to the next column and updates the counts', async () => {
  const [first] = renderBoard(2, '/?layout=board')
  fireEvent.click(
    await screen.findByRole('button', { name: `면접 집행 · ${first.name} · ${first.id}` }),
  )
  await screen.findByText(/님을 .+으로 이동했습니다\./)
  expect(column('서류검토 1명')).toBeInTheDocument()
  expect(
    within(column('면접 1명')).getByRole('button', {
      name: new RegExp(`상세 보기: ${first.name}`),
    }),
  ).toBeInTheDocument()
})

test('returns the card to its column and shows the failure alert when the move fails', async () => {
  const [first] = renderBoard(2, '/?layout=board')
  server.use(
    http.patch('*/api/applicants/:applicantId/stage', () =>
      HttpResponse.json({ message: 'fail' }, { status: 503 }),
    ),
  )
  fireEvent.click(
    await screen.findByRole('button', { name: `면접 집행 · ${first.name} · ${first.id}` }),
  )
  expect(await screen.findByText(/이전 상태로 복원했습니다/)).toBeInTheDocument()
  await waitFor(() => expect(column('서류검토 2명')).toBeInTheDocument())
  expect(column('면접 0명')).toBeInTheDocument()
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
