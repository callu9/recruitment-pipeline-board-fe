import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { StageConfirmationDialog } from './StageConfirmationDialog'
import type { ApplicantStage } from '../model/applicant.types'
import { createSeedApplicants } from '../../../mocks/seedApplicants'

if (!HTMLDialogElement.prototype.showModal)
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
if (!HTMLDialogElement.prototype.close)
  HTMLDialogElement.prototype.close = function () {
    this.open = false
    this.dispatchEvent(new Event('close'))
  }

const seed = createSeedApplicants(1, '2026-12-28')[0]!
const NOTICE = '최종합격·불합격은 단계 정정으로만 되돌릴 수 있습니다.'
/** The window as the app opens it for a move of `from` to `targetStage`. */
const open = (from: ApplicantStage, targetStage: ApplicantStage, correction = false) => {
  const view = render(
    <StageConfirmationDialog
      confirmation={{ applicant: { ...seed, stage: from }, targetStage, trigger: null, correction }}
      onCancel={() => {}}
      onConfirm={() => {}}
    />,
  )
  return { ...view, dialog: screen.getByRole('dialog') }
}

test('issue #51 6-2: the question names the stage with 으로 or 로 by its final consonant', () => {
  for (const [from, target, said] of [
    ['DOCUMENT_REVIEW', 'INTERVIEW', '서류검토에서 면접으로'],
    ['INTERVIEW', 'OFFER', '면접에서 처우협의로'],
    ['OFFER', 'HIRED', '처우협의에서 최종합격으로'],
    ['INTERVIEW', 'REJECTED', '면접에서 불합격으로'],
  ] as const) {
    const { dialog, unmount } = open(from, target)
    expect(dialog).toHaveTextContent(`${seed.name}님을 ${said} 변경할까요?`)
    unmount()
  }
  // A correction can go back to 서류검토 too.
  const { dialog } = open('INTERVIEW', 'OFFER', true)
  fireEvent.change(within(dialog).getByLabelText('변경할 단계'), {
    target: { value: 'DOCUMENT_REVIEW' },
  })
  expect(dialog).toHaveTextContent(`${seed.name}님을 면접에서 서류검토로 정정할까요?`)
})

test('issue #51 6-3: the correction is called 단계 정정 in its window as in the menu, and the note on 최종합격·불합격 shows only on a move to one of them', () => {
  const correction = open('INTERVIEW', 'DOCUMENT_REVIEW', true)
  expect(correction.dialog).toHaveAccessibleName('단계 정정 확인')
  expect(correction.dialog).toHaveTextContent('정정 내역은 기록에 남습니다.')
  expect(correction.dialog).not.toHaveTextContent('수정')
  expect(correction.dialog).not.toHaveTextContent(NOTICE)
  correction.unmount()

  for (const [from, target, shown] of [
    ['DOCUMENT_REVIEW', 'INTERVIEW', false],
    ['INTERVIEW', 'OFFER', false],
    ['OFFER', 'HIRED', true],
    ['DOCUMENT_REVIEW', 'REJECTED', true],
  ] as const) {
    const { dialog, unmount } = open(from, target)
    expect(dialog).toHaveAccessibleName('단계 변경 확인')
    expect(dialog.textContent!.includes(NOTICE), `${from} → ${target}`).toBe(shown)
    expect(dialog).not.toHaveTextContent('단계 수정')
    unmount()
  }
})
