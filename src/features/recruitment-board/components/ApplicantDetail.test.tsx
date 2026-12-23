import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { ApplicantDetail } from './ApplicantDetail'
import type { Applicant } from '../model/applicant.types'
import { getApplicantWork } from '../model/applicantWork'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function close() {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }

// An evaluation form keeps its draft in the session; one test's draft must not fill the next test's form.
beforeEach(() => sessionStorage.clear())

const base = {
  ...createSeedApplicants(1, '2026-10-07')[0]!,
  stage: 'DOCUMENT_REVIEW' as const,
}
const applicant = base
const view = (
  initialTarget?: '입사 관리' | '보관·복원',
  item: Applicant = applicant,
  today = '2026-10-07',
  onClose = () => {},
  props: Partial<ComponentProps<typeof ApplicantDetail>> = {},
) => (
  <QueryClientProvider client={new QueryClient()}>
    <ApplicantDetail
      initialTarget={initialTarget}
      today={today}
      applicant={item}
      applications={[item]}
      positions={SEED_POSITIONS}
      actor="김하나"
      isPending={false}
      feedbackPending={false}
      onClose={onClose}
      onMove={() => {}}
      onCorrection={() => {}}
      onSubmitFeedback={() => {}}
      onOperation={async () => null}
      onRelatedSelect={() => {}}
      {...props}
    />
  </QueryClientProvider>
)
const menuItems = (detail: HTMLElement) => {
  const toggle = within(detail).getByRole('button', { name: '다른 작업' })
  return toggle.nextElementSibling
    ? within(toggle.nextElementSibling as HTMLElement)
        .getAllByRole('button')
        .map((item) => item.textContent)
    : null
}

const MENU_ITEMS = [
  '지원 정보 편집',
  '포지션 배정 변경',
  '담당 업무 편집',
  '지원 상태 관리',
  '단계 정정',
  '보관·복원',
  '지원 건 삭제',
]

test('the ⋯ menu lists the same seven operations at every stage', () => {
  for (const stage of ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'] as const) {
    const { unmount } = render(view(undefined, { ...applicant, stage }))
    const detail = screen.getByRole('dialog')
    const toggle = within(detail).getByLabelText('다른 작업')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(menuItems(detail)).toBeNull()
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(menuItems(detail)).toEqual(MENU_ITEMS)
    unmount()
  }
})

test('a form picked from the ⋯ menu opens alone at the end of the left column and takes the focus', async () => {
  render(view())
  const detail = screen.getByRole('dialog')
  const toggle = within(detail).getByLabelText('다른 작업')
  const shown = () =>
    within(detail)
      .queryAllByRole('form')
      .map((form) => form.getAttribute('aria-label'))
      .sort()
  // No form of the menu, nor another stage's work, is shown before it is asked for.
  const before = shown()
  for (const name of [...MENU_ITEMS, '입사 관리', '오퍼 관리']) expect(before).not.toContain(name)
  fireEvent.click(toggle)
  fireEvent.click(within(detail).getByRole('button', { name: '지원 정보 편집' }))
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(menuItems(detail)).toBeNull()
  expect(shown()).toEqual([...before, '지원 정보 편집'].sort())
  const profile = detail.querySelector<HTMLElement>('form[aria-label="지원 정보 편집"]')!
  await waitFor(() => expect(within(profile).getByLabelText('이름')).toHaveFocus())
  expect(profile.closest('details')).toHaveAttribute('open')
  expect(detail.querySelector('aside')!.parentElement!.previousElementSibling).toContainElement(
    profile,
  )
  // The next pick replaces it.
  fireEvent.click(toggle)
  fireEvent.click(within(detail).getByRole('button', { name: '보관·복원' }))
  expect(shown()).toEqual([...before, '보관·복원'].sort())
})

test('the ⋯ menu closes on Escape and on a press outside it, returns focus to its button and leaves the panel open', async () => {
  const onClose = vi.fn()
  render(view(undefined, applicant, '2026-10-07', onClose))
  const detail = screen.getByRole('dialog')
  const toggle = within(detail).getByRole('button', { name: '다른 작업' })
  fireEvent.click(toggle)
  const item = within(detail).getByRole('button', { name: '지원 정보 편집' })
  item.focus()
  fireEvent.keyDown(item, { key: 'Escape' })
  expect(menuItems(detail)).toBeNull()
  expect(toggle).toHaveFocus()
  expect(onClose).not.toHaveBeenCalled()
  fireEvent.click(toggle)
  within(detail).getByRole('button', { name: '지원 건 삭제' }).focus()
  fireEvent.pointerDown(within(detail).getByRole('heading', { name: applicant.name }))
  expect(menuItems(detail)).toBeNull()
  await waitFor(() => expect(toggle).toHaveFocus())
  expect(onClose).not.toHaveBeenCalled()
})

test('단계 정정 in the menu asks for the correction and names the menu button as the place focus returns to', () => {
  const onCorrection = vi.fn()
  render(view(undefined, applicant, '2026-10-07', () => {}, { onCorrection }))
  const detail = screen.getByRole('dialog')
  const toggle = within(detail).getByRole('button', { name: '다른 작업' })
  expect(within(detail).queryByRole('button', { name: '단계 수정' })).not.toBeInTheDocument()
  fireEvent.click(toggle)
  fireEvent.click(within(detail).getByRole('button', { name: '단계 정정' }))
  expect(onCorrection).toHaveBeenCalledExactlyOnceWith(toggle)
  expect(menuItems(detail)).toBeNull()
})

test('a shortcut to a form the stage does not show focuses it only after it is shown', async () => {
  const hiddenAtFocus: boolean[] = []
  const focus = HTMLElement.prototype.focus
  HTMLElement.prototype.focus = function (...args) {
    if (this.closest('[data-operation-title="입사 관리"]'))
      hiddenAtFocus.push(Boolean(this.closest('[hidden]')))
    return focus.apply(this, args)
  }
  try {
    render(view('입사 관리'))
    const detail = screen.getByRole('dialog')
    const form = await within(detail).findByRole('form', { name: '입사 관리' })
    await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
    expect(form.closest('details')).toHaveAttribute('open')
    expect(hiddenAtFocus.length).toBeGreaterThan(0)
    expect(hiddenAtFocus.every((hidden) => !hidden)).toBe(true)
  } finally {
    HTMLElement.prototype.focus = focus
  }
})

test('the archive shortcut opens its form for a rejected applicant, with no tabs', async () => {
  render(view('보관·복원', { ...applicant, stage: 'REJECTED' }))
  const detail = screen.getByRole('dialog')
  expect(await within(detail).findByRole('form', { name: '보관·복원' })).toBeInTheDocument()
  expect(within(detail).queryByRole('tab')).not.toBeInTheDocument()
})

test('연락 기록 is written inside the collapsed 기록 at every stage', () => {
  for (const stage of ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'] as const) {
    const { unmount } = render(view(undefined, { ...applicant, stage }))
    const detail = screen.getByRole('dialog')
    const records = within(detail)
      .getByText(/^기록 \d+$/)
      .closest('details')!
    expect(records).not.toHaveAttribute('open')
    expect(records).toContainElement(
      detail.querySelector<HTMLElement>('[data-operation-title="연락 기록"] form'),
    )
    unmount()
  }
})

test('an ended applicant keeps the next action of its open work, with no stage move and no 진행 status', () => {
  render(
    view(undefined, {
      ...applicant,
      stage: 'REJECTED',
      followUps: [{ id: 'task-1', label: '결과 통보', dueDate: '2026-10-06', done: false }],
    }),
  )
  const detail = screen.getByRole('dialog')
  const work = within(detail).getByRole('heading', { name: '다음 할 일' })
    .nextElementSibling as HTMLElement
  expect(within(work).getByRole('button', { name: '후속 업무 처리' })).toBeInTheDocument()
  expect(work).toHaveTextContent('2026.10.06')
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  expect(within(detail).queryByText('지원 상태', { selector: 'dt' })).not.toBeInTheDocument()
  expect(detail.querySelector('dl')).not.toHaveTextContent('진행')
  expect(detail).not.toHaveTextContent('지원 상태:')
  // The work comes first, the applicant's facts sit in the side box with no heading, and the history is inside 기록.
  expect(
    within(detail)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(['다음 할 일', '요건', '일정'])
  const records = within(detail)
    .getByText(/^기록 \d+$/)
    .closest('details')!
  expect(records).toContainElement(within(detail).getByRole('list'))
  expect(within(detail).getByRole('complementary', { name: '지원 정보' })).toContainElement(
    detail.querySelector('dl'),
  )
})

test('the side box shows the résumé links and who the applicant is, and nothing the head already says', () => {
  const first = render(view())
  const side = () =>
    within(screen.getByRole('dialog')).getByRole('complementary', { name: '지원 정보' })
  const rows = () =>
    Array.from(side().querySelectorAll('dl > div'), (row) =>
      Array.from(row.children, (cell) => cell.textContent),
    )
  for (const [name, href] of [
    ['이력서', 'https://example.com/resumes/applicant-001.pdf'],
    ['포트폴리오', 'https://example.com/portfolios/applicant-001'],
  ]) {
    const link = within(side()).getByRole('link', { name })
    expect(link).toHaveAttribute('href', href)
    expect(link).toHaveAttribute('target', '_blank')
  }
  expect(rows()).toEqual([
    ['경력', '1년 · 스튜디오 온'],
    ['기술', 'React · TypeScript · 웹 접근성'],
    ['희망 연봉', '3,600만 원'],
    ['입사 가능', '2026.10.21'],
    ['지원 경로', '직접 지원'],
    ['담당', '김하나'],
  ])
  const detail = screen.getByRole('dialog')
  expect(detail).not.toHaveTextContent('포지션별 전형 기준')
  expect(detail).not.toHaveTextContent('이 지원자의 다른 지원')
  first.unmount()
  // A fact without a value has no row, a missing link no link, and an applicant with neither no link line.
  render(
    view(undefined, {
      ...applicant,
      experienceYears: 0,
      currentCompany: undefined,
      skills: [],
      desiredSalary: undefined,
      availableFrom: undefined,
      source: undefined,
      resumeUrl: undefined,
      portfolioUrl: undefined,
    }),
  )
  expect(rows()).toEqual([['담당', '김하나']])
  expect(within(side()).queryByRole('link')).not.toBeInTheDocument()
  expect(side().firstElementChild).toBe(side().querySelector('dl'))
})

test('an application on hold or withdrawn says so on the line under the steps', () => {
  render(view(undefined, { ...applicant, lifecycle: 'ON_HOLD', lifecycleReason: '지원자 요청' }))
  const detail = screen.getByRole('dialog')
  const steps = within(detail).getByRole('list', { name: '전형' })
  expect(steps.nextElementSibling).toHaveTextContent('보류 · 지원자 요청')
  expect(within(detail).getByRole('complementary', { name: '지원 정보' })).not.toHaveTextContent(
    '보류',
  )
})

test('a memo typed under the record list is saved through the work save and keeps its text when the save fails', async () => {
  const saves: unknown[] = []
  let problem: string | null = null
  render(
    view(undefined, applicant, '2026-10-07', () => {}, {
      onOperation: async (operation, actor) => {
        saves.push([operation, actor])
        return problem
      },
    }),
  )
  const detail = screen.getByRole('dialog')
  const records = within(detail)
    .getByText(/^기록 \d+$/)
    .closest('details')!
  records.open = true
  const memo = within(records).getByRole('textbox', { name: '메모' })
  expect(memo).toHaveAttribute('placeholder', '메모')
  fireEvent.change(memo, { target: { value: ' 퇴사 가능일 1.15 ' } })
  fireEvent.click(within(records).getByRole('button', { name: '추가' }))
  await waitFor(() => expect(memo).toHaveValue(''))
  expect(saves).toEqual([
    [
      {
        kind: 'work',
        owner: applicant.owner,
        dueDate: applicant.dueDate,
        nextAction: applicant.nextAction,
        note: '퇴사 가능일 1.15',
      },
      '김하나',
    ],
  ])
  problem = '저장에 실패했습니다.'
  fireEvent.change(memo, { target: { value: '다시 적은 메모' } })
  fireEvent.click(within(records).getByRole('button', { name: '추가' }))
  expect(await within(records).findByRole('alert')).toHaveTextContent('저장에 실패했습니다.')
  expect(memo).toHaveValue('다시 적은 메모')
})

test('the frame shows the position, team, hired of goal, applied date, contact links and the hiring steps', () => {
  const hired = { ...applicant, id: 'applicant-hired', stage: 'HIRED' as const }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantDetail
        today="2026-10-07"
        applicant={applicant}
        applications={[applicant, hired]}
        positions={SEED_POSITIONS}
        actor="김하나"
        isPending={false}
        feedbackPending={false}
        onClose={() => {}}
        onMove={() => {}}
        onCorrection={() => {}}
        onSubmitFeedback={() => {}}
        onOperation={async () => null}
        onRelatedSelect={() => {}}
      />
    </QueryClientProvider>,
  )
  const detail = screen.getByRole('dialog', { name: applicant.name })
  const context = within(detail).getByRole('heading', { name: applicant.name }).nextElementSibling!
  expect(Array.from(context.children, (item) => item.textContent)).toEqual([
    '프론트엔드 개발자',
    '웹플랫폼팀',
    '최종합격 1 / 목표 3',
    `${applicant.appliedAt.slice(5, 10).replace('-', '.')} 지원`,
  ])
  expect(within(detail).getByRole('link', { name: '이메일' })).toHaveAttribute(
    'href',
    `mailto:${applicant.email}`,
  )
  expect(within(detail).getByRole('link', { name: '전화' })).toHaveAttribute(
    'href',
    `tel:${applicant.phone}`,
  )
  const steps = within(within(detail).getByRole('list', { name: '전형' })).getAllByRole('listitem')
  expect(steps.map((step) => step.textContent)).toEqual(['서류', '면접', '처우', '입사'])
  expect(steps.map((step) => step.getAttribute('aria-current'))).toEqual(['step', null, null, null])
  // The stage move is the last row of the panel.
  const move = within(detail).getByRole('group', { name: '현재 채용 단계' })
  expect(within(move).getByLabelText('이동할 단계')).toHaveValue('INTERVIEW')
  expect(within(move).getByRole('button', { name: '이동' })).toBeEnabled()
  expect(detail.lastElementChild).toBe(move)
  // 기록 is one list of the history and the memos, and counts its rows.
  const count = applicant.timeline!.length + applicant.notes!.length
  const records = within(detail).getByText(`기록 ${count}`).closest('details')!
  expect(records).not.toHaveAttribute('open')
  const rows = within(records).getAllByRole('listitem')
  expect(rows).toHaveLength(count)
  expect(Array.from(rows[0]!.children, (cell) => cell.textContent)).toEqual([
    applicant.notes![1]!.createdAt.slice(5).replace('-', '.'),
    `메모 · ${applicant.notes![1]!.text}`,
    applicant.notes![1]!.author,
  ])
  expect(rows.at(-1)).toHaveTextContent('지원 · 직접 지원')
  // The other application of the same person is offered under the side box.
  expect(within(detail).getByText('이 지원자의 다른 지원')).toBeInTheDocument()
})

test('a rejected applicant gets one line saying where they left, instead of the steps', () => {
  render(
    view(undefined, {
      ...applicant,
      stage: 'REJECTED',
      rejectionReason: '직무 경험 부족',
      timeline: [
        { id: 't1', at: '2026-09-20', toStage: 'DOCUMENT_REVIEW', label: '지원서 접수' },
        {
          id: 't2',
          at: '2026-09-25',
          fromStage: 'DOCUMENT_REVIEW',
          toStage: 'INTERVIEW',
          label: '서류검토 → 면접',
        },
        {
          id: 't3',
          at: '2026-10-01',
          fromStage: 'INTERVIEW',
          toStage: 'REJECTED',
          rejectionReason: '직무 경험 부족',
          label: '면접 → 불합격',
        },
      ],
    }),
  )
  const detail = screen.getByRole('dialog')
  expect(within(detail).getByText('면접에서 불합격')).toHaveTextContent(
    '면접에서 불합격 · 10.01 · 직무 경험 부족',
  )
  expect(within(detail).queryByRole('list', { name: '전형' })).not.toBeInTheDocument()
  // Three history rows and the two memos; the reason rides on the row of the move.
  const records = within(detail).getByText('기록 5').closest('details')!
  expect(within(records).getByText('면접 → 불합격 · 직무 경험 부족')).toBeInTheDocument()
})

test('PR #40 R1: Tab and Shift+Tab go round inside the panel instead of leaving it', () => {
  render(view())
  const detail = screen.getByRole('dialog')
  const close = within(detail).getByRole('button', { name: '상세 패널 닫기' })
  const first = within(detail).getByRole('link', { name: '이메일' })
  const last = within(detail).getByRole('button', { name: '이동' })
  expect(close).toHaveFocus()
  // In the middle the browser moves focus itself.
  expect(fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })).toBe(true)
  first.focus()
  expect(fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })).toBe(false)
  expect(last).toHaveFocus()
  expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(false)
  expect(first).toHaveFocus()
  // A click on plain text leaves focus on the panel itself; Shift+Tab from there stays inside too.
  detail.focus()
  expect(detail).toHaveFocus()
  expect(fireEvent.keyDown(detail, { key: 'Tab', shiftKey: true })).toBe(false)
  expect(last).toHaveFocus()
  expect(detail.contains(document.activeElement)).toBe(true)
})

test('연락 기록 is written inside the collapsed 기록, and the next action that needs it opens 기록', async () => {
  render(view(undefined, { ...applicant, talentPool: true, reconnectDate: '2026-10-07' }))
  const detail = screen.getByRole('dialog')
  const records = within(detail)
    .getByText(/^기록 \d+$/)
    .closest('details')!
  const form = within(detail).getByRole('form', { name: '연락 기록' })
  expect(records).toContainElement(form)
  expect(records).not.toHaveAttribute('open')
  fireEvent.click(within(detail).getByRole('button', { name: '재연락 기록' }))
  await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
  expect(records).toHaveAttribute('open')
})

test('the next action follows the screen date', () => {
  const item = { ...applicant, talentPool: true, reconnectDate: '2026-10-10' }
  const next = () =>
    within(
      within(screen.getByRole('dialog')).getByRole('heading', { name: '다음 할 일' })
        .nextElementSibling as HTMLElement,
    ).getByRole('button').textContent
  const first = render(view(undefined, item, '2026-10-09'))
  expect(next()).toBe(getApplicantWork(item, '2026-10-09')?.label)
  expect(next()).not.toBe('재연락 기록')
  first.unmount()
  render(view(undefined, item, '2026-10-10'))
  expect(next()).toBe('재연락 기록')
})

test('opens as a modal and closes on Escape, the close button and a backdrop click only', () => {
  const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
  const onClose = vi.fn()
  try {
    const first = render(view(undefined, applicant, '2026-10-07', onClose))
    const detail = () => screen.getByRole('dialog')
    expect(showModal).toHaveBeenCalledTimes(1)
    expect(within(detail()).getByRole('button', { name: '상세 패널 닫기' })).toHaveFocus()
    // A click inside the panel, or a drag that only ends on the backdrop, keeps it open.
    fireEvent.click(within(detail()).getByRole('heading', { name: applicant.name }))
    fireEvent.mouseDown(within(detail()).getByRole('heading', { name: applicant.name }))
    fireEvent.click(detail(), { clientX: 10, clientY: 10 })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.mouseDown(detail(), { clientX: 10, clientY: 10 })
    fireEvent.click(detail(), { clientX: 10, clientY: 10 })
    expect(onClose).toHaveBeenCalledTimes(1)
    first.unmount()
    const second = render(view(undefined, applicant, '2026-10-07', onClose))
    fireEvent.keyDown(detail(), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(2)
    second.unmount()
    render(view(undefined, applicant, '2026-10-07', onClose))
    fireEvent.click(within(detail()).getByRole('button', { name: '상세 패널 닫기' }))
    expect(onClose).toHaveBeenCalledTimes(3)
  } finally {
    showModal.mockRestore()
  }
})

const FE_REQUIREMENTS = SEED_POSITIONS[0]!.requirements!
const screened = (patch: Partial<NonNullable<Applicant['evaluations']>[number]> = {}): Applicant => ({
  ...applicant,
  evaluations: [
    {
      ...applicant.evaluations![0]!,
      status: 'SUBMITTED',
      submittedAt: '2026-10-06',
      result: 'PASS',
      judgements: [
        { requirement: 'React 3년 이상', verdict: 'UNMET', note: '경력 1년' },
        { requirement: 'TypeScript', verdict: 'MET', note: '이력서 · TypeScript' },
        { requirement: '웹 접근성', verdict: 'UNKNOWN' },
        { requirement: '디자인 시스템', verdict: 'MET', note: '포트폴리오' },
      ],
      ...patch,
    },
  ],
})

test('요건 lists the requirements of the position with the newest verdict and its ground on each', () => {
  render(view(undefined, screened()))
  const detail = screen.getByRole('dialog')
  const block = within(detail).getByRole('heading', { name: '요건' }).parentElement!
  const rows = [...block.querySelectorAll('[class*="rqRead"]')].map((row) =>
    [...row.children].map((cell) => cell.getAttribute('aria-label') ?? cell.textContent),
  )
  expect(rows).toEqual([
    ['React 3년 이상', '서류 · 미충족', '경력 1년'],
    ['TypeScript', '서류 · 충족', '이력서 · TypeScript'],
    ['웹 접근성', '서류 · 미확인'],
    ['디자인 시스템', '서류 · 충족', '포트폴리오'],
    ['성능 최적화', '미평가'],
  ])
  expect(within(block).getByText('필수')).toBeInTheDocument()
  // 우대 is folded under its count and open while reading.
  const nice = within(block).getByText('우대 2').closest('details')!
  expect(nice).toHaveAttribute('open')
  expect(nice.querySelectorAll('[class*="rqRead"]')).toHaveLength(2)
  expect(detail).not.toHaveTextContent(/\d점/)
  expect(within(detail).queryByRole('form', { name: /피드백$/ })).not.toBeInTheDocument()
})

test('요건 is shown at every stage, before any evaluation too', () => {
  for (const stage of ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'] as const) {
    const { unmount } = render(view(undefined, { ...applicant, stage, evaluations: [] }))
    const detail = screen.getByRole('dialog')
    const block = within(detail).getByRole('heading', { name: '요건' }).parentElement!
    expect(within(block).getAllByRole('img', { name: '미평가' })).toHaveLength(
      FE_REQUIREMENTS.must.length + FE_REQUIREMENTS.nice.length,
    )
    unmount()
  }
})

test('the evaluation form takes a verdict and a ground per requirement and a result, with no score and no reviewer to pick', () => {
  const onSubmitFeedback = vi.fn()
  render(view(undefined, applicant, '2026-10-07', () => {}, { onSubmitFeedback }))
  const detail = screen.getByRole('dialog')
  const form = within(detail).getByRole('form', { name: '서류검토 피드백' })
  // The form stands where the requirement block would be.
  expect(within(detail).queryByRole('heading', { name: '요건' })).not.toBeInTheDocument()
  expect(form.querySelector('[class*="rqHead"]')).toHaveTextContent('충족미충족미확인근거')
  expect(
    within(form)
      .getAllByRole('radiogroup')
      .map((group) => group.getAttribute('aria-label')),
  ).toEqual([...FE_REQUIREMENTS.must, ...FE_REQUIREMENTS.nice, '평가 결과'])
  for (const group of within(form).getAllByRole('radiogroup').slice(0, -1))
    expect(
      within(group)
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('aria-label')),
    ).toEqual(['충족', '미충족', '미확인'])
  expect(
    within(within(form).getByRole('radiogroup', { name: '평가 결과' }))
      .getAllByRole('radio')
      .map((radio) => radio.parentElement!.textContent),
  ).toEqual(['합격', '보류', '불합격'])
  expect(within(form).getByText('우대 2').closest('details')).not.toHaveAttribute('open')
  expect(within(form).queryByRole('spinbutton')).not.toBeInTheDocument()
  expect(within(form).queryByRole('combobox')).not.toBeInTheDocument()
  expect(within(form).queryByLabelText(/평가자|점수|코멘트/)).not.toBeInTheDocument()

  // No result: nothing is saved.
  fireEvent.submit(form)
  expect(onSubmitFeedback).not.toHaveBeenCalled()
  // 보류 asks what to check next and is not saved without it.
  expect(within(form).queryByLabelText('다음에 확인할 것')).not.toBeInTheDocument()
  fireEvent.click(within(form).getByRole('radio', { name: '보류' }))
  const nextCheck = within(form).getByLabelText('다음에 확인할 것')
  expect(nextCheck).toBeRequired()
  fireEvent.submit(form)
  fireEvent.change(nextCheck, { target: { value: '   ' } })
  fireEvent.submit(form)
  expect(onSubmitFeedback).not.toHaveBeenCalled()

  fireEvent.click(
    within(within(form).getByRole('radiogroup', { name: 'TypeScript' })).getByRole('radio', {
      name: '충족',
    }),
  )
  fireEvent.change(within(form).getByLabelText('TypeScript 근거'), {
    target: { value: ' 이력서 · TypeScript ' },
  })
  fireEvent.click(
    within(within(form).getByRole('radiogroup', { name: 'React 3년 이상' })).getByRole('radio', {
      name: '미충족',
    }),
  )
  fireEvent.change(nextCheck, { target: { value: ' 과제 결과 확인 ' } })
  fireEvent.submit(form)
  // Every requirement is sent once, an unchosen one as 미확인, and the reviewer is the one working now.
  expect(onSubmitFeedback).toHaveBeenCalledExactlyOnceWith(applicant.evaluations![0]!.id, {
    reviewer: '김하나',
    judgements: [
      { requirement: 'React 3년 이상', verdict: 'UNMET', note: undefined },
      { requirement: 'TypeScript', verdict: 'MET', note: '이력서 · TypeScript' },
      { requirement: '웹 접근성', verdict: 'UNKNOWN', note: undefined },
      { requirement: '디자인 시스템', verdict: 'UNKNOWN', note: undefined },
      { requirement: '성능 최적화', verdict: 'UNKNOWN', note: undefined },
    ],
    result: 'HOLD',
    nextCheck: '과제 결과 확인',
    correctionReason: undefined,
  })
  // Another result drops what was left to check.
  fireEvent.click(within(form).getByRole('radio', { name: '합격' }))
  expect(within(form).queryByLabelText('다음에 확인할 것')).not.toBeInTheDocument()
  fireEvent.submit(form)
  expect(onSubmitFeedback).toHaveBeenLastCalledWith(
    applicant.evaluations![0]!.id,
    expect.objectContaining({ result: 'PASS', nextCheck: undefined }),
  )
})

test('the evaluation form of the next stage starts from the verdicts and grounds saved before, naming their stage', () => {
  const onSubmitFeedback = vi.fn()
  const interviewing: Applicant = {
    ...screened(),
    stage: 'INTERVIEW',
    evaluations: [
      { ...screened().evaluations![0]!, active: false },
      {
        id: 'interview-evaluation',
        type: 'INTERVIEW',
        status: 'PENDING',
        reviewer: '이서준',
        dueDate: '2026-10-07',
      },
    ],
  }
  render(view(undefined, interviewing, '2026-10-07', () => {}, { onSubmitFeedback }))
  const form = within(screen.getByRole('dialog')).getByRole('form', { name: '면접 1회차 피드백' })
  const checked = (name: string) =>
    within(within(form).getByRole('radiogroup', { name }))
      .getAllByRole('radio')
      .find((radio) => (radio as HTMLInputElement).checked)
      ?.getAttribute('aria-label')
  expect(FE_REQUIREMENTS.must.concat(FE_REQUIREMENTS.nice).map(checked)).toEqual([
    '미충족',
    '충족',
    '미확인',
    '충족',
    undefined,
  ])
  expect(within(form).getByLabelText('React 3년 이상 근거')).toHaveValue('경력 1년')
  expect(within(form).getByLabelText('디자인 시스템 근거')).toHaveValue('포트폴리오')
  expect(within(form).getByLabelText('성능 최적화 근거')).toHaveValue('')
  // A requirement judged before carries the name of that stage; one never judged does not.
  expect(within(form).getByRole('radiogroup', { name: 'TypeScript' })).toHaveTextContent(
    'TypeScript서류',
  )
  expect(within(form).getByRole('radiogroup', { name: '성능 최적화' })).not.toHaveTextContent('서류')
  // A first evaluation of the stage needs no correction reason.
  expect(within(form).queryByLabelText('수정 사유')).not.toBeInTheDocument()

  fireEvent.click(
    within(within(form).getByRole('radiogroup', { name: '웹 접근성' })).getByRole('radio', {
      name: '충족',
    }),
  )
  fireEvent.change(within(form).getByLabelText('웹 접근성 근거'), { target: { value: '면접 확인' } })
  fireEvent.click(within(form).getByRole('radio', { name: '불합격' }))
  fireEvent.submit(form)
  expect(onSubmitFeedback).toHaveBeenCalledExactlyOnceWith('interview-evaluation', {
    reviewer: '김하나',
    judgements: [
      { requirement: 'React 3년 이상', verdict: 'UNMET', note: '경력 1년' },
      { requirement: 'TypeScript', verdict: 'MET', note: '이력서 · TypeScript' },
      { requirement: '웹 접근성', verdict: 'MET', note: '면접 확인' },
      { requirement: '디자인 시스템', verdict: 'MET', note: '포트폴리오' },
      { requirement: '성능 최적화', verdict: 'UNKNOWN', note: undefined },
    ],
    result: 'FAIL',
    nextCheck: undefined,
    correctionReason: undefined,
  })
})

test('평가 수정 reopens the submitted evaluation of this stage with its own values and asks for the reason', () => {
  const onSubmitFeedback = vi.fn()
  const item = screened({ result: 'HOLD', nextCheck: '과제 결과 확인' })
  render(view(undefined, item, '2026-10-07', () => {}, { onSubmitFeedback }))
  const detail = screen.getByRole('dialog')
  fireEvent.click(within(detail).getByRole('button', { name: '평가 수정' }))
  const form = within(detail).getByRole('form', { name: '서류검토 피드백' })
  expect(within(form).getByRole('radio', { name: '보류' })).toBeChecked()
  expect(within(form).getByLabelText('다음에 확인할 것')).toHaveValue('과제 결과 확인')
  expect(within(form).getByLabelText('React 3년 이상 근거')).toHaveValue('경력 1년')
  const reason = within(form).getByLabelText('수정 사유')
  expect(reason).toBeRequired()
  fireEvent.click(within(form).getByRole('radio', { name: '합격' }))
  fireEvent.change(reason, { target: { value: ' 과제 통과 ' } })
  fireEvent.submit(form)
  expect(onSubmitFeedback).toHaveBeenCalledExactlyOnceWith(
    item.evaluations![0]!.id,
    expect.objectContaining({
      reviewer: '김하나',
      result: 'PASS',
      nextCheck: undefined,
      correctionReason: '과제 통과',
    }),
  )
})
