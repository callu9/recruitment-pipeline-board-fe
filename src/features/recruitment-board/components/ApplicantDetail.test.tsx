import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ApplicantDetail } from './ApplicantDetail'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'

if (!HTMLDialogElement.prototype.show)
  HTMLDialogElement.prototype.show = function () {
    this.open = true
  }

const applicant = {
  ...createSeedApplicants(1, '2026-10-07')[0]!,
  stage: 'DOCUMENT_REVIEW' as const,
}
const view = (initialTarget?: '입사 관리') => (
  <QueryClientProvider client={new QueryClient()}>
    <ApplicantDetail
      initialTarget={initialTarget}
      applicant={applicant}
      applications={[applicant]}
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

test('a shortcut to a form under 다른 작업 expands the group and focuses the form', () => {
  render(view('입사 관리'))
  const detail = screen.getByRole('dialog')
  expect(within(detail).getByRole('button', { name: '다른 작업' })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  const form = within(detail).getByRole('form', { name: '입사 관리' })
  expect(form.closest('details')).toHaveAttribute('open')
  expect(form).toContainElement(document.activeElement as HTMLElement)
})
