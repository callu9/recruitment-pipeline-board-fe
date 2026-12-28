import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import { ApplicantDetail } from './ApplicantDetail'
import type { Applicant } from '../model/applicant.types'
import { getApplicantWork, type ApplicantWorkTarget } from '../model/applicantWork'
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
  initialTarget?: ApplicantWorkTarget,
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

test('the ⋯ menu lists the same seven operations at every stage, after 단계 이동 while the evaluation form has the foot', () => {
  for (const stage of ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'HIRED', 'REJECTED'] as const) {
    const { unmount } = render(view(undefined, { ...applicant, stage }))
    const detail = screen.getByRole('dialog')
    const toggle = within(detail).getByLabelText('다른 작업')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(menuItems(detail)).toBeNull()
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    // The applicant's 서류 evaluation waits only while they are in 서류.
    expect(menuItems(detail)).toEqual(
      stage === 'DOCUMENT_REVIEW' ? ['단계 이동', ...MENU_ITEMS] : MENU_ITEMS,
    )
    unmount()
  }
})

test('단계 이동 in the menu hands the foot to the move row until the evaluation is edited again', async () => {
  const onMove = vi.fn()
  render(view(undefined, applicant, '2026-10-07', () => {}, { onMove }))
  const detail = screen.getByRole('dialog')
  const toggle = within(detail).getByLabelText('다른 작업')
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  fireEvent.click(toggle)
  fireEvent.click(within(detail).getByRole('button', { name: '단계 이동' }))
  const move = within(detail).getByRole('group', { name: '현재 채용 단계' })
  expect(detail.lastElementChild).toBe(move)
  await waitFor(() => expect(within(move).getByLabelText('이동할 단계')).toHaveFocus())
  // The rows of the evaluation stay; its result and save wait, and the menu is the seven again.
  expect(within(detail).getByRole('form', { name: '서류검토 피드백' })).toBeInTheDocument()
  expect(within(detail).queryByRole('button', { name: '평가 저장' })).not.toBeInTheDocument()
  fireEvent.click(toggle)
  expect(menuItems(detail)).toEqual(MENU_ITEMS)
  fireEvent.click(toggle)
  fireEvent.click(within(move).getByRole('button', { name: '이동' }))
  expect(onMove).toHaveBeenCalledExactlyOnceWith('INTERVIEW', expect.any(HTMLButtonElement))
  fireEvent.click(
    within(within(detail).getByRole('radiogroup', { name: 'TypeScript' })).getByRole('radio', {
      name: '충족',
    }),
  )
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  expect(within(detail).getByRole('button', { name: '평가 저장' })).toBeInTheDocument()
})

test('a form picked from the ⋯ menu opens alone under the block of the left column and takes the focus', async () => {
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
  expect(within(detail).getAllByRole('heading', { level: 3 })[0]!.parentElement).toContainElement(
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

test('review 1: Escape with the ⋯ menu open closes only the menu wherever the focus is, and focus leaving the menu closes it', async () => {
  const onClose = vi.fn()
  render(view(undefined, applicant, '2026-10-07', onClose))
  const detail = screen.getByRole('dialog')
  const toggle = within(detail).getByRole('button', { name: '다른 작업' })
  // Escape from outside the menu box: the menu closes, its button takes the focus, the panel stays.
  fireEvent.click(toggle)
  act(() => detail.focus())
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  fireEvent.keyDown(detail, { key: 'Escape' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(menuItems(detail)).toBeNull()
  expect(toggle).toHaveFocus()
  expect(onClose).not.toHaveBeenCalled()
  // Tab from the last item lands on the close button: the menu is closed by then, so the next Escape is the panel's.
  fireEvent.click(toggle)
  act(() => within(detail).getByRole('button', { name: '지원 건 삭제' }).focus())
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  act(() => within(detail).getByRole('button', { name: '상세 패널 닫기' }).focus())
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(menuItems(detail)).toBeNull()
  expect(onClose).not.toHaveBeenCalled()
  // A press on another control closes the menu and leaves the focus on what was pressed.
  fireEvent.click(toggle)
  const mail = within(detail).getByRole('link', { name: '이메일' })
  fireEvent.pointerDown(mail)
  act(() => mail.focus())
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await act(() => new Promise(requestAnimationFrame))
  expect(mail).toHaveFocus()
  fireEvent.keyDown(mail, { key: 'Escape' })
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('review 1: 연락 기록 is one of the operation forms: opening it closes the form picked before and the other way round, and the drafts stay', async () => {
  render(view())
  const detail = screen.getByRole('dialog')
  const toggle = within(detail).getByLabelText('다른 작업')
  const opened = () =>
    [...detail.querySelectorAll<HTMLDetailsElement>('[data-operation-title]')]
      .filter((item) => item.open && !item.closest('[hidden]'))
      .map((item) => item.dataset.operationTitle)
  fireEvent.click(toggle)
  fireEvent.click(within(detail).getByRole('button', { name: '지원 정보 편집' }))
  await waitFor(() => expect(opened()).toEqual(['지원 정보 편집']))
  const name = within(
    detail.querySelector<HTMLElement>('form[aria-label="지원 정보 편집"]')!,
  ).getByLabelText('이름')
  fireEvent.change(name, { target: { value: '고친 이름' } })
  // Opened by its own title inside 기록.
  const contact = detail.querySelector<HTMLDetailsElement>('[data-operation-title="연락 기록"]')!
  fireEvent.click(contact.querySelector('summary')!)
  await waitFor(() => expect(opened()).toEqual(['연락 기록']))
  const channel = within(contact).getByLabelText('연락 채널')
  fireEvent.change(channel, { target: { value: '전화' } })
  // The form picked next closes it again; neither lost what was typed.
  fireEvent.click(toggle)
  fireEvent.click(within(detail).getByRole('button', { name: '지원 정보 편집' }))
  await waitFor(() => expect(opened()).toEqual(['지원 정보 편집']))
  expect(name).toHaveValue('고친 이름')
  expect(channel).toHaveValue('전화')
  // With only 연락 기록 open, the left column gets no empty block.
  fireEvent.click(contact.querySelector('summary')!)
  await waitFor(() => expect(opened()).toEqual(['연락 기록']))
  expect(name.closest('[hidden]')).not.toBeNull()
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

test('an ended applicant keeps its open work as the block, with no stage move and no 진행 status', () => {
  render(
    view(undefined, {
      ...applicant,
      stage: 'REJECTED',
      followUps: [{ id: 'task-1', label: '결과 통보', dueDate: '2026-10-06', done: false }],
    }),
  )
  const detail = screen.getByRole('dialog')
  const headings = within(detail).getAllByRole('heading', { level: 3 })
  const block = headings[0]!.parentElement!
  expect(Array.from(headings[0]!.childNodes, (node) => node.textContent)).toEqual([
    '후속 업무 처리',
    '1일 지연',
  ])
  expect(headings[0]!.lastElementChild).toHaveAttribute('data-tone', 'late')
  expect(within(block).getByRole('listitem')).toHaveTextContent('결과 통보 · 2026.10.06')
  expect(
    within(block)
      .getAllByRole('button')
      .map((button) => button.textContent),
  ).toEqual(['후속 업무 관리'])
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  expect(within(detail).queryByRole('button', { name: '평가 저장' })).not.toBeInTheDocument()
  expect(within(detail).queryByText('지원 상태', { selector: 'dt' })).not.toBeInTheDocument()
  expect(detail.querySelector('dl')).not.toHaveTextContent('진행')
  expect(detail).not.toHaveTextContent('지원 상태:')
  // The work comes first, then the requirements; the applicant's facts sit in the side box with no heading, and the history is inside 기록.
  expect(headings.map((heading) => heading.firstChild!.textContent)).toEqual([
    '후속 업무 처리',
    '요건',
  ])
  const records = within(detail)
    .getByText(/^기록 \d+$/)
    .closest('details')!
  expect(records).toContainElement(within(records).getByRole('list'))
  expect(within(detail).getByRole('complementary', { name: '지원 정보' })).toContainElement(
    detail.querySelector('dl'),
  )
})

test('an ended applicant with nothing left to do has no block, only the requirements', () => {
  render(view(undefined, { ...applicant, stage: 'REJECTED' }))
  const detail = screen.getByRole('dialog')
  expect(
    within(detail)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(['요건'])
  expect(detail.querySelector('[class*="stageBlock"]')).not.toBeVisible()
  expect(detail.lastElementChild).toBe(
    within(detail)
      .getByText(/^기록 \d+$/)
      .closest('details'),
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
  // The evaluation waiting in this stage owns the last row of the panel: its result and its save.
  const foot = detail.lastElementChild as HTMLElement
  expect(within(foot).getByRole('radiogroup', { name: '평가 결과' })).toBeInTheDocument()
  expect(within(foot).getByRole('button', { name: '평가 저장' })).toBeEnabled()
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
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
  const last = within(detail).getByRole('button', { name: '평가 저장' })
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
  expect(within(detail).getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('재연락 기록')
  fireEvent.click(within(detail).getByRole('button', { name: '연락 기록' }))
  await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
  expect(records).toHaveAttribute('open')
})

test('opened on 연락 기록, the panel has the form open inside 기록 with the focus in it', async () => {
  render(view('연락 기록', { ...applicant, talentPool: true, reconnectDate: '2026-10-07' }))
  const form = within(screen.getByRole('dialog')).getByRole('form', { name: '연락 기록' })
  await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
  // The form itself, not only the 기록 it sits in: a browser takes the focus out of a closed one.
  const contact = form.closest('details')!
  expect(contact).toHaveAttribute('open')
  expect(contact.parentElement!.closest('details')).toHaveAttribute('open')
})

test('issue #51 4-3: opened on a form, the panel shows that form from its first pass with the focus on its first field', () => {
  const assignment = '포트폴리오 리뷰 과제'
  const positions = SEED_POSITIONS.map((position) =>
    position.id === applicant.positionId ? { ...position, assignment } : position,
  )
  const cases: Array<[ApplicantWorkTarget, Applicant]> = [
    ['후속 업무 관리', applicant],
    ['과제 관리', applicant],
    ['면접 일정 관리', { ...applicant, stage: 'INTERVIEW' }],
    ['오퍼 관리', { ...applicant, stage: 'OFFER' }],
    ['입사 관리', { ...applicant, stage: 'HIRED' }],
    ['지원 상태 관리', { ...applicant, lifecycle: 'ON_HOLD' }],
    ['담당 업무 편집', applicant],
    ['보관·복원', { ...applicant, stage: 'REJECTED' }],
  ]
  for (const [target, item] of cases) {
    const { unmount } = render(view(target, item, '2026-10-07', () => {}, { positions }))
    const form = within(screen.getByRole('dialog')).getByRole('form', { name: target })
    // No frame has passed since the render: a form shown only on a later pass is still hidden when the focus is sent to it, and a browser refuses that.
    expect(form.closest('[hidden]')).toBeNull()
    expect(form.closest('details')).toHaveAttribute('open')
    expect(
      form.querySelector('input:not([type="hidden"]), select, textarea'),
      `the first field of ${target}`,
    ).toHaveFocus()
    unmount()
  }
})

test('the title of the block follows the screen date', () => {
  const item = { ...applicant, talentPool: true, reconnectDate: '2026-10-10' }
  const next = () =>
    within(screen.getByRole('dialog')).getAllByRole('heading', { level: 3 })[0]!.firstChild!
      .textContent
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
const screened = (
  patch: Partial<NonNullable<Applicant['evaluations']>[number]> = {},
): Applicant => ({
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
  // The form stands where the requirement block would be, under the title of the block and its due date.
  expect(
    within(detail)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => Array.from(heading.childNodes, (node) => node.textContent)),
  ).toEqual([['평가 작성', '2일 지연']])
  expect(form.querySelector('[class*="rqHead"]')).toHaveTextContent('충족미충족미확인근거')
  expect(
    within(form)
      .getAllByRole('radiogroup')
      .map((group) => group.getAttribute('aria-label')),
  ).toEqual([...FE_REQUIREMENTS.must, ...FE_REQUIREMENTS.nice])
  for (const group of within(form).getAllByRole('radiogroup'))
    expect(
      within(group)
        .getAllByRole('radio')
        .map((radio) => radio.getAttribute('aria-label')),
    ).toEqual(['충족', '미충족', '미확인'])
  // The result and the save are the last row of the panel, and belong to the form.
  const foot = detail.lastElementChild as HTMLElement
  expect(
    within(within(foot).getByRole('radiogroup', { name: '평가 결과' }))
      .getAllByRole('radio')
      .map((radio) => radio.parentElement!.textContent),
  ).toEqual(['합격', '보류', '불합격'])
  for (const control of foot.querySelectorAll('input, button'))
    expect(control).toHaveAttribute('form', form.id)
  expect(within(foot).getByRole('button', { name: '평가 저장' })).toHaveAttribute('type', 'submit')
  expect(within(form).getByText('우대 2').closest('details')).not.toHaveAttribute('open')
  expect(within(form).queryByRole('spinbutton')).not.toBeInTheDocument()
  expect(within(form).queryByRole('combobox')).not.toBeInTheDocument()
  expect(within(form).queryByLabelText(/평가자|점수|코멘트/)).not.toBeInTheDocument()

  // No result: nothing is saved.
  fireEvent.submit(form)
  expect(onSubmitFeedback).not.toHaveBeenCalled()
  // 보류 asks what to check next and is not saved without it.
  expect(within(foot).queryByLabelText('다음에 확인할 것')).not.toBeInTheDocument()
  fireEvent.click(within(foot).getByRole('radio', { name: '보류' }))
  const nextCheck = within(foot).getByLabelText('다음에 확인할 것')
  expect(nextCheck).toBeRequired()
  expect(foot.firstElementChild).toBe(nextCheck)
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
  fireEvent.click(within(foot).getByRole('radio', { name: '합격' }))
  expect(within(foot).queryByLabelText('다음에 확인할 것')).not.toBeInTheDocument()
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
  const detail = screen.getByRole('dialog')
  const form = within(detail).getByRole('form', { name: '면접 1회차 피드백' })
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
  expect(within(form).getByRole('radiogroup', { name: '성능 최적화' })).not.toHaveTextContent(
    '서류',
  )
  // A first evaluation of the stage needs no correction reason.
  expect(within(form).queryByLabelText('수정 사유')).not.toBeInTheDocument()

  fireEvent.click(
    within(within(form).getByRole('radiogroup', { name: '웹 접근성' })).getByRole('radio', {
      name: '충족',
    }),
  )
  fireEvent.change(within(form).getByLabelText('웹 접근성 근거'), {
    target: { value: '면접 확인' },
  })
  fireEvent.click(within(detail).getByRole('radio', { name: '불합격' }))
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

test('after 보류 the block says what to check, and 다시 평가 reopens that evaluation with its values and asks for the reason', async () => {
  const onSubmitFeedback = vi.fn()
  const item = screened({ result: 'HOLD', nextCheck: '과제 결과 확인' })
  const show = (shown: Applicant) =>
    view(undefined, shown, '2026-10-07', () => {}, { onSubmitFeedback })
  const page = render(show(item))
  const detail = screen.getByRole('dialog')
  const block = within(detail).getAllByRole('heading', { level: 3 })[0]!.parentElement!
  expect(
    Array.from(block.querySelectorAll('dl > div'), (row) =>
      Array.from(row.children, (cell) => cell.textContent),
    ),
  ).toEqual([['확인할 것', '과제 결과 확인']])
  // A held applicant can still be moved; the requirements keep their place under the block.
  expect(within(detail).getByRole('group', { name: '현재 채용 단계' })).toBeInTheDocument()
  expect(within(detail).getByRole('heading', { name: '요건' })).toBeInTheDocument()
  expect(within(block).queryByRole('button', { name: '평가 수정' })).not.toBeInTheDocument()
  fireEvent.click(within(block).getByRole('button', { name: '다시 평가' }))
  const form = within(detail).getByRole('form', { name: '서류검토 피드백' })
  await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
  // The form takes the place of the requirements and of its own button, and the foot.
  expect(within(detail).queryByRole('heading', { name: '요건' })).not.toBeInTheDocument()
  expect(within(detail).queryByRole('button', { name: '다시 평가' })).not.toBeInTheDocument()
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  expect(within(detail).getByRole('radio', { name: '보류' })).toBeChecked()
  expect(within(detail).getByLabelText('다음에 확인할 것')).toHaveValue('과제 결과 확인')
  expect(within(form).getByLabelText('React 3년 이상 근거')).toHaveValue('경력 1년')
  const reason = within(form).getByLabelText('수정 사유')
  expect(reason).toBeRequired()
  fireEvent.click(within(detail).getByRole('radio', { name: '합격' }))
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
  // The correction is saved the same day: the day it was submitted stays, one revision is added. The form leaves all the same.
  page.rerender(
    show(screened({ result: 'PASS', revisions: [{ reviewer: '김하나', result: 'HOLD' }] })),
  )
  expect(within(detail).queryByRole('form', { name: '서류검토 피드백' })).not.toBeInTheDocument()
  expect(within(detail).getByRole('group', { name: '현재 채용 단계' })).toBeInTheDocument()
  expect(within(detail).getByRole('button', { name: '평가 수정' })).toBeInTheDocument()
})

test('review 1: a submitted evaluation of an earlier stage is a row of 기록 that opens read-only, and its 평가 수정 opens that evaluation in the block', async () => {
  const onSubmitFeedback = vi.fn()
  const past = screened({
    active: false,
    reviewer: '이서준',
    revisions: [
      {
        reviewer: '박민지',
        result: 'HOLD',
        nextCheck: '경력 기간 확인',
        submittedAt: '2026-10-05',
        reason: '경력 재확인',
        judgements: [{ requirement: 'React 3년 이상', verdict: 'UNKNOWN', note: '확인 중' }],
      },
    ],
  }).evaluations![0]!
  const item: Applicant = {
    ...applicant,
    stage: 'INTERVIEW',
    evaluations: [
      past,
      {
        id: 'interview-1',
        type: 'INTERVIEW',
        status: 'PENDING',
        dueDate: '2026-10-08',
        reviewer: '김하나',
      },
    ],
  }
  render(view(undefined, item, '2026-10-07', () => {}, { onSubmitFeedback }))
  const detail = screen.getByRole('dialog')
  // The block has the evaluation of this stage; the one of the stage before is nowhere but in 기록.
  expect(within(detail).getByRole('form', { name: '면접 1회차 피드백' })).toBeInTheDocument()
  const row = within(detail).getByRole('button', { name: /서류검토 · 합격/ })
  expect(row).toHaveTextContent('10.06서류검토 · 합격이서준')
  expect(row).toHaveAttribute('aria-expanded', 'false')
  expect(row.closest('details')).toBe(
    within(detail)
      .getByText(/^기록 \d+$/)
      .closest('details'),
  )
  expect(within(detail).queryByRole('button', { name: '평가 수정' })).not.toBeInTheDocument()
  // It opens in place and keeps the focus.
  act(() => row.focus())
  fireEvent.click(row)
  expect(row).toHaveAttribute('aria-expanded', 'true')
  expect(row).toHaveFocus()
  const opened = row.parentElement!
  const lists = [...opened.querySelectorAll('[class*="rqList"]')].map((list) =>
    [...list.querySelectorAll('[class*="rqRead"]')].map((line) =>
      [...line.children].map((cell) => cell.textContent),
    ),
  )
  expect(lists).toEqual([
    [
      ['React 3년 이상', '서류 · 미충족', '경력 1년'],
      ['TypeScript', '서류 · 충족', '이력서 · TypeScript'],
      ['웹 접근성', '서류 · 미확인'],
      ['디자인 시스템', '서류 · 충족', '포트폴리오'],
    ],
    // What it said before the correction, under the reason of the correction.
    [['React 3년 이상', '서류 · 미확인', '확인 중']],
  ])
  expect(within(opened).getByText('우대 1')).toBeInTheDocument()
  expect(
    within(opened).getByText('이전 평가: 보류 · 박민지 · 수정 사유: 경력 재확인'),
  ).toBeInTheDocument()
  expect(
    Array.from(opened.querySelectorAll('dl > div'), (line) =>
      Array.from(line.children, (cell) => cell.textContent),
    ),
  ).toEqual([['확인할 것', '경력 기간 확인']])
  // 평가 수정 puts that evaluation's form in the block, with its values and the reason field.
  fireEvent.click(within(opened).getByRole('button', { name: '평가 수정' }))
  const form = within(detail).getByRole('form', { name: '서류검토 피드백' })
  await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
  expect(within(detail).queryByRole('form', { name: '면접 1회차 피드백' })).not.toBeInTheDocument()
  expect(within(detail).getAllByRole('heading', { level: 3 })[0]!.parentElement).toContainElement(
    form,
  )
  expect(within(form).getByLabelText('React 3년 이상 근거')).toHaveValue('경력 1년')
  expect(within(detail).getByRole('radio', { name: '합격' })).toBeChecked()
  expect(within(opened).queryByRole('button', { name: '평가 수정' })).not.toBeInTheDocument()
  fireEvent.change(within(form).getByLabelText('수정 사유'), { target: { value: '근거 보완' } })
  fireEvent.click(within(detail).getByRole('radio', { name: '불합격' }))
  fireEvent.submit(form)
  expect(onSubmitFeedback).toHaveBeenCalledExactlyOnceWith(
    past.id,
    expect.objectContaining({ result: 'FAIL', correctionReason: '근거 보완', reviewer: '김하나' }),
  )
  // Closing the row again leaves the list as it was.
  fireEvent.click(row)
  expect(row).toHaveAttribute('aria-expanded', 'false')
  expect(opened.querySelector('[class*="rqList"]')).toBeNull()
})

test('once the evaluation is written the foot is the move row, set to the stage its result points to', () => {
  const onMove = vi.fn()
  const show = (item: Applicant) => view(undefined, item, '2026-10-07', () => {}, { onMove })
  const page = render(show(screened()))
  const detail = screen.getByRole('dialog')
  const stage = () =>
    within(within(detail).getByRole('group', { name: '현재 채용 단계' })).getByLabelText(
      '이동할 단계',
    )
  expect(detail.lastElementChild).toBe(
    within(detail).getByRole('group', { name: '현재 채용 단계' }),
  )
  expect(within(detail).queryByRole('form', { name: /피드백$/ })).not.toBeInTheDocument()
  // 합격 and 보류 point to the next stage, 불합격 to 불합격.
  expect(stage()).toHaveValue('INTERVIEW')
  page.rerender(show(screened({ result: 'HOLD', nextCheck: '과제 결과 확인' })))
  expect(stage()).toHaveValue('INTERVIEW')
  page.rerender(show(screened({ result: 'FAIL' })))
  expect(stage()).toHaveValue('REJECTED')
  // A stage picked by hand stays while the evaluation is the same one; a newer save picks again.
  fireEvent.change(stage(), { target: { value: 'INTERVIEW' } })
  page.rerender(show(screened({ result: 'FAIL' })))
  expect(stage()).toHaveValue('INTERVIEW')
  fireEvent.click(within(detail).getByRole('button', { name: '이동' }))
  expect(onMove).toHaveBeenCalledExactlyOnceWith('INTERVIEW', expect.any(HTMLButtonElement))
  // A correction saved the same day keeps its date and adds a revision.
  page.rerender(
    show(screened({ result: 'FAIL', revisions: [{ reviewer: '김하나', result: 'PASS' }] })),
  )
  expect(stage()).toHaveValue('REJECTED')
  // 평가 수정 is offered for a result that is not 보류.
  fireEvent.click(within(detail).getByRole('button', { name: '평가 수정' }))
  expect(within(detail).getByRole('radio', { name: '불합격' })).toBeChecked()
  expect(within(detail).getByLabelText('수정 사유')).toBeRequired()
  expect(within(detail).queryByRole('button', { name: '평가 수정' })).not.toBeInTheDocument()
})

// What the block and the foot show: every title with its pill, the lines of the next action, its buttons, and what the last row of the panel is.
const shownIn = (detail: HTMLElement) => {
  const block = within(detail).getAllByRole('heading', { level: 3 })[0]!.parentElement!
  const foot = detail.lastElementChild as HTMLElement
  return {
    title: within(block)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => Array.from(heading.childNodes, (node) => node.textContent)),
    rows: Array.from(block.querySelectorAll('dl > div'), (row) => row.textContent),
    tasks: Array.from(block.querySelectorAll('ul > li'), (task) => task.textContent),
    buttons: within(block)
      .queryAllByRole('button')
      .map((button) => button.textContent),
    forms: within(detail)
      .queryAllByRole('form', { name: /피드백$/ })
      .map((form) => form.getAttribute('aria-label')),
    foot: [foot.getAttribute('aria-label'), ...Array.from(foot.children, (item) => item.tagName)],
    footButtons: within(foot)
      .getAllByRole('button')
      .map((button) => button.textContent),
  }
}

test('review 2: a correction is titled by its evaluation in place of the next action, and 취소 in the foot ends it: the block, the move row, the draft and the focus are as before', async () => {
  const onSubmitFeedback = vi.fn()
  const item: Applicant = {
    ...screened({ result: 'HOLD', nextCheck: '과제 결과 확인' }),
    followUps: [{ id: 'task-1', label: '결과 통보', dueDate: '2026-10-09', done: false }],
  }
  render(view(undefined, item, '2026-10-07', () => {}, { onSubmitFeedback }))
  const detail = screen.getByRole('dialog')
  const again = () => within(detail).getByRole('button', { name: '다시 평가' })
  const before = shownIn(detail)
  // The next action: its title and due pill, what was left to check, the open task, its buttons, the move row.
  expect(before.title).toEqual([['후속 업무 처리', '2일 지연']])
  expect(before.rows).toEqual(['확인할 것과제 결과 확인'])
  expect(before.tasks).toEqual(['결과 통보 · 2026.10.09'])
  expect(before.buttons).toContain('다시 평가')
  expect(before.buttons.length).toBeGreaterThan(1)
  expect(before.foot[0]).toBe('현재 채용 단계')
  expect(before.footButtons).toEqual(['이동'])

  fireEvent.click(again())
  // The title names the evaluation the form is of, and nothing of the next action stands beside it.
  const form = within(detail).getByRole('form', { name: '서류검토 피드백' })
  expect(shownIn(detail)).toEqual({
    title: [['서류검토 평가 수정']],
    rows: [],
    tasks: [],
    buttons: [],
    forms: ['서류검토 피드백'],
    // 취소 is the first control of the foot, before what 보류 asks for.
    foot: [null, 'BUTTON', 'INPUT', 'DIV', 'BUTTON'],
    footButtons: ['취소', '평가 저장'],
  })
  const cancel = within(detail).getByRole('button', { name: '취소' })
  expect(cancel).toHaveAttribute('type', 'button')
  await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
  fireEvent.click(within(detail).getByRole('radio', { name: '합격' }))
  fireEvent.change(within(form).getByLabelText('수정 사유'), { target: { value: '과제 통과' } })
  fireEvent.change(within(form).getByLabelText('TypeScript 근거'), {
    target: { value: '과제 · TypeScript' },
  })
  fireEvent.click(cancel)
  // Nothing is saved, the screen is the one before, and the keyboard is on the button that opened the form.
  expect(onSubmitFeedback).not.toHaveBeenCalled()
  expect(shownIn(detail)).toEqual(before)
  await waitFor(() => expect(again()).toHaveFocus())
  // What was typed is the draft of the next try.
  fireEvent.click(again())
  const reopened = within(detail).getByRole('form', { name: '서류검토 피드백' })
  expect(within(reopened).getByLabelText('수정 사유')).toHaveValue('과제 통과')
  expect(within(reopened).getByLabelText('TypeScript 근거')).toHaveValue('과제 · TypeScript')
  expect(within(detail).getByRole('radio', { name: '합격' })).toBeChecked()
  expect(shownIn(detail).foot).toEqual([null, 'BUTTON', 'DIV', 'BUTTON'])
})

test('review 2: 평가 수정 of the block names the round of its interview in the title, the same evaluation the form is named for, and 취소 gives the focus back to it', async () => {
  const item: Applicant = {
    ...applicant,
    stage: 'INTERVIEW',
    evaluations: [
      {
        id: 'interview-evaluation',
        type: 'INTERVIEW',
        round: 1,
        reviewer: '이서준',
        dueDate: '2026-10-09',
        status: 'SUBMITTED',
        submittedAt: '2026-10-07',
        result: 'PASS',
      },
    ],
  }
  render(view(undefined, item))
  const detail = screen.getByRole('dialog')
  const revise = () => within(detail).getByRole('button', { name: '평가 수정' })
  const before = shownIn(detail)
  fireEvent.click(revise())
  expect(shownIn(detail)).toMatchObject({
    title: [['면접 1회차 평가 수정']],
    rows: [],
    buttons: [],
    forms: ['면접 1회차 피드백'],
    footButtons: ['취소', '평가 저장'],
  })
  fireEvent.click(within(detail).getByRole('button', { name: '취소' }))
  expect(shownIn(detail)).toEqual(before)
  await waitFor(() => expect(revise()).toHaveFocus())
})

test('review 2: a first evaluation of the stage has no 취소 and its own title; 취소 of a correction opened from 기록 brings it back as it stood, with the focus on that row', async () => {
  const past = screened({ active: false, reviewer: '이서준' }).evaluations![0]!
  const item: Applicant = {
    ...applicant,
    stage: 'INTERVIEW',
    schedule: {
      round: 1,
      date: '2026-10-08',
      startTime: '14:00',
      endTime: '15:00',
      format: 'ONSITE',
      location: '본사 3층 회의실 A',
      interviewer: '이서준',
      status: 'CONFIRMED',
    },
    evaluations: [
      past,
      {
        id: 'interview-1',
        type: 'INTERVIEW',
        round: 1,
        status: 'PENDING',
        dueDate: '2026-10-08',
        reviewer: '김하나',
      },
    ],
  }
  render(view(undefined, item))
  const detail = screen.getByRole('dialog')
  const row = within(detail).getByRole('button', { name: /서류검토 · 합격/ })
  const revise = () => within(row.parentElement!).getByRole('button', { name: '평가 수정' })
  const cancel = () => fireEvent.click(within(detail).getByRole('button', { name: '취소' }))
  // The evaluation of this stage, never written: the title is the next action's and the foot has no 취소.
  const before = shownIn(detail)
  expect(before.title).toEqual([['평가 작성', '2일 지연']])
  expect(before.rows).toHaveLength(3)
  expect(before.forms).toEqual(['면접 1회차 피드백'])
  expect(before.foot).toEqual([null, 'DIV', 'BUTTON'])
  expect(before.footButtons).toEqual(['평가 저장'])

  fireEvent.click(row)
  fireEvent.click(revise())
  expect(shownIn(detail)).toEqual({
    title: [['서류검토 평가 수정']],
    rows: [],
    tasks: [],
    buttons: [],
    forms: ['서류검토 피드백'],
    foot: [null, 'BUTTON', 'DIV', 'BUTTON'],
    footButtons: ['취소', '평가 저장'],
  })
  fireEvent.change(within(detail).getByLabelText('수정 사유'), { target: { value: '근거 보완' } })
  // The row is still unfolded: its 평가 수정 is back and takes the focus, in 기록 opened for it.
  cancel()
  expect(shownIn(detail)).toEqual(before)
  await waitFor(() => expect(revise()).toHaveFocus())
  expect(row.closest('details')).toHaveAttribute('open')
  // The row was folded meanwhile: the focus goes to the row itself.
  fireEvent.click(revise())
  expect(within(detail).getByLabelText('수정 사유')).toHaveValue('근거 보완')
  fireEvent.click(row)
  expect(row).toHaveAttribute('aria-expanded', 'false')
  cancel()
  expect(shownIn(detail)).toEqual(before)
  await waitFor(() => expect(row).toHaveFocus())
})

test('review 2: the move row that 단계 이동 put in the foot is back after 취소, and 단계 이동 picked during a correction leaves the correction for it', async () => {
  const past = screened({ active: false, reviewer: '이서준' }).evaluations![0]!
  const item: Applicant = {
    ...applicant,
    stage: 'INTERVIEW',
    evaluations: [
      past,
      {
        id: 'interview-1',
        type: 'INTERVIEW',
        round: 1,
        status: 'PENDING',
        dueDate: '2026-10-08',
        reviewer: '김하나',
      },
    ],
  }
  render(view(undefined, item))
  const detail = screen.getByRole('dialog')
  const row = within(detail).getByRole('button', { name: /서류검토 · 합격/ })
  const revise = () => within(row.parentElement!).getByRole('button', { name: '평가 수정' })
  const moveOn = () => {
    fireEvent.click(within(detail).getByLabelText('다른 작업'))
    fireEvent.click(within(detail).getByRole('button', { name: '단계 이동' }))
  }
  // The rows of this stage's evaluation stay while the foot is the move row.
  moveOn()
  const moving = shownIn(detail)
  expect(moving.forms).toEqual(['면접 1회차 피드백'])
  expect(moving.foot[0]).toBe('현재 채용 단계')
  fireEvent.click(row)
  fireEvent.click(revise())
  expect(shownIn(detail).footButtons).toEqual(['취소', '평가 저장'])
  // A value typed in the correction does not take the move row from the screen it came from.
  fireEvent.change(within(detail).getByLabelText('수정 사유'), { target: { value: '근거 보완' } })
  fireEvent.click(within(detail).getByRole('button', { name: '취소' }))
  expect(shownIn(detail)).toEqual(moving)
  await waitFor(() => expect(revise()).toHaveFocus())
  // 단계 이동 during a correction: the correction is left as by 취소, so no correction is ever without its 취소.
  fireEvent.click(revise())
  expect(shownIn(detail).title).toEqual([['서류검토 평가 수정']])
  moveOn()
  expect(shownIn(detail)).toEqual(moving)
  await waitFor(() => expect(within(detail).getByLabelText('이동할 단계')).toHaveFocus())
  fireEvent.click(revise())
  expect(within(detail).getByLabelText('수정 사유')).toHaveValue('근거 보완')
})

// An applicant in 면접 whose evaluation is to write, with the 서류검토 one in 기록 to correct.
const withPast = (): Applicant => ({
  ...applicant,
  stage: 'INTERVIEW',
  evaluations: [
    screened({ active: false, reviewer: '이서준' }).evaluations![0]!,
    {
      id: 'interview-1',
      type: 'INTERVIEW',
      round: 1,
      status: 'PENDING',
      dueDate: '2026-10-08',
      reviewer: '김하나',
    },
  ],
})
const QUESTION = '작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?'
// The session refuses every draft, and the question about dropping what was typed is answered with `answer`.
const withoutDrafts = (answer: boolean) => ({
  storage: vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('full', 'QuotaExceededError')
  }),
  confirm: vi.spyOn(window, 'confirm').mockReturnValue(answer),
})

test('review 3: 취소 of a correction whose draft could not be stored asks first, as closing the panel does: declined, the form stays with what was typed; with the draft stored it asks nothing', async () => {
  render(view(undefined, withPast()))
  const detail = screen.getByRole('dialog')
  const row = within(detail).getByRole('button', { name: /서류검토 · 합격/ })
  const revise = () => within(row.parentElement!).getByRole('button', { name: '평가 수정' })
  const cancel = () => within(detail).getByRole('button', { name: '취소' })
  const reason = () => within(detail).getByLabelText('수정 사유')
  const before = shownIn(detail)
  fireEvent.click(row)
  fireEvent.click(revise())
  const correcting = shownIn(detail)
  expect(correcting.title).toEqual([['서류검토 평가 수정']])

  const { storage, confirm } = withoutDrafts(false)
  try {
    fireEvent.change(reason(), { target: { value: '근거 보완' } })
    expect(within(detail).getByRole('alert')).toHaveTextContent('임시 저장에 실패')
    // Declined: the correction is as it was, and the keyboard has not left it.
    cancel().focus()
    fireEvent.click(cancel())
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(confirm).toHaveBeenLastCalledWith(QUESTION)
    expect(shownIn(detail)).toEqual(correcting)
    expect(reason()).toHaveValue('근거 보완')
    expect(cancel()).toHaveFocus()
    // Accepted: left as 취소 leaves it, and what was typed is gone as the question said.
    confirm.mockReturnValue(true)
    fireEvent.click(cancel())
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(shownIn(detail)).toEqual(before)
    await waitFor(() => expect(revise()).toHaveFocus())
    fireEvent.click(revise())
    expect(reason()).toHaveValue('')
    // Once a draft is stored again there is nothing to ask about.
    storage.mockRestore()
    fireEvent.change(reason(), { target: { value: '다시 씀' } })
    expect(within(detail).queryByRole('alert')).not.toBeInTheDocument()
    fireEvent.click(cancel())
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(shownIn(detail)).toEqual(before)
    fireEvent.click(revise())
    expect(reason()).toHaveValue('다시 씀')
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})

test('review 3: 단계 이동 picked during a correction whose draft could not be stored asks first too: declined, the correction stays with the keyboard in its form; a first evaluation, which stays on the screen, is not asked about', async () => {
  const page = render(view(undefined, withPast()))
  const detail = () => screen.getByRole('dialog')
  const row = () => within(detail()).getByRole('button', { name: /서류검토 · 합격/ })
  const reason = () => within(detail()).getByLabelText('수정 사유')
  const moveOn = () => {
    fireEvent.click(within(detail()).getByLabelText('다른 작업'))
    // A press has the keyboard on the item, which goes away with the menu.
    const item = within(detail()).getByRole('button', { name: '단계 이동' })
    item.focus()
    fireEvent.click(item)
  }
  fireEvent.click(row())
  fireEvent.click(within(row().parentElement!).getByRole('button', { name: '평가 수정' }))
  const correcting = shownIn(detail())
  const form = () => within(detail()).getByRole('form', { name: '서류검토 피드백' })
  // The focus a correction opens with has arrived: where it is after this is the menu's doing.
  await waitFor(() => expect(form()).toContainElement(document.activeElement as HTMLElement))

  const { storage, confirm } = withoutDrafts(false)
  try {
    fireEvent.change(reason(), { target: { value: '근거 보완' } })
    expect(within(detail()).getByRole('alert')).toHaveTextContent('임시 저장에 실패')
    // Declined: the menu is closed, the correction is as it was, and the keyboard is in its form.
    moveOn()
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(confirm).toHaveBeenLastCalledWith(QUESTION)
    expect(within(detail()).getByLabelText('다른 작업')).toHaveAttribute('aria-expanded', 'false')
    expect(shownIn(detail())).toEqual(correcting)
    expect(reason()).toHaveValue('근거 보완')
    expect(form()).toContainElement(document.activeElement as HTMLElement)
    // Accepted: the correction is left for the move row.
    confirm.mockReturnValue(true)
    moveOn()
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(shownIn(detail())).toMatchObject({ forms: ['면접 1회차 피드백'], footButtons: ['이동'] })
    await waitFor(() => expect(within(detail()).getByLabelText('이동할 단계')).toHaveFocus())

    // The first evaluation of the stage is not a correction: 단계 이동 leaves its rows where they are, so there is nothing to ask.
    page.unmount()
    confirm.mockClear()
    render(view(undefined, withPast()))
    fireEvent.change(within(detail()).getByLabelText('TypeScript 근거'), {
      target: { value: '면접에서 확인' },
    })
    expect(within(detail()).getByRole('alert')).toHaveTextContent('임시 저장에 실패')
    moveOn()
    expect(confirm).not.toHaveBeenCalled()
    expect(shownIn(detail()).footButtons).toEqual(['이동'])
    expect(within(detail()).getByLabelText('TypeScript 근거')).toHaveValue('면접에서 확인')
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})

test('review 3: the question is about the form being left: a draft that another form of the panel could not store stays on the screen, so 취소 and 단계 이동 ask nothing', () => {
  render(view(undefined, withPast()))
  const detail = screen.getByRole('dialog')
  const pick = (item: string) => {
    fireEvent.click(within(detail).getByLabelText('다른 작업'))
    fireEvent.click(within(detail).getByRole('button', { name: item }))
  }
  const revise = () => {
    const row = within(detail).getByRole('button', { name: /서류검토 · 합격/ })
    if (row.getAttribute('aria-expanded') !== 'true') fireEvent.click(row)
    fireEvent.click(within(row.parentElement!).getByRole('button', { name: '평가 수정' }))
  }
  revise()
  pick('지원 정보 편집')
  const { storage, confirm } = withoutDrafts(false)
  try {
    fireEvent.change(within(detail).getByLabelText('이름'), { target: { value: '다른 이름' } })
    expect(within(detail).getByRole('form', { name: '지원 정보 편집' })).toHaveAttribute(
      'data-draft-error',
      'true',
    )
    fireEvent.click(within(detail).getByRole('button', { name: '취소' }))
    expect(within(detail).queryByLabelText('수정 사유')).not.toBeInTheDocument()
    revise()
    pick('단계 이동')
    expect(shownIn(detail).footButtons).toEqual(['이동'])
    expect(confirm).not.toHaveBeenCalled()
    expect(within(detail).getByLabelText('이름')).toHaveValue('다른 이름')
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})

test('review 3b: 평가 수정 of a row of 기록 asks first too when the evaluation form it takes the place of could not store its draft, a first evaluation or another correction: declined, that form stays with what was typed and its 취소 still goes back to its own row; with the draft stored it asks nothing', async () => {
  // 서류검토 and 면접 1회차 are written, each a row of 기록 to correct, and 면접 2회차 is to write.
  const [screening, interview] = withPast().evaluations!
  render(
    view(undefined, {
      ...withPast(),
      evaluations: [
        screening!,
        { ...interview!, status: 'SUBMITTED', submittedAt: '2026-10-07', result: 'PASS' },
        { ...interview!, id: 'interview-2', round: 2, dueDate: '2026-10-09' },
      ],
    }),
  )
  const detail = screen.getByRole('dialog')
  const documentRow = within(detail).getByRole('button', { name: /서류검토 · 합격/ })
  const interviewRow = within(detail).getByRole('button', { name: /면접 1회차 · 합격/ })
  // Unfolds the row of 기록 and presses its 평가 수정, with the keyboard on it as a press has.
  const reviseFrom = (row: HTMLElement) => {
    if (row.getAttribute('aria-expanded') !== 'true') fireEvent.click(row)
    const button = within(row.parentElement!).getByRole('button', { name: '평가 수정' })
    button.focus()
    fireEvent.click(button)
    return button
  }
  const ground = () => within(detail).getByLabelText('TypeScript 근거')
  const reason = () => within(detail).getByLabelText('수정 사유')
  const writing = shownIn(detail)
  expect(writing.forms).toEqual(['면접 2회차 피드백'])

  const { storage, confirm } = withoutDrafts(false)
  try {
    // A first evaluation. Declined: it is as it was with what was typed, and the keyboard is on the button pressed.
    fireEvent.change(ground(), { target: { value: '면접에서 확인' } })
    expect(within(detail).getByRole('alert')).toHaveTextContent('임시 저장에 실패')
    const pressed = reviseFrom(documentRow)
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(confirm).toHaveBeenLastCalledWith(QUESTION)
    expect(shownIn(detail)).toEqual(writing)
    expect(ground()).toHaveValue('면접에서 확인')
    expect(pressed).toHaveFocus()
    // Accepted: the correction opens as it does, with the focus in its form.
    confirm.mockReturnValue(true)
    reviseFrom(documentRow)
    expect(confirm).toHaveBeenCalledTimes(2)
    expect(shownIn(detail)).toMatchObject({
      title: [['서류검토 평가 수정']],
      forms: ['서류검토 피드백'],
    })
    await waitFor(() =>
      expect(within(detail).getByRole('form', { name: '서류검토 피드백' })).toContainElement(
        document.activeElement as HTMLElement,
      ),
    )

    // A correction left for the correction of another evaluation: the same.
    confirm.mockReturnValue(false)
    fireEvent.change(reason(), { target: { value: '근거 보완' } })
    const correcting = shownIn(detail)
    reviseFrom(interviewRow)
    expect(confirm).toHaveBeenCalledTimes(3)
    expect(shownIn(detail)).toEqual(correcting)
    expect(reason()).toHaveValue('근거 보완')
    confirm.mockReturnValue(true)
    reviseFrom(interviewRow)
    expect(confirm).toHaveBeenCalledTimes(4)
    expect(shownIn(detail)).toMatchObject({
      title: [['면접 1회차 평가 수정']],
      forms: ['면접 1회차 피드백'],
    })

    // A press that was declined opened nothing: 취소 of the correction it left alone goes back to the row that one was opened from.
    confirm.mockReturnValue(false)
    fireEvent.change(reason(), { target: { value: '결과 정정' } })
    reviseFrom(documentRow)
    expect(confirm).toHaveBeenCalledTimes(5)
    expect(reason()).toHaveValue('결과 정정')
    confirm.mockReturnValue(true)
    fireEvent.click(within(detail).getByRole('button', { name: '취소' }))
    expect(shownIn(detail)).toEqual(writing)
    await waitFor(() => expect(interviewRow).toHaveFocus())

    // Once a draft is stored again there is nothing to ask about.
    storage.mockRestore()
    fireEvent.change(ground(), { target: { value: '다시 씀' } })
    expect(within(detail).queryByRole('alert')).not.toBeInTheDocument()
    reviseFrom(documentRow)
    expect(confirm).toHaveBeenCalledTimes(6)
    expect(shownIn(detail).title).toEqual([['서류검토 평가 수정']])
  } finally {
    storage.mockRestore()
    confirm.mockRestore()
  }
})

test('a move that fails brings the move row back with the focus on it, not left on the close button', () => {
  const show = (item: Applicant, isPending = false) =>
    view(undefined, item, '2026-10-07', () => {}, { isPending })
  const page = render(show(screened()))
  const detail = screen.getByRole('dialog')
  const press = within(detail).getByRole('button', { name: '이동' })
  press.focus()
  // The optimistic move: the applicant is in 면접 with its evaluation to write, so the move row leaves.
  page.rerender(
    show(
      {
        ...screened(),
        stage: 'INTERVIEW',
        evaluations: [
          ...screened().evaluations!,
          {
            id: 'interview-evaluation',
            type: 'INTERVIEW',
            status: 'PENDING',
            reviewer: '김하나',
            dueDate: '2026-10-09',
          },
        ],
      },
      true,
    ),
  )
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  expect(within(detail).getByRole('button', { name: '상세 패널 닫기' })).toHaveFocus()
  // The save failed: only this applicant goes back, and the keyboard is where the move can be tried again.
  page.rerender(show(screened()))
  expect(within(detail).getByLabelText('이동할 단계')).toHaveFocus()
})

const STAGE_FORMS = [
  '평가 계획·재평가',
  '과제 관리',
  '면접 일정 관리',
  '오퍼 관리',
  '입사 관리',
  '후속 업무 관리',
]

test('each stage offers its own forms in the block and none of another stage, and a panel just opened shows no input of theirs', () => {
  const offer = {
    conditions: '연봉 5,800만 원',
    proposedAt: '2026-10-05',
    responseDueDate: '2026-10-12',
    status: 'ACCEPTED' as const,
    reason: '',
  }
  const cases: Array<[Partial<Applicant>, string[]]> = [
    [{ stage: 'DOCUMENT_REVIEW' }, ['평가 계획·재평가']],
    [{ stage: 'INTERVIEW' }, ['면접 일정 관리', '평가 계획·재평가']],
    [{ stage: 'OFFER' }, ['오퍼 관리', '입사 관리']],
    [{ stage: 'HIRED', offer }, ['입사 관리', '후속 업무 관리']],
    [{ stage: 'REJECTED' }, []],
  ]
  for (const [patch, buttons] of cases) {
    const { unmount } = render(view(undefined, { ...applicant, ...patch }))
    const detail = screen.getByRole('dialog')
    expect(
      within(detail)
        .queryAllByRole('button')
        .map((button) => button.textContent)
        .filter((name) => STAGE_FORMS.includes(name!)),
    ).toEqual(buttons)
    // Every form is there, hidden, until it is asked for.
    for (const form of detail.querySelectorAll(
      '[data-operation-title]:not([data-operation-title="연락 기록"])',
    ))
      expect(form).not.toBeVisible()
    // Up front: the inputs of the evaluation waiting in this stage, or the one stage select.
    const shown = [...detail.querySelectorAll<HTMLElement>('input, select, textarea')].filter(
      (input) => !input.closest('[hidden], details:not([open]) > :not(summary)'),
    )
    const evaluation = within(detail).queryByRole('form', { name: /피드백$/ })
    if (evaluation)
      for (const input of shown)
        expect(
          input.closest('form') === evaluation || input.getAttribute('form') === evaluation.id,
        ).toBe(true)
    else
      expect(shown.map((input) => input.getAttribute('aria-label'))).toEqual(
        patch.stage === 'HIRED' || patch.stage === 'REJECTED' ? [] : ['이동할 단계'],
      )
    unmount()
  }
})

test('a button of the block opens its form under the block and moves the focus there; the next one replaces it', async () => {
  render(view(undefined, { ...applicant, stage: 'OFFER' }))
  const detail = screen.getByRole('dialog')
  const block = within(detail).getAllByRole('heading', { level: 3 })[0]!.parentElement!
  const form = (name: string) => detail.querySelector<HTMLElement>(`form[aria-label="${name}"]`)!
  fireEvent.click(within(block).getByRole('button', { name: '오퍼 관리' }))
  await waitFor(() =>
    expect(form('오퍼 관리')).toContainElement(document.activeElement as HTMLElement),
  )
  expect(form('오퍼 관리')).toBeVisible()
  expect(block).toContainElement(form('오퍼 관리'))
  expect(
    within(block)
      .getByRole('button', { name: '오퍼 관리' })
      .compareDocumentPosition(form('오퍼 관리')) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  fireEvent.click(within(block).getByRole('button', { name: '입사 관리' }))
  await waitFor(() =>
    expect(form('입사 관리')).toContainElement(document.activeElement as HTMLElement),
  )
  expect(form('오퍼 관리')).not.toBeVisible()
  // The ⋯ menu opens its forms in the same place.
  fireEvent.click(within(detail).getByLabelText('다른 작업'))
  fireEvent.click(within(detail).getByRole('button', { name: '담당 업무 편집' }))
  expect(form('입사 관리')).not.toBeVisible()
  await waitFor(() => expect(form('담당 업무 편집')).toBeVisible())
})

test('the 면접 block shows when, how and with whom, with a link to join a video interview, at every state of its evaluation', () => {
  const schedule = {
    round: 1,
    date: '2026-10-08',
    startTime: '14:00',
    endTime: '15:00',
    format: 'VIDEO' as const,
    location: 'https://example.com/meet/applicant-001',
    interviewer: '이서준' as const,
    status: 'CONFIRMED' as const,
  }
  const interview = {
    id: 'interview-evaluation',
    type: 'INTERVIEW' as const,
    round: 1,
    reviewer: '이서준' as const,
    dueDate: '2026-10-09',
  }
  const rows = () =>
    Array.from(
      within(screen.getByRole('dialog'))
        .getAllByRole('heading', { level: 3 })[0]!
        .parentElement!.querySelectorAll('dl > div'),
      (row) => Array.from(row.children, (cell) => cell.textContent),
    )
  const show = (patch: Partial<Applicant>) =>
    view(undefined, { ...applicant, stage: 'INTERVIEW', schedule, ...patch })
  const page = render(
    show({
      evaluations: [
        { ...interview, status: 'SUBMITTED', submittedAt: '2026-10-07', result: 'PASS' },
      ],
    }),
  )
  expect(rows()).toEqual([
    ['일시', '2026.10.08 14:00–15:00 · 확정'],
    ['방식', '화상 · 참여 링크'],
    ['면접관', '이서준'],
  ])
  const link = within(screen.getByRole('dialog')).getByRole('link', { name: '참여 링크' })
  expect(link).toHaveAttribute('href', schedule.location)
  expect(link).toHaveAttribute('target', '_blank')
  // A room is plain text, and an interview with no place has the format alone.
  page.rerender(
    show({ schedule: { ...schedule, format: 'ONSITE', location: '본사 3층 회의실 A' } }),
  )
  expect(rows()[1]).toEqual(['방식', '대면 · 본사 3층 회의실 A'])
  expect(within(screen.getByRole('dialog')).queryByRole('link', { name: '참여 링크' })).toBeNull()
  page.rerender(show({ schedule: { ...schedule, location: undefined } }))
  expect(rows()[1]).toEqual(['방식', '화상'])
  // The rows stay above the evaluation form while it waits, and under what a 보류 left to check.
  page.rerender(show({ evaluations: [{ ...interview, status: 'PENDING' }] }))
  expect(rows()).toHaveLength(3)
  expect(
    within(screen.getByRole('dialog')).getByRole('form', { name: '면접 1회차 피드백' }),
  ).toBeVisible()
  page.rerender(
    show({
      evaluations: [
        {
          ...interview,
          status: 'SUBMITTED',
          submittedAt: '2026-10-07',
          result: 'HOLD',
          nextCheck: '2차 면접에서 설계 경험 확인',
        },
      ],
    }),
  )
  expect(rows().map(([label]) => label)).toEqual(['확인할 것', '일시', '방식', '면접관'])
})

test('the frame counts as hired of the goal only those who have not withdrawn or declined the offer', () => {
  const hired = (id: string, lifecycle?: Applicant['lifecycle']) => ({
    ...applicant,
    id,
    stage: 'HIRED' as const,
    lifecycle,
  })
  render(
    view(undefined, applicant, '2026-10-07', () => {}, {
      applications: [
        applicant,
        hired('hired'),
        hired('on-hold', 'ON_HOLD'),
        hired('withdrawn', 'WITHDRAWN'),
        hired('declined', 'OFFER_DECLINED'),
      ],
    }),
  )
  const detail = screen.getByRole('dialog', { name: applicant.name })
  const context = within(detail).getByRole('heading', { name: applicant.name }).nextElementSibling!
  expect(context.children[2]).toHaveTextContent('최종합격 2 / 목표 3')
})

test('the 처우협의 block shows the offer and the 최종합격 block the start date', () => {
  const offer = {
    conditions: '연봉 5,800만 원 · 사이닝 보너스 300만 원',
    proposedAt: '2026-10-05',
    responseDueDate: '2026-10-12',
    status: 'SENT' as const,
    reason: '',
  }
  const block = () =>
    within(screen.getByRole('dialog')).getAllByRole('heading', { level: 3 })[0]!.parentElement!
  const rows = () =>
    Array.from(block().querySelectorAll('dl > div'), (row) =>
      Array.from(row.children, (cell) => cell.textContent),
    )
  const page = render(
    view(undefined, { ...applicant, stage: 'OFFER', dueDate: '2026-10-12', offer }),
  )
  expect(Array.from(block().firstElementChild!.childNodes, (node) => node.textContent)).toEqual([
    '오퍼 응답 확인',
    '10.12',
  ])
  expect(rows()).toEqual([
    ['제안', '연봉 5,800만 원 · 사이닝 보너스 300만 원'],
    ['회신 기한', '2026.10.12'],
    ['응답', '제안 완료'],
  ])
  expect(within(screen.getByRole('dialog')).getByLabelText('이동할 단계')).toHaveValue('HIRED')
  page.rerender(
    view(undefined, {
      ...applicant,
      stage: 'HIRED',
      dueDate: '2026-10-12',
      offer: { ...offer, status: 'ACCEPTED' },
      employment: { plannedStartDate: '2026-11-02', actualStartDate: '' },
    }),
  )
  expect(Array.from(block().firstElementChild!.childNodes, (node) => node.textContent)).toEqual([
    '입사 확인',
    '11.02',
  ])
  expect(rows()).toEqual([['입사 예정일', '2026.11.02']])
  // 최종합격 is the end of the line: nothing to move to.
  expect(within(screen.getByRole('dialog')).queryByLabelText('이동할 단계')).not.toBeInTheDocument()
})

test('issue #51 3-2, 3-3: in 최종합격 without a valid accepted offer the block offers 오퍼 관리 and 입사 관리 reads the acceptance as not done', () => {
  const offer = {
    conditions: '연봉 6,200만 원',
    proposedAt: '2026-10-01',
    responseDueDate: '2026-10-05',
    status: 'ACCEPTED' as const,
    reason: '',
  }
  const hired = { ...applicant, stage: 'HIRED' as const, evaluations: [], offer }
  const buttons = () =>
    within(screen.getByRole('dialog'))
      .queryAllByRole('button')
      .map((button) => button.textContent)
      .filter((name) => STAGE_FORMS.includes(name!))
  const note = () =>
    screen.getByRole('dialog').querySelector('[data-operation-title="입사 관리"] p')?.textContent
  const { unmount } = render(view(undefined, hired))
  expect(buttons()).toEqual(['입사 관리', '후속 업무 관리'])
  expect(note()).toBe('회사 최종 합격(완료) · 오퍼 수락(완료)')
  unmount()
  // The acceptance ended with a withdrawal; resumed, it no longer counts.
  render(view(undefined, { ...hired, offer: { ...offer, active: false } }))
  expect(buttons()).toEqual(['오퍼 관리', '입사 관리', '후속 업무 관리'])
  expect(note()).toBe('회사 최종 합격(완료) · 오퍼 수락(미완료)')
})
