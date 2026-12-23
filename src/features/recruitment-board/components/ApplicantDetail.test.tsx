import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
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
    />
  </QueryClientProvider>
)

test('shows the stage forms up front and keeps the rest under 다른 작업', () => {
  render(view())
  const detail = screen.getByRole('dialog')
  expect(within(detail).getByRole('form', { name: '담당 업무 편집' })).toBeInTheDocument()
  expect(within(detail).queryByRole('form', { name: '입사 관리' })).not.toBeInTheDocument()
  const toggle = within(detail).getByRole('button', { name: '다른 작업' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(toggle)
  expect(within(detail).getByRole('form', { name: '입사 관리' })).toBeInTheDocument()
})

test('a shortcut to a form under 다른 작업 focuses it only after the group is shown', async () => {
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
    expect(within(detail).getByRole('button', { name: '다른 작업' })).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    const form = within(detail).getByRole('form', { name: '입사 관리' })
    await waitFor(() => expect(form).toContainElement(document.activeElement as HTMLElement))
    expect(form.closest('details')).toHaveAttribute('open')
    expect(hiddenAtFocus.length).toBeGreaterThan(0)
    expect(hiddenAtFocus.every((hidden) => !hidden)).toBe(true)
  } finally {
    HTMLElement.prototype.focus = focus
  }
})

test('a rejected applicant has the archive form up front, with no tabs', () => {
  render(view('보관·복원', { ...applicant, stage: 'REJECTED' }))
  const detail = screen.getByRole('dialog')
  expect(within(detail).getByRole('form', { name: '보관·복원' }).closest('[hidden]')).toBeNull()
  expect(within(detail).getByRole('form', { name: '연락 기록' }).closest('[hidden]')).toBeNull()
  expect(within(detail).queryByRole('tab')).not.toBeInTheDocument()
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
  // The work comes first, the application's facts sit in the side box, and the history is inside 기록.
  expect(
    within(detail)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(['다음 할 일', '평가', '일정', '지원 정보', '이력'])
  const records = within(detail).getByText(/^기록 \d+$/).closest('details')!
  expect(records).toContainElement(within(detail).getByRole('heading', { name: '이력' }))
  expect(within(detail).getByRole('complementary', { name: '지원 정보' })).toContainElement(
    detail.querySelector('dl'),
  )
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
    'Product',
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
  expect(steps.map((step) => step.getAttribute('aria-current'))).toEqual([
    'step',
    null,
    null,
    null,
  ])
  // The stage move is the last row of the panel.
  const move = within(detail).getByRole('group', { name: '현재 채용 단계' })
  expect(within(move).getByLabelText('이동할 단계')).toHaveValue('INTERVIEW')
  expect(within(move).getByRole('button', { name: '이동' })).toBeEnabled()
  expect(detail.lastElementChild).toBe(move)
  // 기록 counts the history and holds it.
  const records = within(detail).getByText(`기록 ${applicant.timeline!.length}`).closest('details')!
  expect(records).not.toHaveAttribute('open')
  expect(within(records).getAllByRole('listitem')).toHaveLength(applicant.timeline!.length)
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
  expect(within(detail).getByText('기록 3')).toBeInTheDocument()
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
  const records = within(detail).getByText(/^기록 \d+$/).closest('details')!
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
