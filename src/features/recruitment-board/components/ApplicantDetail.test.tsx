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

test('an ended applicant gets no next action, no stage move and no 진행 status', () => {
  render(
    view(undefined, {
      ...applicant,
      stage: 'REJECTED',
      followUps: [{ id: 'task-1', label: '결과 통보', dueDate: '2026-10-06', done: false }],
    }),
  )
  const detail = screen.getByRole('dialog')
  expect(within(detail).queryByRole('heading', { name: '다음 할 일' })).not.toBeInTheDocument()
  expect(within(detail).queryByRole('group', { name: '현재 채용 단계' })).not.toBeInTheDocument()
  expect(within(detail).queryByText('지원 상태', { selector: 'dt' })).not.toBeInTheDocument()
  expect(detail.querySelector('dl')).not.toHaveTextContent('진행')
  expect(detail).not.toHaveTextContent('지원 상태:')
  // The sections come in one scroll, in this order.
  expect(
    within(detail)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(['지원 정보', '평가', '일정', '기록', '이력'])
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
