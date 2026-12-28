import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { PositionPanel, RecruitmentManagement } from './RecruitmentManagement'
import { positionsQueryKey } from '../api/usePositionsQuery'
import type { Position } from '../model/applicant.types'
import { getLocalDateString } from '../model/stages'
import { resetMockApiTestConfig, setMockApiTestConfig } from '../../../mocks/mockConfig'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
afterEach(() => {
  resetMockApiTestConfig()
  sessionStorage.clear()
  localStorage.clear()
})
const [first, second] = SEED_POSITIONS as [Position, Position]
const draftKey = (id = '') => `recruitment-operation-draft:v3:position:${id}:포지션`
const cached = () => {
  const client = new QueryClient()
  client.setQueryData(positionsQueryKey, SEED_POSITIONS)
  return client
}
const stored = (client: QueryClient) => client.getQueryData<Position[]>(positionsQueryKey) ?? []
/** The panel of a position, or of a new one, as the positions tab opens it. */
const openPanel = (client: QueryClient, position?: Position) => {
  const onClose = vi.fn()
  const view = render(
    <QueryClientProvider client={client}>
      <PositionPanel position={position} onClose={onClose} />
    </QueryClientProvider>,
  )
  const dialog = screen.getByRole('dialog', { name: position?.title ?? '새 포지션' })
  return { ...view, onClose, dialog, form: within(dialog).getByRole('form', { name: '포지션' }) }
}
const change = (form: HTMLElement, label: string, value: string) =>
  fireEvent.change(within(form).getByLabelText(label), { target: { value } })
const pressed = (form: HTMLElement) =>
  within(within(form).getByRole('group', { name: '상태' }))
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent)

test('position panel: a new position starts from the defaults, is added with 등록 and closes its panel', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const client = cached()
  const { form, dialog, onClose } = openPanel(client)
  expect(within(dialog).getByRole('heading', { name: '새 포지션' })).toBeInTheDocument()
  expect(within(form).getByLabelText('포지션명')).toHaveFocus()
  expect(within(form).getByLabelText('목표 인원')).toHaveValue(1)
  expect(within(form).getByLabelText('마감일')).toHaveValue(getLocalDateString())
  expect(within(form).getByLabelText('면접 회차')).toHaveValue(1)
  expect(pressed(form)).toEqual(['채용 중'])
  // No record to pick and no help text: the panel is the position.
  expect(within(form).queryByLabelText('편집할 포지션')).not.toBeInTheDocument()
  expect(within(form).queryByText(/신규 접수를 막습니다/)).not.toBeInTheDocument()
  change(form, '포지션명', '보안 엔지니어')
  change(form, '팀', '보안팀')
  change(form, '필수 요건', '침해 대응\n\n클라우드 보안')
  fireEvent.click(within(form).getByRole('button', { name: '등록' }))
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  expect(stored(client).find(({ title }) => title === '보안 엔지니어')).toMatchObject({
    department: '보안팀',
    status: 'OPEN',
    requiredCount: 1,
    requirements: { must: ['침해 대응', '클라우드 보안'], nice: [] },
  })
  expect(stored(client)).toHaveLength(SEED_POSITIONS.length + 1)
  // The next new position starts empty.
  expect(sessionStorage.getItem(draftKey())).toBeNull()
})
test('PR review P2: creating a position before the list loaded does not cache a partial list', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const client = new QueryClient()
  const { form, onClose } = openPanel(client)
  change(form, '포지션명', '새 포지션')
  change(form, '팀', '플랫폼')
  fireEvent.submit(form)
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(client.getQueryData(positionsQueryKey)).toBeUndefined()
})
test('position panel: a position opens with its stored fields, one requirement per line, and 저장 changes that position', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  const client = cached()
  const { form, dialog, onClose } = openPanel(client, first)
  expect(within(dialog).getByRole('heading', { name: first.title })).toBeInTheDocument()
  expect(within(form).getByLabelText('포지션명')).toHaveValue(first.title)
  expect(within(form).getByLabelText('팀')).toHaveValue(first.department)
  expect(within(form).getByLabelText('직무')).toHaveValue(first.role)
  expect(within(form).getByLabelText('필수 요건')).toHaveValue(first.requirements!.must.join('\n'))
  expect(within(form).getByLabelText('우대 요건')).toHaveValue(first.requirements!.nice.join('\n'))
  change(form, '필수 요건', ' 문제 해결\n\n협업\n문제 해결 ')
  change(form, '우대 요건', '협업\n멘토링')
  fireEvent.click(within(form).getByRole('button', { name: '일시 중지' }))
  expect(pressed(form)).toEqual(['일시 중지'])
  fireEvent.click(within(form).getByRole('button', { name: '저장' }))
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  // Blank lines and repeats are dropped, and a name in both lists stays a must.
  expect(stored(client).find(({ id }) => id === first.id)).toMatchObject({
    title: first.title,
    status: 'PAUSED',
    requirements: { must: ['문제 해결', '협업'], nice: ['멘토링'] },
  })
  expect(stored(client)).toHaveLength(SEED_POSITIONS.length)
})
test('position panel: a position saved before its optional fields existed opens with the defaults of a new one', () => {
  const old = { ...first, requirements: undefined, requiredInterviewRounds: undefined }
  const { form } = openPanel(cached(), old)
  expect(within(form).getByLabelText('면접 회차')).toHaveValue(1)
  expect(within(form).getByLabelText('필수 요건')).toHaveValue('')
  expect(within(form).getByLabelText('과제')).toHaveValue(first.assignment ?? '')
})
test('position panel: a failed save keeps what was typed and says so, and saving again succeeds', async () => {
  setMockApiTestConfig({ delayMs: 0, failureRate: 1 })
  const client = cached()
  const { form, onClose } = openPanel(client, first)
  change(form, '팀', '프론트엔드 챕터')
  fireEvent.click(within(form).getByRole('button', { name: '저장' }))
  expect(await within(form).findByRole('alert')).toHaveTextContent('포지션을 저장하지 못했습니다.')
  expect(within(form).getByLabelText('팀')).toHaveValue('프론트엔드 챕터')
  expect(onClose).not.toHaveBeenCalled()
  expect(stored(client).find(({ id }) => id === first.id)?.department).toBe(first.department)
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  fireEvent.click(within(form).getByRole('button', { name: '저장' }))
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  expect(stored(client).find(({ id }) => id === first.id)?.department).toBe('프론트엔드 챕터')
  expect(within(form).queryByRole('alert')).not.toBeInTheDocument()
})
test('position panel: a save keeps the form locked against a second one, and a required field left empty is not sent', async () => {
  setMockApiTestConfig({ delayMs: 100, failureRate: 0 })
  const client = cached()
  const posts = vi.spyOn(globalThis, 'fetch')
  try {
    const { form, onClose } = openPanel(client, first)
    // The mock API refuses a position without a team, in the field's new name.
    change(form, '팀', ' ')
    fireEvent.submit(form)
    expect(await within(form).findByRole('alert')).toHaveTextContent('팀을 입력해 주세요.')
    change(form, '팀', '웹플랫폼팀')
    posts.mockClear()
    fireEvent.submit(form)
    await waitFor(() =>
      expect(within(form).getByRole('button', { name: '저장 중' })).toBeDisabled(),
    )
    fireEvent.submit(form)
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
    expect(posts.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
  } finally {
    posts.mockRestore()
  }
})
test('position panel: a panel closed while it saves still saves, and one opened again meanwhile waits and closes with the result', async () => {
  setMockApiTestConfig({ delayMs: 200, failureRate: 0 })
  const client = cached()
  const closed = openPanel(client)
  change(closed.form, '포지션명', '배경 저장 포지션')
  change(closed.form, '팀', '플랫폼')
  change(closed.form, 'JD', '보존할 JD')
  fireEvent.submit(closed.form)
  // Closed before the response: the dialog is gone with its form.
  closed.unmount()
  const reopened = openPanel(client)
  expect(within(reopened.form).getByRole('button', { name: '저장 중' })).toBeDisabled()
  await waitFor(() => expect(reopened.onClose).toHaveBeenCalledTimes(1))
  expect(stored(client).find(({ title }) => title === '배경 저장 포지션')).toMatchObject({
    department: '플랫폼',
    description: '보존할 JD',
  })
  expect(closed.onClose).not.toHaveBeenCalled()
  expect(sessionStorage.getItem(draftKey())).toBeNull()
})
test('position panel: a late save of one position leaves the panel of another open', async () => {
  setMockApiTestConfig({ delayMs: 200, failureRate: 0 })
  const client = cached()
  const saved = openPanel(client, first)
  change(saved.form, '팀', '늦은 저장')
  fireEvent.submit(saved.form)
  saved.unmount()
  const other = openPanel(client, second)
  await waitFor(() =>
    expect(stored(client).find(({ id }) => id === first.id)?.department).toBe('늦은 저장'),
  )
  await waitFor(() =>
    expect(within(other.form).getByRole('button', { name: '저장' })).toBeEnabled(),
  )
  expect(other.onClose).not.toHaveBeenCalled()
  expect(within(other.form).getByLabelText('팀')).toHaveValue(second.department)
})
test('position panel: each position keeps its own draft, and so does a new one', () => {
  const client = cached()
  const a = openPanel(client, first)
  change(a.form, '팀', '첫째의 초안')
  fireEvent.click(within(a.form).getByRole('button', { name: '마감' }))
  expect(JSON.parse(sessionStorage.getItem(draftKey(first.id))!)).toEqual({
    department: '첫째의 초안',
    status: 'CLOSED',
  })
  a.unmount()
  // The other position opens with its own stored fields.
  const b = openPanel(client, second)
  expect(within(b.form).getByLabelText('팀')).toHaveValue(second.department)
  expect(pressed(b.form)).toEqual(['채용 중'])
  change(b.form, '팀', '둘째의 초안')
  b.unmount()
  const added = openPanel(client)
  expect(within(added.form).getByLabelText('팀')).toHaveValue('')
  change(added.form, '포지션명', '새 초안')
  added.unmount()
  // Each comes back as it was left: the typed fields from the draft, the rest from the stored position.
  const again = openPanel(client, first)
  expect(within(again.form).getByLabelText('팀')).toHaveValue('첫째의 초안')
  expect(within(again.form).getByLabelText('포지션명')).toHaveValue(first.title)
  expect(pressed(again.form)).toEqual(['마감'])
  again.unmount()
  expect(within(openPanel(client, second).form).getByLabelText('팀')).toHaveValue('둘째의 초안')
  expect(within(openPanel(client).form).getByLabelText('포지션명')).toHaveValue('새 초안')
})
test('position panel: 닫기 and Escape close it, asking first only when the draft could not be kept', () => {
  const { form, dialog, onClose } = openPanel(cached(), first)
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  try {
    change(form, '팀', '유실 금지')
    expect(within(form).getByRole('alert')).toHaveTextContent('임시 저장에 실패했습니다.')
    fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }))
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(confirm).toHaveBeenLastCalledWith(
      '작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?',
    )
    expect(onClose).not.toHaveBeenCalled()
    confirm.mockReturnValue(true)
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})
test('position panel: with the draft kept, 닫기 closes without a question', () => {
  const { form, dialog, onClose } = openPanel(cached(), first)
  const confirm = vi.spyOn(window, 'confirm')
  try {
    change(form, '팀', '초안으로 남는 값')
    fireEvent.click(within(dialog).getByRole('button', { name: '닫기' }))
    expect(confirm).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalledTimes(1)
  } finally {
    confirm.mockRestore()
  }
})
test('Form sync R10: an intake draft keeps its position until the position list arrives', async () => {
  const key = 'recruitment-operation-draft:v3:intake:지원 접수'
  sessionStorage.setItem(
    key,
    JSON.stringify({ name: '초안 지원자', positionId: SEED_POSITIONS[0]!.id }),
  )
  const client = new QueryClient()
  const view = (positions: typeof SEED_POSITIONS) => (
    <QueryClientProvider client={client}>
      <RecruitmentManagement positions={positions} applicants={[]} actor="김하나" />
    </QueryClientProvider>
  )
  const { rerender } = render(view([]))
  const form = screen.getByRole('form', { name: '지원 접수' })
  fireEvent.change(within(form).getByLabelText('지원자 이메일'), {
    target: { value: 'draft@example.com' },
  })
  expect(JSON.parse(sessionStorage.getItem(key)!)).toMatchObject({
    positionId: SEED_POSITIONS[0]!.id,
    email: 'draft@example.com',
  })
  rerender(view(SEED_POSITIONS))
  await waitFor(() =>
    expect(within(form).getByLabelText('접수 포지션')).toHaveValue(SEED_POSITIONS[0]!.id),
  )
  expect(within(form).getByLabelText('지원자 이름')).toHaveValue('초안 지원자')
})

test('issue #51 5-2: an import that is not a list of applicant records says so in Korean and is not sent', async () => {
  const fetched = vi.spyOn(globalThis, 'fetch')
  for (const text of ['이름,이메일,연락처', '{"name":"한지민"}', '[null]']) {
    const view = render(
      <QueryClientProvider client={new QueryClient()}>
        <RecruitmentManagement positions={SEED_POSITIONS} applicants={[]} actor="김하나" />
      </QueryClientProvider>,
    )
    const form = screen.getByRole('form', { name: '지원 일괄 가져오기' })
    change(form, '지원자 데이터 (JSON)', text)
    fireEvent.submit(form)
    expect(await within(form).findByRole('alert'), text).toHaveTextContent(
      /^지원자 데이터의 JSON 형식을 확인해 주세요\.$/,
    )
    view.unmount()
    sessionStorage.clear()
  }
  expect(fetched).not.toHaveBeenCalled()
  fetched.mockRestore()
})

test('issue #51 6-1: an application to link is named by its name, email and position, with no ID', () => {
  const [applicant, other] = createSeedApplicants(2, '2026-12-28')
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RecruitmentManagement
        positions={SEED_POSITIONS}
        applicants={[applicant!, { ...other!, positionId: undefined }]}
        actor="김하나"
      />
    </QueryClientProvider>,
  )
  const options = within(
    within(screen.getByRole('form', { name: '지원 접수' })).getByLabelText('기존 지원 내역 연결'),
  )
    .getAllByRole('option')
    .map((option) => option.textContent)
  const title = SEED_POSITIONS.find(({ id }) => id === applicant!.positionId)!.title
  expect(options).toEqual([
    '새 지원자',
    `${applicant!.name} · ${applicant!.email} · ${title}`,
    // An application without a position has none to name.
    `${other!.name} · ${other!.email} · 미지정`,
  ])
  for (const text of options.slice(1)) expect(text).not.toMatch(/applicant-|person-|email:/)
})
