import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ApplicantDetail } from './ApplicantDetail'
import type { Applicant } from '../model/applicant.types'
import { getApplicantWork } from '../model/applicantWork'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'

if (!HTMLDialogElement.prototype.show)
  HTMLDialogElement.prototype.show = function () {
    this.open = true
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
      onClose={() => {}}
      onMove={() => {}}
      onReject={() => {}}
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

test('a rejected applicant has the archive form in the work tab', () => {
  render(view('보관·복원', { ...applicant, stage: 'REJECTED' }))
  const detail = screen.getByRole('dialog')
  expect(within(detail).getByRole('form', { name: '보관·복원' }).closest('[hidden]')).toBeNull()
  expect(within(detail).getByRole('form', { name: '연락 기록' }).closest('[hidden]')).toBeNull()
  expect(within(detail).getByRole('tab', { name: '업무' })).toHaveAttribute('aria-selected', 'true')
})

test('the next action follows the screen date', () => {
  const item = { ...applicant, talentPool: true, reconnectDate: '2026-10-10' }
  const next = () =>
    within(screen.getByRole('dialog')).getByText('다음 할 일', { selector: 'dt' })
      .nextElementSibling!.textContent
  const first = render(view(undefined, item, '2026-10-09'))
  expect(next()).toBe(getApplicantWork(item, '2026-10-09').label)
  expect(next()).not.toBe('재연락 기록')
  first.unmount()
  render(view(undefined, item, '2026-10-10'))
  expect(next()).toBe('재연락 기록')
})
