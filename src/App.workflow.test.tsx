if (!HTMLDialogElement.prototype.show)
  HTMLDialogElement.prototype.show = function () {
    this.open = true
  }
import { http, HttpResponse } from 'msw'
import { server } from './test/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen, fireEvent, within, waitFor } from '@testing-library/react'
import { beforeEach, afterEach, expect, test, vi } from 'vitest'
import { toast } from 'sonner'
import App from './App'
import { saveApplicants, loadApplicants, POSITIONS_STORAGE_KEY } from './mocks/mockDb'
import { createSeedApplicants, SEED_POSITIONS } from './mocks/seedApplicants'
import { resetMockApiTestConfig, setMockApiTestConfig } from './mocks/mockConfig'
import { getLocalDateString } from './features/recruitment-board/model/stages'
import { positionsQueryKey } from './features/recruitment-board/api/usePositionsQuery'
import { applicantsQueryKey } from './features/recruitment-board/api/useApplicantsQuery'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  saveApplicants(createSeedApplicants(1, '2026-10-07'))
  localStorage.setItem(POSITIONS_STORAGE_KEY, JSON.stringify(SEED_POSITIONS))
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
})
afterEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  resetMockApiTestConfig()
  toast.dismiss()
})
const start = async () => {
  const result = render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: /^지원자 \d/ })
  return result
}
// The board is the first view; a card opens the detail panel.
const openDetail = () => fireEvent.click(screen.getByRole('button', { name: /지원자 상세 보기:/ }))
const pickMenu = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name: '다른 작업' }))
  fireEvent.click(screen.getByRole('button', { name }))
}
// Stage moves start in the panel's foot, with the forward stage preselected. While an evaluation waits in the stage the foot is its result and save, and ⋯ → 단계 이동 brings the move row.
const move = () => {
  if (!screen.queryByRole('group', { name: '현재 채용 단계' })) pickMenu('단계 이동')
  fireEvent.click(
    within(screen.getByRole('group', { name: '현재 채용 단계' })).getByRole('button', {
      name: '이동',
    }),
  )
}
// 연락 기록 is in the panel already; a form of the stage opens from its button in the block and the rest from the ⋯ menu, one at a time.
const openForm = (name: string) => {
  if (name === '지원 접수' || name === '지원 일괄 가져오기') {
    if (!screen.queryByRole('dialog', { name: '지원 접수 및 가져오기' }))
      fireEvent.click(screen.getByRole('button', { name: '지원 접수' }))
  } else if (!screen.queryByRole('form', { name })) {
    const button = screen.queryByRole('button', { name })
    if (button) fireEvent.click(button)
    else pickMenu(name)
  }
  const summary = screen.getByText(name, { selector: 'summary' })
  summary.parentElement!.setAttribute('open', '')
  return within(summary.parentElement!).getByRole('form', { name })
}
const change = (form: HTMLElement, label: string, value: string) =>
  fireEvent.change(within(form).getByLabelText(label), { target: { value } })
const save = (form: HTMLElement, name: string) =>
  fireEvent.click(within(form).getByRole('button', { name: `${name} 저장` }))
// The evaluation form: a verdict and a ground per requirement. Its result and 평가 저장 are the foot of the panel, outside the form's own box.
const feedbackForm = () => screen.getByRole('form', { name: '서류검토 피드백' })
const verdict = (form: HTMLElement, requirement: string, name: string) =>
  within(within(form).getByRole('radiogroup', { name: requirement })).getByRole('radio', { name })
const panelOf = (form: HTMLElement) => form.closest('dialog') as HTMLElement
const pickResult = (form: HTMLElement, name: string) =>
  fireEvent.click(within(panelOf(form)).getByRole('radio', { name }))
const saveFeedback = (form: HTMLElement) =>
  fireEvent.click(within(panelOf(form)).getByRole('button', { name: '평가 저장' }))

test('requires rationale for missing evaluation and persists the confirmed transition', async () => {
  await start()
  openDetail()
  move()
  const dialog = screen.getByRole('dialog', { name: '단계 변경 확인' })
  expect(
    within(dialog).getByLabelText('미완료 업무 확인 및 진행 사유').closest('form'),
  ).not.toBeNull()
  expect(loadApplicants()[0].stage).toBe('DOCUMENT_REVIEW')
  fireEvent.click(within(dialog).getByRole('button', { name: '확인' }))
  expect(within(dialog).getByRole('alert')).toHaveTextContent('진행 사유')
  change(dialog, '미완료 업무 확인 및 진행 사유', '내부 검토 완료, 면접에서 보완')
  fireEvent.click(within(dialog).getByRole('button', { name: '확인' }))
  await waitFor(() => expect(loadApplicants()[0].stage).toBe('INTERVIEW'))
  expect(loadApplicants()[0].timeline?.at(-1)).toMatchObject({
    actor: '김하나',
    reason: '내부 검토 완료, 면접에서 보완',
  })
})
test('restores unsubmitted feedback when closing and reopening detail', async () => {
  await start()
  openDetail()
  const form = feedbackForm()
  fireEvent.click(verdict(form, 'TypeScript', '충족'))
  change(form, 'TypeScript 근거', '초안 유지')
  pickResult(form, '보류')
  change(panelOf(form), '다음에 확인할 것', '과제 결과 확인')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  openDetail()
  const reopened = feedbackForm()
  expect(verdict(reopened, 'TypeScript', '충족')).toBeChecked()
  expect(within(reopened).getByLabelText('TypeScript 근거')).toHaveValue('초안 유지')
  expect(within(panelOf(reopened)).getByRole('radio', { name: '보류' })).toBeChecked()
  expect(within(panelOf(reopened)).getByLabelText('다음에 확인할 것')).toHaveValue('과제 결과 확인')
  expect(loadApplicants()[0].evaluations?.[0].status).toBe('PENDING')
})
test('PR #40 R2: an evaluation draft saved before the reseed is not restored, and one saved since still is', async () => {
  const evaluationId = loadApplicants()[0].evaluations![0].id
  // The key as it was written before the storage version became part of it. A stage move names the evaluation after the applicant ID, so a reseed hands the same key to another person.
  const before = `recruitment-feedback-draft:${evaluationId}`
  const draft = (note: string) =>
    JSON.stringify({ result: 'FAIL', rows: { TypeScript: { verdict: 'UNMET', note } } })
  sessionStorage.setItem(before, draft('v1 미저장 평가 초안'))
  await start()
  openDetail()
  const form = feedbackForm()
  expect(within(panelOf(form)).getByRole('radio', { name: '불합격' })).not.toBeChecked()
  expect(verdict(form, 'TypeScript', '미충족')).not.toBeChecked()
  expect(within(form).getByLabelText('TypeScript 근거')).toHaveValue('')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  const since = `recruitment-feedback-draft:v3:${evaluationId}`
  sessionStorage.setItem(since, draft('지금 쓰던 초안'))
  openDetail()
  const reopened = feedbackForm()
  expect(within(panelOf(reopened)).getByRole('radio', { name: '불합격' })).toBeChecked()
  expect(verdict(reopened, 'TypeScript', '미충족')).toBeChecked()
  expect(within(reopened).getByLabelText('TypeScript 근거')).toHaveValue('지금 쓰던 초안')
  // A confirmed save removes the draft it was written from, under the same key.
  saveFeedback(reopened)
  await waitFor(() => expect(sessionStorage.getItem(since)).toBeNull())
  expect(loadApplicants()[0].evaluations?.[0]).toMatchObject({
    status: 'SUBMITTED',
    result: 'FAIL',
    judgements: expect.arrayContaining([
      { requirement: 'TypeScript', verdict: 'UNMET', note: '지금 쓰던 초안' },
    ]),
  })
})
test('keeps detail open when draft storage fails and discard is declined', async () => {
  await start()
  openDetail()
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  try {
    change(feedbackForm(), 'TypeScript 근거', '보호할 입력')
    expect(screen.getByRole('alert')).toHaveTextContent('임시 저장에 실패')
    fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
    expect(confirm).toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText('TypeScript 근거')).toHaveValue('보호할 입력')
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})
test('keeps a confirmed save successful when clearing the draft fails', async () => {
  await start()
  openDetail()
  const form = feedbackForm()
  change(form, 'TypeScript 근거', '확정 저장')
  pickResult(form, '합격')
  const cleanup = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError')
  })
  try {
    saveFeedback(form)
    await waitFor(() =>
      expect(loadApplicants()[0].evaluations?.[0]).toMatchObject({
        status: 'SUBMITTED',
        result: 'PASS',
      }),
    )
    // The saved ground now reads in the requirement block.
    await screen.findByText('확정 저장', { selector: 'span' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  } finally {
    cleanup.mockRestore()
  }
})
test('keeps schedule inputs on failure, retries and reloads saved schedule', async () => {
  saveApplicants([{ ...loadApplicants()[0], stage: 'INTERVIEW' }])
  const mounted = await start()
  openDetail()
  let form = openForm('면접 일정 관리')
  change(form, '면접 날짜', '2026-12-01')
  change(form, '면접관', '박민지')
  change(form, '장소 또는 링크', 'https://example.com/meet/1201')
  setMockApiTestConfig({ delayMs: 0, failureRate: 1 })
  save(form, '면접 일정 관리')
  expect(await within(form).findByRole('alert')).toHaveTextContent('저장하지 못했습니다')
  expect(loadApplicants()[0].schedule).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  openDetail()
  form = openForm('면접 일정 관리')
  expect(within(form).getByLabelText('면접 날짜')).toHaveValue('2026-12-01')
  expect(within(form).getByLabelText('장소 또는 링크')).toHaveValue('https://example.com/meet/1201')
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  save(form, '면접 일정 관리')
  await within(form).findByRole('status')
  expect(loadApplicants()[0].schedule).toMatchObject({
    date: '2026-12-01',
    interviewer: '박민지',
    location: 'https://example.com/meet/1201',
  })
  mounted.unmount()
  await start() // URL selection restores the open detail after reload.
  expect(screen.getByRole('dialog')).toHaveTextContent('2026.12.01')
  // A place that is a link opens in a new tab under its own name.
  const link = screen.getByRole('link', { name: '참여 링크' })
  expect(link).toHaveAttribute('href', 'https://example.com/meet/1201')
  expect(link).toHaveAttribute('target', '_blank')
})
test('creates a real application through the intake form and exposes it in the query-backed table', async () => {
  await start()
  const form = openForm('지원 접수')
  change(form, '지원자 이름', '새 지원자')
  change(form, '지원자 이메일', 'intake@example.com')
  change(form, '지원자 연락처', '010-1234')
  change(form, '접수 경로', '추천')
  change(form, '접수 포지션', 'position-frontend')
  save(form, '지원 접수')
  await within(form).findByRole('status')
  expect(
    await screen.findByRole('button', { name: /지원자 상세 보기: 새 지원자/ }),
  ).toBeInTheDocument()
  expect(loadApplicants().find(({ name }) => name === '새 지원자')).toMatchObject({
    source: '추천',
    positionId: 'position-frontend',
  })
})
test('moves the calendar a week at a time beyond today plus seven days, and back to today', async () => {
  const day = (offset: number) => {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    return getLocalDateString(date)
  }
  const range = (from: number) =>
    [from, from + 6].map((offset) => day(offset).slice(5).replace('-', '.')).join(' – ')
  const applicant = createSeedApplicants(2, '2026-10-07')[1]
  saveApplicants([{ ...applicant, schedule: { ...applicant.schedule!, date: day(15) } }])
  await start()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^캘린더/,
    }),
  )
  // The applicant is another recruiter's.
  fireEvent.click(screen.getByRole('button', { name: '전체' }))
  const interview = () =>
    screen.queryByRole('button', { name: /^이하은 \d\d:\d\d (대면|화상) 면접/ })
  expect(screen.getByText(range(0))).toBeInTheDocument()
  expect(interview()).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '다음 주' }))
  fireEvent.click(screen.getByRole('button', { name: '다음 주' }))
  expect(screen.getByText(range(14))).toBeInTheDocument()
  expect(interview()).toBeInTheDocument()
  // Today is not in the week shown, so no day is marked.
  expect(
    screen.getAllByRole('region').filter((region) => region.hasAttribute('aria-current')),
  ).toEqual([])
  fireEvent.click(screen.getByRole('button', { name: '이전 주' }))
  expect(screen.getByText(range(7))).toBeInTheDocument()
  expect(interview()).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '오늘' }))
  expect(screen.getByText(range(0))).toBeInTheDocument()
  expect(screen.getByRole('region', { name: day(0).replaceAll('-', '.') })).toHaveAttribute(
    'aria-current',
    'date',
  )
})
test('issue #51 2: counts a paused application as in progress in the position strip', async () => {
  saveApplicants([{ ...loadApplicants()[0], lifecycle: 'ON_HOLD', lifecycleReason: '검토 보류' }])
  await start()
  openDetail()
  expect(within(openForm('지원 상태 관리')).getByLabelText('지원 상태')).toHaveValue('ON_HOLD')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(
    within(screen.getByRole('group', { name: '포지션' })).getByRole('button', {
      name: /^전체 포지션/,
    }),
  ).toHaveTextContent('진행 1')
})
test('counts as 합격 in the position strip only those who have not withdrawn or declined the offer', async () => {
  const [first, second, third] = createSeedApplicants(3, '2026-10-07')
  saveApplicants([
    { ...first!, stage: 'HIRED' },
    {
      ...second!,
      stage: 'HIRED',
      lifecycle: 'OFFER_DECLINED',
      lifecycleReason: '처우 조건 불일치',
    },
    { ...third!, stage: 'HIRED', lifecycle: 'WITHDRAWN', lifecycleReason: '타사 합류' },
  ])
  await start()
  const strip = within(screen.getByRole('group', { name: '포지션' }))
  expect(strip.getByRole('button', { name: /^프론트엔드 개발자/ })).toHaveTextContent('합격 1/3')
  expect(strip.getByRole('button', { name: /^백엔드 개발자/ })).toHaveTextContent('합격 0/2')
  expect(strip.getByRole('button', { name: /^프로덕트 디자이너/ })).toHaveTextContent('합격 0/1')
})
test('shows timestamp-based application dates as KST local dates in the detail', async () => {
  vi.stubEnv('TZ', 'Asia/Seoul')
  try {
    saveApplicants([{ ...loadApplicants()[0], appliedAt: '2026-10-07T15:30:00Z' }])
    await start()
    openDetail()
    expect(
      within(screen.getByRole('dialog')).getByRole('heading', { name: '김민지' })
        .nextElementSibling,
    ).toHaveTextContent('10.08 지원')
  } finally {
    vi.unstubAllEnvs()
  }
})
test('lists due offer responses and starts on the today tab and removes completed work', async () => {
  const today = getLocalDateString()
  const base = {
    ...loadApplicants()[0],
    dueDate: undefined,
    evaluations: [],
    schedule: null,
    followUps: [],
  }
  const offer = {
    conditions: '조건',
    proposedAt: today,
    responseDueDate: today,
    status: 'SENT' as const,
    reason: '',
  }
  saveApplicants([
    { ...base, stage: 'OFFER', offer },
    {
      ...base,
      id: 'start-check',
      name: '입사 확인 지원자',
      stage: 'HIRED',
      offer: { ...offer, status: 'ACCEPTED' },
      employment: { plannedStartDate: today, actualStartDate: '' },
    },
  ])
  await start()
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^오늘 할 일/ }))
  expect(nav.getByRole('button', { name: /^오늘 할 일/ })).toHaveTextContent('2')
  const row = (name: string) =>
    within(screen.getByRole('table', { name: '오늘 할 일' })).getByRole('row', {
      name: new RegExp(name),
    })
  expect(row('김민지')).toHaveTextContent('오퍼 응답 확인')
  expect(row('김민지')).toHaveTextContent('오늘')
  expect(row('입사 확인 지원자')).toHaveTextContent('입사 확인')
  fireEvent.click(within(row('김민지')).getByRole('button', { name: /^지원자 상세 보기:/ }))
  const offerForm = openForm('오퍼 관리')
  change(offerForm, '오퍼 상태', 'ACCEPTED')
  save(offerForm, '오퍼 관리')
  await within(offerForm).findByRole('status')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(screen.queryByRole('button', { name: /^지원자 상세 보기: 김민지/ })).toBeNull()
  fireEvent.click(
    within(row('입사 확인 지원자')).getByRole('button', { name: /^지원자 상세 보기:/ }),
  )
  const startForm = openForm('입사 관리')
  change(startForm, '실제 입사일', today)
  save(startForm, '입사 관리')
  await within(startForm).findByRole('status')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(screen.queryByRole('table', { name: '오늘 할 일' })).toBeNull()
  expect(screen.getByText('할 일이 없습니다.')).toBeInTheDocument()
  expect(nav.getByRole('button', { name: /^오늘 할 일/ })).toHaveTextContent('0')
})
test('issue #51 3: hiring without an accepted offer asks for a reason, and the hired applicant can then record the acceptance and the start date', async () => {
  const today = getLocalDateString()
  saveApplicants([
    {
      ...loadApplicants()[0],
      stage: 'OFFER',
      evaluations: [],
      offer: {
        conditions: '연봉 6,200만 원',
        proposedAt: today,
        responseDueDate: today,
        status: 'SENT',
        reason: '',
      },
    },
  ])
  await start()
  openDetail()
  move()
  const dialog = screen.getByRole('dialog', { name: '단계 변경 확인' })
  expect(dialog).toHaveTextContent('오퍼 수락 기록이 없습니다.')
  fireEvent.click(within(dialog).getByRole('button', { name: '확인' }))
  expect(within(dialog).getByRole('alert')).toHaveTextContent('진행 사유')
  expect(loadApplicants()[0].stage).toBe('OFFER')
  change(dialog, '미완료 업무 확인 및 진행 사유', '유선으로 수락 확인, 서면 회신 대기')
  fireEvent.click(within(dialog).getByRole('button', { name: '확인' }))
  await waitFor(() => expect(loadApplicants()[0].stage).toBe('HIRED'))
  expect(loadApplicants()[0].timeline?.at(-1)).toMatchObject({
    reason: '유선으로 수락 확인, 서면 회신 대기',
  })

  // The start date cannot be saved yet, and the block has the form that records the acceptance.
  expect(await screen.findByRole('button', { name: '오퍼 관리' })).toBeVisible()
  expect(openForm('입사 관리')).toHaveTextContent('오퍼 수락(미완료)')
  const offerForm = openForm('오퍼 관리')
  change(offerForm, '오퍼 상태', 'ACCEPTED')
  save(offerForm, '오퍼 관리')
  await within(offerForm).findByRole('status')
  await waitFor(() => expect(screen.queryByRole('button', { name: '오퍼 관리' })).toBeNull())
  const startForm = openForm('입사 관리')
  expect(startForm).toHaveTextContent('오퍼 수락(완료)')
  change(startForm, '입사 예정일', today)
  save(startForm, '입사 관리')
  await within(startForm).findByRole('status')
  expect(loadApplicants()[0].employment).toMatchObject({ plannedStartDate: today, active: true })
})
test('surfaces the shared API guard when withdrawing an actually employed applicant', async () => {
  const today = getLocalDateString()
  saveApplicants([
    {
      ...loadApplicants()[0],
      stage: 'HIRED',
      offer: {
        conditions: '조건',
        proposedAt: today,
        responseDueDate: today,
        status: 'ACCEPTED',
        reason: '',
      },
      employment: { plannedStartDate: today, actualStartDate: today },
    },
  ])
  // An ended column is folded until 종료 포함 is on.
  window.history.replaceState(null, '', '?closed=1')
  await start()
  openDetail()
  const form = openForm('지원 상태 관리')
  change(form, '지원 상태', 'WITHDRAWN')
  change(form, '상태 변경 사유', '철회 요청')
  save(form, '지원 상태 관리')
  expect(await within(form).findByRole('alert')).toHaveTextContent('실제 입사')
  expect(loadApplicants()[0].lifecycle).not.toBe('WITHDRAWN')
  expect(loadApplicants()[0].employment?.actualStartDate).toBe(today)
  pickMenu('단계 정정')
  expect(screen.queryByRole('dialog', { name: '단계 정정 확인' })).not.toBeInTheDocument()
  expect(
    await screen.findByText('실제 입사 후에는 전형 단계를 변경할 수 없습니다.'),
  ).toBeInTheDocument()
})

test.each([false, true])(
  'returns resumed evaluation to Today through hold=%s and clears progress warning after submission',
  async (viaHold) => {
    await start()
    openDetail()
    const lifecycle = async (status: string) => {
      const form = openForm('지원 상태 관리')
      change(form, '지원 상태', status)
      change(form, '상태 변경 사유', '재개 회귀 검증')
      save(form, '지원 상태 관리')
      await waitFor(() => expect(loadApplicants()[0].lifecycle).toBe(status))
    }
    await lifecycle('WITHDRAWN')
    if (viaHold) await lifecycle('ON_HOLD')
    await lifecycle('ACTIVE')
    fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
    const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
    fireEvent.click(nav.getByRole('button', { name: /^오늘 할 일/ }))
    expect(screen.getByRole('button', { name: /^평가 작성:/ })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^지원자 상세 보기:/ }))
    const plan = openForm('평가 계획·재평가')
    change(plan, '계획 평가자', '박민지')
    change(plan, '평가 기한', '2026-10-09')
    change(plan, '평가 계획 사유', '재배정')
    save(plan, '평가 계획·재평가')
    await waitFor(() =>
      expect(loadApplicants()[0].evaluations![0]).toMatchObject({
        active: true,
        reviewer: '박민지',
        dueDate: '2026-10-09',
      }),
    )
    pickResult(feedbackForm(), '합격')
    saveFeedback(feedbackForm())
    await waitFor(() => expect(loadApplicants()[0].evaluations![0].status).toBe('SUBMITTED'))
    fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
    expect(screen.queryByRole('button', { name: /^평가 작성:/ })).toBeNull()
    fireEvent.click(nav.getByRole('button', { name: /^지원자/ }))
    openDetail()
    move()
    expect(screen.queryByRole('dialog', { name: '단계 변경 확인' })).not.toBeInTheDocument()
    await waitFor(() => expect(loadApplicants()[0].stage).toBe('INTERVIEW'))
  },
  15_000,
)

test('includes active talent pool records in archive count and listing', async () => {
  const applicant = createSeedApplicants(1)[0]
  saveApplicants([{ ...applicant, talentPool: true }])
  await start()
  const archive = screen.getByRole('button', { name: /^보관·인재풀/ })
  expect(archive).toHaveTextContent('1')
  fireEvent.click(archive)
  expect(
    within(screen.getByRole('table', { name: '보관·인재풀' })).getByText(applicant.name),
  ).toBeInTheDocument()
})

test('clears only the appended note after save and avoids a duplicate on repeat save', async () => {
  await start()
  openDetail()
  const form = openForm('담당 업무 편집')
  change(form, '새 메모', '한 번만 기록할 메모')
  change(form, '업무 기한', '2026-10-30')
  save(form, '담당 업무 편집')
  await within(form).findByText('저장했습니다.')
  expect(within(form).getByLabelText('새 메모')).toHaveValue('')
  expect(within(form).getByLabelText('업무 기한')).toHaveValue('2026-10-30')
  save(form, '담당 업무 편집')
  await within(form).findByText('저장했습니다.')
  expect(
    loadApplicants()[0].notes?.filter(({ text }) => text === '한 번만 기록할 메모'),
  ).toHaveLength(1)
})

test('applies calendar role owner and type filters to unscheduled interviews', async () => {
  const seeds = createSeedApplicants(2)
  saveApplicants(
    seeds.map((applicant, i) => ({
      ...applicant,
      stage: 'INTERVIEW',
      schedule: null,
      role: i ? '데이터 분석가' : '프론트엔드 개발자',
      owner: i ? '박민지' : '김하나',
    })),
  )
  await start()
  fireEvent.click(screen.getByRole('button', { name: /^캘린더/ }))
  // 내 담당 is the first view: the acting user's applicant alone. The owner filter is for 전체.
  expect(screen.getAllByRole('button', { name: /^일정 미정 상세 보기:/ })).toHaveLength(1)
  fireEvent.click(screen.getByRole('button', { name: '전체' }))
  expect(screen.getAllByRole('button', { name: /^일정 미정 상세 보기:/ })).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: '필터' }))
  const filter = (name: string) => screen.getByRole('combobox', { name })
  fireEvent.change(filter('직무'), { target: { value: '프론트엔드 개발자' } })
  expect(screen.getAllByRole('button', { name: /^일정 미정 상세 보기:/ })).toHaveLength(1)
  fireEvent.change(filter('담당자'), { target: { value: '박민지' } })
  expect(screen.queryByRole('button', { name: /^일정 미정 상세 보기:/ })).not.toBeInTheDocument()
  fireEvent.change(filter('담당자'), { target: { value: 'ALL' } })
  fireEvent.change(filter('유형'), { target: { value: 'OFFER' } })
  expect(screen.queryByRole('button', { name: /^일정 미정 상세 보기:/ })).not.toBeInTheDocument()
})

test('an inactive interview is not the current schedule, in the row or in the panel', async () => {
  const applicant = createSeedApplicants(2)[1]
  saveApplicants([
    { ...applicant, stage: 'OFFER', schedule: { ...applicant.schedule!, active: false } },
  ])
  window.history.replaceState(null, '', '?layout=table&mine=0')
  await start()
  const row = within(screen.getByRole('table', { name: '지원자 목록' })).getAllByRole('row')[1]!
  expect(within(row).getAllByRole('cell')[1]).not.toHaveTextContent('면접')
  fireEvent.click(row)
  // The block of 처우협의 is the offer's; a past interview is a row of 기록.
  const detail = screen.getByRole('dialog', { name: applicant.name })
  expect(within(detail).queryByText('일시', { selector: 'dt' })).not.toBeInTheDocument()
  expect(within(detail).queryByText('면접관', { selector: 'dt' })).not.toBeInTheDocument()
  expect(within(detail).getByRole('button', { name: '오퍼 관리' })).toBeInTheDocument()
})

test('restores URL filters and selection on initial load', async () => {
  window.history.replaceState(null, '', '?view=applicants&name=김민지&applicant=applicant-001')
  await start()
  expect(screen.getByLabelText('이름 검색')).toHaveValue('김민지')
  expect(screen.getByRole('dialog', { name: '김민지' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(new URLSearchParams(window.location.search).has('applicant')).toBe(false)
})

test('restores tabs and filters from popstate without persisting applicant changes', async () => {
  window.history.replaceState(null, '', '?layout=table')
  await start()
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: '김민지' } })
  const listUrl = window.location.href
  const before = loadApplicants()
  expect(new URL(listUrl).searchParams.get('name')).toBe('김민지')
  fireEvent.click(screen.getByRole('button', { name: /^오늘 할 일/ }))
  expect(new URLSearchParams(window.location.search).get('view')).toBe('today')
  window.history.replaceState(null, '', listUrl)
  fireEvent(window, new PopStateEvent('popstate'))
  expect(await screen.findByRole('table', { name: '지원자 목록' })).toBeInTheDocument()
  expect(screen.getByLabelText('이름 검색')).toHaveValue('김민지')
  expect(loadApplicants()).toEqual(before)
})

test('restores applicant trigger focus when browser back closes detail', async () => {
  await start()
  const listUrl = window.location.href
  const trigger = screen.getByRole('button', { name: /^지원자 상세 보기:/ })
  trigger.focus()
  fireEvent.click(trigger)
  window.history.replaceState(null, '', listUrl)
  fireEvent(window, new PopStateEvent('popstate'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(document.activeElement).toBe(trigger)
})

test('waits for query data before clamping a page restored from URL', async () => {
  // Five of the 45 are archived: the list has 40.
  saveApplicants(createSeedApplicants(45))
  window.history.replaceState(null, '', '?layout=table&mine=0&closed=1&page=2&size=20')
  await start()
  expect(screen.getByRole('status', { name: '지원자 페이지 상태' })).toHaveTextContent(
    '2 / 2 페이지',
  )
  expect(new URLSearchParams(window.location.search).get('page')).toBe('2')
})

test('cancels a stage confirmation when back closes its applicant detail', async () => {
  await start()
  const listUrl = window.location.href
  openDetail()
  move()
  expect(screen.getByRole('dialog', { name: '단계 변경 확인' })).toBeInTheDocument()
  const before = loadApplicants()
  window.history.replaceState(null, '', listUrl)
  fireEvent(window, new PopStateEvent('popstate'))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(loadApplicants()).toEqual(before)
})

test('keeps the previous history entry after declining back with an unsaved draft error', async () => {
  window.history.replaceState(null, '', '?e2eHistory=anchor')
  await start()
  openDetail()
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  try {
    change(feedbackForm(), 'TypeScript 근거', '보호할 초안')
    window.history.back()
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(new URLSearchParams(window.location.search).get('applicant')).toBe('applicant-001')
    confirm.mockReturnValue(true)
    window.history.back()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(new URLSearchParams(window.location.search).get('e2eHistory')).toBe('anchor')
    expect(loadApplicants()[0].evaluations?.[0].status).toBe('PENDING')
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})

test('distinguishes an empty archive from a filtered archive', async () => {
  await start()
  fireEvent.click(screen.getByRole('button', { name: /^보관·인재풀/ }))
  expect(screen.getByText('보관한 지원자가 없습니다.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: '필터 초기화' })).not.toBeInTheDocument()
})

test('shows a filter recovery action when archived records exist', async () => {
  const applicant = loadApplicants()[0]
  saveApplicants([
    applicant,
    { ...applicant, id: 'archived-test', stage: 'REJECTED', archivedAt: '2026-10-07' },
  ])
  await start()
  fireEvent.click(screen.getByRole('button', { name: /^보관·인재풀/ }))
  fireEvent.change(screen.getByLabelText('이름 검색'), { target: { value: '존재하지 않는 이름' } })
  expect(screen.getByText('조건에 맞는 지원자가 없습니다.')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '필터 초기화' }))
  expect(screen.getByRole('table', { name: '보관·인재풀' })).toHaveTextContent(applicant.name)
})

test('uses domain labels in evaluation records and planning options', async () => {
  await start()
  openDetail()
  expect(screen.getByRole('dialog')).not.toHaveTextContent('SCREEN')
  const form = openForm('평가 계획·재평가')
  expect(within(form).getByLabelText('대상 평가')).toHaveTextContent('서류검토 · 1회차 · 작성 필요')
  expect(within(form).getByLabelText('대상 평가')).not.toHaveTextContent('PENDING')
})

test('shows due urgency only for active applicants', async () => {
  const today = getLocalDateString()
  const applicant = loadApplicants()[0]
  saveApplicants([{ ...applicant, dueDate: today, evaluations: [] }])
  await start()
  expect(screen.getByRole('button', { name: /지원자 상세 보기:/ })).toHaveTextContent(
    '전형 진행 검토 오늘',
  )
})

test('opens the form of the work to do from its button in the block and keeps the board behind the modal panel', async () => {
  saveApplicants([{ ...loadApplicants()[0], stage: 'INTERVIEW', schedule: null }])
  const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
  try {
    await start()
    openDetail()
    const detail = screen.getByRole('dialog', { name: '김민지' })
    expect(showModal.mock.contexts).toContain(detail)
    expect(screen.getByRole('region', { name: '면접 1명' })).toBeInTheDocument()
    expect(within(detail).getAllByRole('heading', { level: 3 })[0]).toHaveTextContent(
      '면접 일정 등록',
    )
    fireEvent.click(within(detail).getByRole('button', { name: '면접 일정 관리' }))
    await waitFor(() => expect(screen.getByLabelText('면접 날짜')).toHaveFocus())
    expect(within(detail).getByLabelText('이동할 단계')).toHaveValue('OFFER')
  } finally {
    showModal.mockRestore()
  }
})
test('keeps feedback draft while a form from the ⋯ menu opens, with no tabs to switch', async () => {
  await start()
  openDetail()
  change(feedbackForm(), 'TypeScript 근거', '탭 이동 초안')
  expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  const toggle = screen.getByRole('button', { name: '다른 작업' })
  fireEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  fireEvent.click(screen.getByRole('button', { name: '지원 정보 편집' }))
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('form', { name: '지원 정보 편집' })).toBeInTheDocument()
  expect(within(feedbackForm()).getByLabelText('TypeScript 근거')).toHaveValue('탭 이동 초안')
})
test('opens intake beside the title and restores trigger focus and unsaved input', async () => {
  await start()
  expect(screen.queryByRole('region', { name: '지원 접수 관리' })).not.toBeInTheDocument()
  const trigger = screen.getByRole('button', { name: '지원 접수' })
  trigger.focus()
  fireEvent.click(trigger)
  const dialog = screen.getByRole('dialog', { name: '지원 접수 및 가져오기' })
  const form = openForm('지원 접수')
  change(form, '지원자 이름', '접수 초안')
  fireEvent.keyDown(dialog, { key: 'Escape' })
  await waitFor(() => expect(trigger).toHaveFocus())
  fireEvent.click(trigger)
  expect(within(openForm('지원 접수')).getByLabelText('지원자 이름')).toHaveValue('접수 초안')
})
// The panel is modal, so another application is reached from inside it.
const openRelated = (name: string) => {
  screen
    .getByText('이 지원자의 다른 지원', { selector: 'summary' })
    .parentElement!.setAttribute('open', '')
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`연결 지원 보기: ${name}`) }))
}
const saveSamePerson = () => {
  const [first, second] = createSeedApplicants(2, '2026-10-07')
  saveApplicants([first!, { ...second!, email: first!.email }])
}
test('prevents switching applicant when a draft cannot be stored', async () => {
  saveSamePerson()
  await start()
  fireEvent.click(screen.getByRole('button', { name: /지원자 상세 보기: 김민지/ }))
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  try {
    change(feedbackForm(), 'TypeScript 근거', '유실 금지')
    openRelated('이하은')
    expect(confirm).toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: '김민지' })).toBeInTheDocument()
    expect(screen.getByLabelText('TypeScript 근거')).toHaveValue('유실 금지')
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})

test('keeps the toaster in the live detail after switching to a related application', async () => {
  saveSamePerson()
  await start()
  fireEvent.click(screen.getByRole('button', { name: /지원자 상세 보기: 김민지/ }))
  pickResult(feedbackForm(), '합격')
  saveFeedback(feedbackForm())
  await screen.findByText('김민지님의 피드백을 저장했습니다.')
  const host = document.querySelector('[data-sonner-toaster]')
  expect(host).not.toBeNull()
  openRelated('이하은')
  expect(screen.getByRole('dialog', { name: '이하은' })).toContainElement(host as HTMLElement)
  expect(host?.isConnected).toBe(true)
})
test('a detail opened straight from its address holds the toaster too', async () => {
  window.history.replaceState(null, '', '?applicant=applicant-001')
  await start()
  // The panel is drawn only once the applicants load, later than the address names it.
  expect(screen.getByRole('dialog', { name: '김민지' })).toContainElement(
    screen.getByRole('region', { name: /^작업 알림/ }),
  )
})
test('the evaluation form belongs to the current pending evaluation, not a retired one before it', async () => {
  const base = loadApplicants()[0]
  saveApplicants([
    {
      ...base,
      evaluations: [
        { ...base.evaluations![0], id: 'old', active: false },
        { ...base.evaluations![0], id: 'current', active: true },
      ],
    },
  ])
  await start()
  openDetail()
  // One form only: the retired evaluation has none.
  const form = feedbackForm()
  pickResult(form, '합격')
  saveFeedback(form)
  await waitFor(() =>
    expect(loadApplicants()[0].evaluations).toMatchObject([
      { id: 'old', status: 'PENDING' },
      { id: 'current', status: 'SUBMITTED' },
    ]),
  )
})

test('preserves intake pending guard across closing and reopening the modal', async () => {
  await start()
  let form = openForm('지원 접수')
  change(form, '지원자 이름', '재지원')
  change(form, '지원자 이메일', 'applicant1@example.com')
  change(form, '지원자 연락처', '010-0000')
  change(form, '접수 경로', '추천')
  change(form, '접수 포지션', 'position-frontend')
  change(form, '기존 지원 내역 연결', 'applicant-001')
  const original = globalThis.fetch
  let release: ((response: Response) => void) | undefined
  let posts = 0
  const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
    if (String(input) === '/api/applicants' && init?.method === 'POST') {
      posts++
      return new Promise<Response>((resolve) => {
        release = resolve
      })
    }
    return original(input, init)
  })
  try {
    save(form, '지원 접수')
    await waitFor(() => expect(posts).toBe(1))
    fireEvent.click(screen.getByRole('button', { name: '접수 창 닫기' }))
    form = openForm('지원 접수')
    expect(within(form).getByRole('button', { name: '저장 중' })).toBeDisabled()
    fireEvent.submit(form)
    expect(posts).toBe(1)
  } finally {
    release?.(new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } }))
    fetch.mockRestore()
  }
})

test('PR review R2: an evaluation is saved under the one working now, whoever the plan named', async () => {
  await start()
  openDetail()
  const plan = openForm('평가 계획·재평가')
  change(plan, '계획 평가자', '박민지')
  change(plan, '평가 기한', '2026-10-20')
  change(plan, '평가 계획 사유', '담당 변경')
  save(plan, '평가 계획·재평가')
  await waitFor(
    () =>
      expect(loadApplicants()[0].evaluations?.find(({ type }) => type === 'SCREEN')?.reviewer).toBe(
        '박민지',
      ),
    { timeout: 4000 },
  )
  // The form has no reviewer to pick.
  expect(within(feedbackForm()).queryByLabelText('평가자')).not.toBeInTheDocument()
  pickResult(feedbackForm(), '합격')
  saveFeedback(feedbackForm())
  await waitFor(() =>
    expect(loadApplicants()[0].evaluations?.[0]).toMatchObject({
      status: 'SUBMITTED',
      reviewer: '김하나',
    }),
  )
})
test('PR review R2: leaving positions asks before discarding a position draft that could not be stored', async () => {
  await start()
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^포지션/ }))
  fireEvent.click(await screen.findByRole('button', { name: '새 포지션' }))
  const panel = screen.getByRole('dialog', { name: '새 포지션' })
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
  try {
    change(panel, '포지션명', '유실 금지')
    // The panel's own ways out, then the tab row: each asks first.
    fireEvent.click(within(panel).getByRole('button', { name: '닫기' }))
    fireEvent.keyDown(panel, { key: 'Escape' })
    fireEvent.click(nav.getByRole('button', { name: /^지원자/ }))
    expect(confirm).toHaveBeenCalledTimes(3)
    expect(nav.getByRole('button', { name: /^포지션/ })).toHaveAttribute('aria-current', 'page')
    expect(
      within(screen.getByRole('dialog', { name: '새 포지션' })).getByLabelText('포지션명'),
    ).toHaveValue('유실 금지')
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})
test('a position name in the report opens its applicants like 지원자 보기, asking first before a draft that could not be stored', async () => {
  await start()
  const { id, title } = SEED_POSITIONS[0]!
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  const storage = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  })
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
  try {
    // The intake form keeps what was typed behind its closed dialog.
    change(openForm('지원 접수'), '지원자 이름', '유실 금지')
    fireEvent.keyDown(screen.getByRole('dialog', { name: '지원 접수 및 가져오기' }), {
      key: 'Escape',
    })
    fireEvent.click(nav.getByRole('button', { name: '리포트' }))
    const name = within(await screen.findByRole('table', { name: '포지션별 현황' })).getByRole(
      'button',
      {
        name: title,
      },
    )
    confirm.mockClear()
    confirm.mockReturnValue(false)
    fireEvent.click(name)
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(nav.getByRole('button', { name: '리포트' })).toHaveAttribute('aria-current', 'page')
    confirm.mockReturnValue(true)
    fireEvent.click(name)
    expect(nav.getByRole('button', { name: /^지원자/ })).toHaveAttribute('aria-current', 'page')
    const search = new URLSearchParams(window.location.search)
    expect([search.get('position'), search.get('mine')]).toEqual([id, '0'])
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})
test('PR review R2: visiting an empty archive does not reset the applicants page', async () => {
  // Without the five archived of the 45, the archive is empty and the list has 40.
  saveApplicants(createSeedApplicants(45).filter(({ archivedAt }) => !archivedAt))
  window.history.replaceState(null, '', '?layout=table&mine=0&closed=1&page=2&size=20')
  await start()
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^보관·인재풀/ }))
  expect(screen.getByText('보관한 지원자가 없습니다.')).toBeInTheDocument()
  fireEvent.click(nav.getByRole('button', { name: /^지원자/ }))
  expect(await screen.findByRole('status', { name: '지원자 페이지 상태' })).toHaveTextContent(
    '2 / 2 페이지',
  )
})
test('PR review R3: an evaluation draft survives a change of the evaluation plan and a reopen', async () => {
  await start()
  openDetail()
  change(feedbackForm(), 'TypeScript 근거', '계획 변경 전 초안')
  const plan = openForm('평가 계획·재평가')
  change(plan, '계획 평가자', '박민지')
  change(plan, '평가 기한', '2026-10-20')
  change(plan, '평가 계획 사유', '담당 변경')
  save(plan, '평가 계획·재평가')
  await waitFor(() => expect(loadApplicants()[0].evaluations?.[0].reviewer).toBe('박민지'), {
    timeout: 4000,
  })
  expect(within(feedbackForm()).getByLabelText('TypeScript 근거')).toHaveValue('계획 변경 전 초안')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  openDetail()
  expect(within(feedbackForm()).getByLabelText('TypeScript 근거')).toHaveValue('계획 변경 전 초안')
})
test('PR review R3: a late delete response closes only the deleted applicant detail', async () => {
  const [a, b, c] = createSeedApplicants(3, '2026-10-07')
  saveApplicants([
    { ...a!, stage: 'REJECTED', archivedAt: '2026-10-07T00:00:00.000Z', followUps: [] },
    { ...b!, stage: 'REJECTED', archivedAt: '2026-10-07T00:00:00.000Z', followUps: [] },
    c!,
  ])
  await start()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^보관·인재풀/,
    }),
  )
  const archived = (name: string) =>
    within(screen.getByRole('table', { name: '보관·인재풀' })).getByRole('row', {
      name: new RegExp(name),
    })
  fireEvent.click(archived(a!.name))
  const form = openForm('지원 건 삭제')
  change(form, '삭제할 지원 건 ID 확인', a!.id)
  change(form, '삭제 사유', '보존 기한 만료')
  setMockApiTestConfig({ delayMs: 400, failureRate: 0 })
  save(form, '지원 건 삭제')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  fireEvent.click(archived(b!.name))
  await waitFor(() => expect(loadApplicants().some(({ id }) => id === a!.id)).toBe(false), {
    timeout: 4000,
  })
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.getByRole('dialog', { name: b!.name })).toBeInTheDocument()
})
test('PR review R4: a pending position save stays locked after leaving and returning to positions', async () => {
  await start()
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^포지션/ }))
  fireEvent.click(await screen.findByRole('button', { name: '새 포지션' }))
  const panel = screen.getByRole('dialog', { name: '새 포지션' })
  change(panel, '포지션명', '보안 엔지니어')
  change(panel, '팀', '보안팀')
  setMockApiTestConfig({ delayMs: 400, failureRate: 0 })
  fireEvent.click(within(panel).getByRole('button', { name: '등록' }))
  fireEvent.click(nav.getByRole('button', { name: /^지원자/ }))
  expect(screen.queryByRole('dialog', { name: '새 포지션' })).not.toBeInTheDocument()
  fireEvent.click(nav.getByRole('button', { name: /^포지션/ }))
  fireEvent.click(screen.getByRole('button', { name: '새 포지션' }))
  expect(
    within(screen.getByRole('dialog', { name: '새 포지션' })).getByRole('button', {
      name: '저장 중',
    }),
  ).toBeDisabled()
  // The save sent before the tab was left still arrives: the position is in the table and its panel closes.
  const table = within(screen.getByRole('table', { name: '포지션 목록' }))
  expect(
    await table.findByRole('button', { name: '보안 엔지니어' }, { timeout: 4000 }),
  ).toBeVisible()
  await waitFor(() =>
    expect(screen.queryByRole('dialog', { name: '새 포지션' })).not.toBeInTheDocument(),
  )
  expect(nav.getByRole('button', { name: /^포지션/ })).toHaveTextContent('7개')
})
test('the position panel opens from + and from a row, saves into the table, and gives the focus back to the button that opened it', async () => {
  await start()
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^포지션/ }))
  const table = within(await screen.findByRole('table', { name: '포지션 목록' }))
  const { title } = SEED_POSITIONS[0]!
  // The folding form over the table is gone.
  expect(screen.queryByRole('form', { name: '포지션 개설·수정' })).not.toBeInTheDocument()
  expect(screen.queryByRole('region', { name: '포지션 관리' })).not.toBeInTheDocument()
  const pencil = table.getByRole('button', { name: `${title} 수정` })
  expect(pencil).toHaveAttribute('title', `${title} 수정`)
  // A press on the row itself opens nothing: only the name and the pencil act.
  fireEvent.click(table.getByRole('row', { name: new RegExp(`^${title}`) }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  pencil.focus()
  fireEvent.click(pencil)
  let panel = screen.getByRole('dialog', { name: title })
  change(panel, '목표 인원', '5')
  fireEvent.click(within(panel).getByRole('button', { name: '저장' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: title })).not.toBeInTheDocument())
  expect(pencil).toHaveFocus()
  expect(table.getByRole('row', { name: new RegExp(`^${title}`) })).toHaveTextContent('0 / 5')
  // Escape closes without saving and returns the focus too; the typed value waits as a draft.
  fireEvent.click(pencil)
  panel = screen.getByRole('dialog', { name: title })
  change(panel, '목표 인원', '9')
  fireEvent.keyDown(panel, { key: 'Escape' })
  expect(screen.queryByRole('dialog', { name: title })).not.toBeInTheDocument()
  expect(pencil).toHaveFocus()
  expect(table.getByRole('row', { name: new RegExp(`^${title}`) })).toHaveTextContent('0 / 5')
  fireEvent.click(pencil)
  expect(
    within(screen.getByRole('dialog', { name: title })).getByLabelText('목표 인원'),
  ).toHaveValue(9)
  fireEvent.keyDown(screen.getByRole('dialog', { name: title }), { key: 'Escape' })
  const add = screen.getByRole('button', { name: '새 포지션' })
  expect(add).toHaveAttribute('title', '새 포지션')
  add.focus()
  fireEvent.click(add)
  panel = screen.getByRole('dialog', { name: '새 포지션' })
  change(panel, '포지션명', '보안 엔지니어')
  change(panel, '팀', '보안팀')
  fireEvent.click(within(panel).getByRole('button', { name: '등록' }))
  expect(await table.findByRole('button', { name: '보안 엔지니어' })).toBeVisible()
  expect(screen.queryByRole('dialog', { name: '새 포지션' })).not.toBeInTheDocument()
  expect(add).toHaveFocus()
  expect(nav.getByRole('button', { name: /^포지션/ })).toHaveTextContent('7개')
})
// The list is in the cache; from here on only its refetch fails. The screen hears of it one timer later, so that timer is waited for too.
const failPositionsRefetch = async (queryClient: QueryClient) => {
  server.use(
    http.get('*/api/positions', () => HttpResponse.json({ message: 'fail' }, { status: 503 })),
  )
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: positionsQueryKey })
    await new Promise((resolve) => setTimeout(resolve))
  })
  expect(queryClient.getQueryState(positionsQueryKey)?.status).toBe('error')
}
test('PR #50 R1: a failed refetch of positions keeps the table, its count and the open panel with what was typed, and the save still goes through', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: /^지원자 \d/ })
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^포지션/ }))
  const { title } = SEED_POSITIONS[0]!
  fireEvent.click(await screen.findByRole('button', { name: `${title} 수정` }))
  change(screen.getByRole('dialog', { name: title }), '목표 인원', '5')
  await failPositionsRefetch(queryClient)
  // No error screen takes the place of the list it already has.
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  const table = within(screen.getByRole('table', { name: '포지션 목록' }))
  expect(table.getAllByRole('row')).toHaveLength(SEED_POSITIONS.length + 1)
  expect(nav.getByRole('button', { name: /^포지션/ })).toHaveTextContent(
    `${SEED_POSITIONS.length}개`,
  )
  const panel = screen.getByRole('dialog', { name: title })
  expect(within(panel).getByLabelText('목표 인원')).toHaveValue(5)
  fireEvent.click(within(panel).getByRole('button', { name: '저장' }))
  await waitFor(() => expect(screen.queryByRole('dialog', { name: title })).not.toBeInTheDocument())
  expect(table.getByRole('row', { name: new RegExp(`^${title}`) })).toHaveTextContent('0 / 5')
})
test('PR #50 R1: the report keeps its tables after a failed refetch of positions', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: /^지원자 \d/ })
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: '리포트',
    }),
  )
  const rows = () =>
    within(screen.getByRole('table', { name: '포지션별 현황' })).getAllByRole('row')
  await waitFor(() => expect(rows()).toHaveLength(SEED_POSITIONS.length + 1))
  await failPositionsRefetch(queryClient)
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(rows()).toHaveLength(SEED_POSITIONS.length + 1)
  expect(screen.getByRole('table', { name: '단계별 현황' })).toBeInTheDocument()
})
test('PR #50 R1: a re-contact recorded with a next date leaves that date in the archive row, which then opens the follow-up the today tab opens', async () => {
  const today = getLocalDateString()
  saveApplicants([
    {
      ...createSeedApplicants(1, '2026-10-07')[0]!,
      stage: 'REJECTED',
      rejectionReason: '면접 평가 미흡',
      evaluations: [],
      schedule: null,
      followUps: [],
      contacts: [],
      archivedAt: '2026-10-01',
      talentPool: true,
      reconnectDate: '2026-10-07',
    },
  ])
  await start()
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^보관·인재풀/ }))
  const name = () =>
    within(screen.getByRole('table', { name: '보관·인재풀' })).getByRole('button', {
      name: /^지원자 상세 보기:/,
    })
  const day = () => within(name().closest('tr')!).getAllByRole('cell').at(-1)
  expect(day()).toHaveTextContent(/지연$/)
  // The day has come, so the row opens 연락 기록; the contact is recorded there with the next date.
  fireEvent.click(name())
  const form = openForm('연락 기록')
  change(form, '연락 채널', '전화')
  change(form, '연락 날짜', today)
  change(form, '연락 내용', '안부 확인')
  change(form, '실행 여부', 'DONE')
  change(form, '재연락 기한', today)
  save(form, '연락 기록')
  await waitFor(() => expect(loadApplicants()[0].reconnectDate).toBe(''), { timeout: 4000 })
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  await waitFor(() => expect(day()).toHaveTextContent('오늘'))
  // The form of that follow-up is hidden until it is the one opened, and unfolded a frame later.
  const tasksShown = () =>
    waitFor(() => expect(screen.getByRole('form', { name: '후속 업무 관리' })).toBeVisible())
  expect(screen.queryByRole('form', { name: '후속 업무 관리' })).not.toBeInTheDocument()
  fireEvent.click(name())
  await tasksShown()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  expect(screen.queryByRole('form', { name: '후속 업무 관리' })).not.toBeInTheDocument()
  fireEvent.click(nav.getByRole('button', { name: /^오늘 할 일/ }))
  fireEvent.click(screen.getByRole('button', { name: /^후속 업무 처리:/ }))
  await tasksShown()
})
test('Form sync D2: a late contact save for one applicant does not disturb the contact form of another', async () => {
  const [a, b] = createSeedApplicants(2, '2026-10-07')
  const contact = (id: string, date: string) => ({
    id,
    channel: '전화',
    content: '안내',
    date,
    status: 'PLANNED' as const,
    reply: '',
    actor: '김하나' as const,
  })
  saveApplicants([
    { ...a!, contacts: [contact(`contact-${a!.id}-1`, '2026-10-10')] },
    { ...b!, contacts: [contact(`contact-${b!.id}-1`, '2026-10-20')] },
  ])
  // The second applicant belongs to another owner.
  window.history.replaceState(null, '', '?mine=0')
  await start()
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`지원자 상세 보기: ${a!.name}`) }))
  let form = openForm('연락 기록')
  change(form, '편집할 연락', `contact-${a!.id}-1`)
  change(form, '응답', 'A 회신')
  setMockApiTestConfig({ delayMs: 300, failureRate: 0 })
  save(form, '연락 기록')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`지원자 상세 보기: ${b!.name}`) }))
  form = openForm('연락 기록')
  change(form, '편집할 연락', `contact-${b!.id}-1`)
  await waitFor(
    () =>
      expect(loadApplicants().find(({ id }) => id === a!.id)?.contacts?.[0]?.reply).toBe('A 회신'),
    { timeout: 4000 },
  )
  setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
  change(form, '응답', 'B 회신')
  save(form, '연락 기록')
  await waitFor(
    () =>
      expect(loadApplicants().find(({ id }) => id === b!.id)?.contacts?.[0]?.reply).toBe('B 회신'),
    { timeout: 4000 },
  )
})
test('Form sync D3: saving a new contact twice from the same form edits the created contact', async () => {
  await start()
  openDetail()
  const form = openForm('연락 기록')
  change(form, '연락 채널', '전화')
  change(form, '연락 날짜', '2026-10-10')
  change(form, '연락 내용', '면접 안내')
  save(form, '연락 기록')
  await waitFor(() => expect(loadApplicants()[0].contacts).toHaveLength(1), { timeout: 4000 })
  await waitFor(() => expect(within(form).getByRole('status')).toHaveTextContent('저장했습니다'))
  change(form, '실행 여부', 'DONE')
  change(form, '응답', '확인')
  save(form, '연락 기록')
  await waitFor(
    () =>
      expect(loadApplicants()[0].contacts?.[0]).toMatchObject({ status: 'DONE', reply: '확인' }),
    { timeout: 4000 },
  )
  expect(loadApplicants()[0].contacts).toHaveLength(1)
})
test('Form sync R2: completing a contact-linked task that disappears returns the follow-up form to a new task', async () => {
  await start()
  openDetail()
  const contactForm = openForm('연락 기록')
  change(contactForm, '연락 채널', '전화')
  change(contactForm, '연락 날짜', '2026-10-10')
  change(contactForm, '연락 내용', '면접 안내')
  save(contactForm, '연락 기록')
  await waitFor(
    () =>
      expect(loadApplicants()[0].followUps?.some(({ id }) => id.startsWith('contact-'))).toBe(true),
    { timeout: 4000 },
  )
  // The planned contact is overdue, so its task is the work to do; opened from its button in the block, the form stays after the task is done.
  expect(await screen.findByRole('heading', { name: /^후속 업무 처리/ })).toBeInTheDocument()
  const taskForm = openForm('후속 업무 관리')
  const contactTask = loadApplicants()[0].followUps!.find(({ id }) => id.startsWith('contact-'))!
  await waitFor(() =>
    expect(within(taskForm).getByRole('option', { name: /면접 안내/ })).toBeInTheDocument(),
  )
  change(taskForm, '편집할 업무', contactTask.id)
  change(taskForm, '완료 상태', 'true')
  save(taskForm, '후속 업무 관리')
  await waitFor(() => expect(loadApplicants()[0].contacts?.[0]?.status).toBe('DONE'), {
    timeout: 4000,
  })
  await waitFor(() => expect(within(taskForm).getByLabelText('편집할 업무')).toHaveValue(''))
  change(taskForm, '후속 업무', '서류 보완 요청')
  change(taskForm, '후속 업무 기한', '2026-10-21')
  change(taskForm, '완료 상태', 'false')
  save(taskForm, '후속 업무 관리')
  await waitFor(
    () =>
      expect(loadApplicants()[0].followUps?.some(({ label }) => label === '서류 보완 요청')).toBe(
        true,
      ),
    { timeout: 4000 },
  )
})
test('Form sync R4: a memo saved while the detail was reopened is cleared from the reopened form', async () => {
  await start()
  openDetail()
  const form = openForm('담당 업무 편집')
  change(form, '새 메모', '메모 A')
  setMockApiTestConfig({ delayMs: 300, failureRate: 0 })
  save(form, '담당 업무 편집')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  openDetail()
  const reopened = openForm('담당 업무 편집')
  await waitFor(
    () =>
      expect(loadApplicants()[0].notes?.filter(({ text }) => text === '메모 A')).toHaveLength(1),
    { timeout: 4000 },
  )
  await waitFor(() => expect(within(reopened).getByLabelText('새 메모')).toHaveValue(''))
})
test('Form sync R5: a memo saved after a stage change does not restore the previous stage work', async () => {
  await start()
  openDetail()
  let form = openForm('담당 업무 편집')
  change(form, '업무 기한', '2026-10-30')
  save(form, '담당 업무 편집')
  await waitFor(() => expect(loadApplicants()[0].dueDate).toBe('2026-10-30'), { timeout: 4000 })
  move()
  const dialog = screen.getByRole('dialog', { name: '단계 변경 확인' })
  change(dialog, '미완료 업무 확인 및 진행 사유', '면접에서 확인')
  fireEvent.click(within(dialog).getByRole('button', { name: '확인' }))
  await waitFor(() => expect(loadApplicants()[0].stage).toBe('INTERVIEW'), { timeout: 4000 })
  const stored = loadApplicants()[0]
  form = openForm('담당 업무 편집')
  change(form, '새 메모', '면접 준비 메모')
  save(form, '담당 업무 편집')
  await waitFor(
    () =>
      expect(loadApplicants()[0].notes?.some(({ text }) => text === '면접 준비 메모')).toBe(true),
    { timeout: 4000 },
  )
  // An empty due date is the work form's way of saying 'none'.
  expect(loadApplicants()[0].dueDate || undefined).toBe(stored.dueDate)
  expect(loadApplicants()[0].nextAction).toBe(stored.nextAction)
})
test('Form sync R6: a reopened memo draft does not restore work fields changed by a stage move', async () => {
  await start()
  openDetail()
  let form = openForm('담당 업무 편집')
  change(form, '업무 기한', '2026-10-30')
  save(form, '담당 업무 편집')
  await waitFor(() => expect(loadApplicants()[0].dueDate).toBe('2026-10-30'), { timeout: 4000 })
  change(form, '새 메모', '메모 초안')
  // The move starts in the panel; the draft is reopened after it.
  move()
  const dialog = screen.getByRole('dialog', { name: '단계 변경 확인' })
  change(dialog, '미완료 업무 확인 및 진행 사유', '면접에서 확인')
  fireEvent.click(within(dialog).getByRole('button', { name: '확인' }))
  await waitFor(() => expect(loadApplicants()[0].stage).toBe('INTERVIEW'), { timeout: 4000 })
  const stored = loadApplicants()[0]
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  openDetail()
  form = openForm('담당 업무 편집')
  expect(within(form).getByLabelText('새 메모')).toHaveValue('메모 초안')
  expect(within(form).getByLabelText('업무 기한')).toHaveValue(stored.dueDate ?? '')
})
test('Form sync R9: a today row names the work to do and keeps the interview under it', async () => {
  const today = getLocalDateString()
  const base = createSeedApplicants(1, '2026-10-07')[0]!
  saveApplicants([
    {
      ...base,
      stage: 'INTERVIEW',
      // Nothing is late, so the row's date is today's.
      dueDate: undefined,
      followUps: [],
      schedule: {
        date: today,
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'CONFIRMED',
        round: 1,
        active: true,
      },
      evaluations: [
        {
          id: 'interview-1',
          type: 'INTERVIEW',
          status: 'PENDING',
          dueDate: today,
          reviewer: '김하나',
          round: 1,
          active: true,
        },
      ],
    },
  ])
  await start()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^오늘 할 일/,
    }),
  )
  const rows = within(screen.getByRole('table', { name: '오늘 할 일' })).getAllByRole('row', {
    name: /김민지/,
  })
  // One row for the applicant, though the interview and the evaluation are both due today.
  expect(rows).toHaveLength(1)
  expect(within(rows[0]!).getByRole('button', { name: /^평가 작성:/ })).toHaveTextContent(
    '평가 작성',
  )
  expect(rows[0]).toHaveTextContent('10:00 화상 면접')
  expect(rows[0]).toHaveTextContent('오늘')
})
test('Form sync R10: the work of a today row opens its own place in the detail, the evaluation or the overdue task before it', async () => {
  const today = getLocalDateString()
  const base = createSeedApplicants(1, '2026-10-07')[0]!
  const screen0 = base.evaluations!.find(({ type }) => type === 'SCREEN')!
  saveApplicants([
    {
      ...base,
      evaluations: [{ ...screen0, status: 'PENDING', dueDate: today, active: true }],
      followUps: [{ id: 'task-1', label: '서류 보완 요청', dueDate: '2026-10-01', done: false }],
    },
  ])
  await start()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^오늘 할 일/,
    }),
  )
  // The task that is already late is the work to do now; the evaluation due today waits behind it.
  const task = screen.getByRole('button', { name: /^후속 업무 처리:/ })
  fireEvent.click(task)
  await waitFor(() =>
    expect(
      document.activeElement?.closest('[data-operation-title="후속 업무 관리"]'),
    ).not.toBeNull(),
  )
  const form = openForm('후속 업무 관리')
  change(form, '편집할 업무', 'task-1')
  change(form, '완료 상태', 'true')
  save(form, '후속 업무 관리')
  await waitFor(() => expect(loadApplicants()[0].followUps![0].done).toBe(true))
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  // Closing returns to the row, whose work is the evaluation now.
  fireEvent.click(screen.getByRole('button', { name: /^평가 작성:/ }))
  await waitFor(() =>
    expect(document.activeElement?.closest('[data-work-target="evaluation"]')).not.toBeNull(),
  )
})
test('Form sync R11: feedback waits for position criteria when the position list failed to load', async () => {
  server.use(
    http.get('*/api/positions', () => HttpResponse.json({ message: 'fail' }, { status: 503 })),
  )
  await start()
  openDetail()
  const form = feedbackForm()
  expect(within(form).getByRole('alert')).toHaveTextContent(
    '포지션 평가 기준을 확인하지 못했습니다',
  )
  expect(within(panelOf(form)).getByRole('button', { name: '평가 저장' })).toBeDisabled()
})
test('Form sync R11: a today row with a missed date shows how late the oldest one is', async () => {
  const today = getLocalDateString()
  const base = createSeedApplicants(1, '2026-10-07')[0]!
  const screen0 = base.evaluations!.find(({ type }) => type === 'SCREEN')!
  saveApplicants([
    {
      ...base,
      evaluations: [{ ...screen0, status: 'PENDING', dueDate: today, active: true }],
      followUps: [{ id: 'task-1', label: '서류 보완 요청', dueDate: '2026-10-01', done: false }],
    },
  ])
  await start()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^오늘 할 일/,
    }),
  )
  const days = Math.round((Date.parse(today) - Date.parse('2026-10-01')) / 86_400_000)
  const table = within(screen.getByRole('table', { name: '오늘 할 일' }))
  expect(table.getByRole('rowheader', { name: /^지연/ })).toHaveTextContent('지연1')
  expect(table.getByRole('row', { name: /김민지/ })).toHaveTextContent(`${days}일 지연`)
  expect(table.queryByRole('rowheader', { name: /^오늘/ })).toBeNull()
})
// The applicants are in the cache; from here on their refetch fails until the handlers are reset.
const failApplicantsRefetch = async (queryClient: QueryClient) => {
  server.use(
    http.get('*/api/applicants', () => HttpResponse.json({ message: 'fail' }, { status: 503 })),
  )
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: applicantsQueryKey })
    await new Promise((resolve) => setTimeout(resolve))
  })
  expect(queryClient.getQueryState(applicantsQueryKey)?.status).toBe('error')
}
test('issue #51 4-1: a failed refetch of applicants keeps the screen and the open position panel under a notice, and its retry keeps them too', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: /^지원자 \d/ })
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  fireEvent.click(nav.getByRole('button', { name: /^포지션/ }))
  const { title } = SEED_POSITIONS[0]!
  fireEvent.click(await screen.findByRole('button', { name: `${title} 수정` }))
  change(screen.getByRole('dialog', { name: title }), '목표 인원', '5')
  await failApplicantsRefetch(queryClient)
  // The list it already has stays: the table, the counts of the tabs and the panel with what was typed.
  const typed = () =>
    within(screen.getByRole('dialog', { name: title })).getByLabelText('목표 인원')
  const kept = () => {
    expect(screen.getByRole('table', { name: '포지션 목록' })).toBeInTheDocument()
    expect(nav.getByRole('button', { name: /^지원자/ })).toHaveTextContent('1명')
    expect(typed()).toHaveValue(5)
  }
  expect(screen.getByRole('alert')).toHaveTextContent(/^불러오기 실패다시 시도$/)
  kept()
  // The retry runs over the same screen; a success takes the notice away.
  server.resetHandlers()
  setMockApiTestConfig({ delayMs: 60, failureRate: 0 })
  const retry = within(screen.getByRole('alert')).getByRole('button', { name: '다시 시도' })
  fireEvent.click(retry)
  await waitFor(() => expect(retry).toBeDisabled())
  expect(screen.getByRole('alert')).toHaveAttribute('aria-busy', 'true')
  kept()
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  kept()
})
test('issue #51 4-1: every tab keeps its screen after a failed refetch of applicants, and the open detail stays', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
  await screen.findByRole('heading', { name: /^지원자 \d/ })
  openDetail()
  await failApplicantsRefetch(queryClient)
  expect(screen.getByRole('dialog', { name: '김민지' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }))
  // The tab and the heading its screen is under.
  for (const [tab, heading] of [
    [/^지원자/, 'applicants-heading'],
    [/^오늘 할 일/, 'today-heading'],
    [/^캘린더/, 'calendar-heading'],
    [/^포지션/, 'positions-heading'],
    [/^리포트/, 'insights-heading'],
    [/^보관·인재풀/, 'archive-heading'],
  ] as const) {
    fireEvent.click(nav.getByRole('button', { name: tab }))
    await waitFor(() => expect(document.getElementById(heading)).toBeInTheDocument())
    expect(screen.getByRole('alert')).toHaveTextContent(/^불러오기 실패다시 시도$/)
  }
})
const goBack = async () => {
  const popped = new Promise((resolve) =>
    window.addEventListener('popstate', resolve, { once: true }),
  )
  window.history.back()
  await popped
}
test('issue #51 4-2: closing the detail takes its place in the history, so back does not open it again', async () => {
  window.history.replaceState(null, '', '?e2eHistory=anchor')
  await start()
  openDetail()
  expect(new URLSearchParams(window.location.search).get('applicant')).toBe('applicant-001')
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(new URLSearchParams(window.location.search).has('applicant')).toBe(false)
  await goBack()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(new URLSearchParams(window.location.search).has('applicant')).toBe(false)
  // Open, back closes it and forward opens it again, as before.
  openDetail()
  await goBack()
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  const forward = new Promise((resolve) =>
    window.addEventListener('popstate', resolve, { once: true }),
  )
  window.history.forward()
  await forward
  expect(await screen.findByRole('dialog', { name: '김민지' })).toBeInTheDocument()
})
test('issue #51 4-2: a detail closed by deleting its applicant leaves no way back to the deleted one', async () => {
  const [a, b] = createSeedApplicants(2, '2026-10-07')
  saveApplicants([
    { ...a!, stage: 'REJECTED', archivedAt: '2026-10-07T00:00:00.000Z', followUps: [] },
    b!,
  ])
  await start()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^보관·인재풀/,
    }),
  )
  fireEvent.click(
    within(screen.getByRole('table', { name: '보관·인재풀' })).getByRole('row', {
      name: new RegExp(a!.name),
    }),
  )
  expect(new URLSearchParams(window.location.search).get('applicant')).toBe(a!.id)
  const form = openForm('지원 건 삭제')
  change(form, '삭제할 지원 건 ID 확인', a!.id)
  change(form, '삭제 사유', '보존 기한 만료')
  save(form, '지원 건 삭제')
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(loadApplicants().some(({ id }) => id === a!.id)).toBe(false)
  await goBack()
  expect(new URLSearchParams(window.location.search).has('applicant')).toBe(false)
})

test('issue #51 5-1: a saved intake leaves every field and its draft empty, the window opens again without the word of that save, and what was not saved stays', async () => {
  await start()
  const draft = 'recruitment-operation-draft:v3:intake:지원 접수'
  const form = openForm('지원 접수')
  // 김민지 applies again, to another position, linked to the application there is.
  change(form, '지원자 이름', '김민지')
  change(form, '지원자 이메일', 'applicant1@example.com')
  change(form, '지원자 연락처', '010-2345-6789')
  change(form, '접수 경로', '사내 추천')
  change(form, '접수 포지션', 'position-backend')
  change(form, '기존 지원 내역 연결', 'applicant-001')
  expect(sessionStorage.getItem(draft)).not.toBeNull()
  save(form, '지원 접수')
  await within(form).findByText('저장했습니다.')
  expect(loadApplicants()).toHaveLength(2)
  for (const label of [
    '지원자 이름',
    '지원자 이메일',
    '지원자 연락처',
    '접수 경로',
    '접수 포지션',
    '기존 지원 내역 연결',
  ])
    expect(within(form).getByLabelText(label), label).toHaveValue('')
  expect(sessionStorage.getItem(draft)).toBeNull()
  const close = () => fireEvent.click(screen.getByRole('button', { name: '접수 창 닫기' }))
  close()
  expect(within(openForm('지원 접수')).queryByText('저장했습니다.')).not.toBeInTheDocument()
  // Typed and not saved: still there the next time, as before.
  change(form, '지원자 이름', '오세훈')
  close()
  expect(within(openForm('지원 접수')).getByLabelText('지원자 이름')).toHaveValue('오세훈')
})

test('issue #51 5-5: the archive table leaves 종료 단계 empty for a talent-pool applicant still in progress', async () => {
  const [applicant] = createSeedApplicants(1, '2026-10-07')
  saveApplicants([{ ...applicant, talentPool: true }])
  await start()
  fireEvent.click(screen.getByRole('button', { name: /^보관·인재풀/ }))
  const row = within(screen.getByRole('table', { name: '보관·인재풀' }))
    .getByText(applicant.name)
    .closest('tr')!
  // 지원자, 포지션, 종료 단계, 담당자, 재연락: the empty ones read as the table's own dash.
  const cells = within(row).getAllByRole('cell')
  expect(cells).toHaveLength(5)
  expect(cells[2]).toHaveTextContent(/^–$/)
  expect(cells[4]).toHaveTextContent(/^–$/)
})

test('issue #51 5-6: a today row that is a follow-up opens its form on that follow-up, ready to be completed', async () => {
  const base = createSeedApplicants(1, '2026-10-07')[0]!
  saveApplicants([
    {
      ...base,
      followUps: [
        { id: 'task-0', label: '결과 통보', dueDate: '2026-09-20', done: true },
        { id: 'task-2', label: '서류 보관', dueDate: '2026-10-03', done: false },
        { id: 'task-1', label: '서류 보완 요청', dueDate: '2026-10-01', done: false },
      ],
    },
  ])
  await start()
  fireEvent.click(
    within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', {
      name: /^오늘 할 일/,
    }),
  )
  fireEvent.click(screen.getByRole('button', { name: /^후속 업무 처리:/ }))
  const form = await screen.findByRole('form', { name: '후속 업무 관리' })
  expect(within(form).getByLabelText('편집할 업무')).toHaveValue('task-1')
  expect(within(form).getByLabelText('후속 업무')).toHaveValue('서류 보완 요청')
  change(form, '완료 상태', 'true')
  save(form, '후속 업무 관리')
  await waitFor(() =>
    expect(loadApplicants()[0].followUps!.map(({ id, done }) => [id, done])).toEqual([
      ['task-0', true],
      ['task-2', false],
      ['task-1', true],
    ]),
  )
  // Closed and opened again from the row, which now names the next one: the form follows, not the one it saved last.
  fireEvent.click(screen.getByRole('button', { name: '상세 패널 닫기' }))
  fireEvent.click(await screen.findByRole('button', { name: /^후속 업무 처리:/ }))
  const again = await screen.findByRole('form', { name: '후속 업무 관리' })
  expect(within(again).getByLabelText('편집할 업무')).toHaveValue('task-2')
})

test('issue #51 6-1, 6-4: 기록 of the detail gets one row for a saved contact, and a position change reads the names of the positions', async () => {
  await start()
  openDetail()
  const rows = () =>
    within(screen.getByText(/^기록 \d+$/, { selector: 'summary' }).closest('details')!)
      .getAllByRole('listitem')
      .map((row) => row.textContent)
  const before = rows().length
  const contact = openForm('연락 기록')
  change(contact, '연락 채널', '전화')
  change(contact, '연락 날짜', getLocalDateString())
  change(contact, '연락 내용', '면접 일정 안내')
  change(contact, '실행 여부', 'DONE')
  change(contact, '응답', '10일 오후 가능')
  save(contact, '연락 기록')
  await waitFor(() => expect(loadApplicants()[0].contacts).toHaveLength(1))
  await waitFor(() => expect(rows()).toHaveLength(before + 1))
  expect(rows()[0]).toContain('전화 · 실행 완료 · 면접 일정 안내 · 응답 10일 오후 가능')
  expect(rows().filter((text) => text!.includes('면접 일정 안내'))).toHaveLength(1)
  expect(screen.getByText(`기록 ${before + 1}`, { selector: 'summary' })).toBeInTheDocument()

  const transfer = openForm('포지션 배정 변경')
  change(transfer, '배정 포지션', 'position-backend')
  change(transfer, '배정 변경 사유', '직무 재배정')
  save(transfer, '포지션 배정 변경')
  await waitFor(() => expect(loadApplicants()[0].positionId).toBe('position-backend'))
  await waitFor(() => expect(rows()).toHaveLength(before + 2))
  expect(rows()[0]).toContain('포지션 변경 프론트엔드 개발자 → 백엔드 개발자 · 직무 재배정')
  for (const text of rows()) expect(text).not.toMatch(/position-|applicant-/)
})
