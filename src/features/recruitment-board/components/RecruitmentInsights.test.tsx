import { render, screen, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { createSeedApplicants } from '../../../mocks/seedApplicants'
import { RecruitmentInsights } from './RecruitmentInsights'

test('lists each exit reason once with its count', () => {
  const applicants = createSeedApplicants(3).map((applicant, index) => ({
    ...applicant,
    lifecycle: 'WITHDRAWN' as const,
    lifecycleReason: index < 2 ? '타사 합류' : '복지',
  }))
  render(<RecruitmentInsights applicants={applicants} />)
  const section = screen.getByRole('heading', { name: '종료 사유' }).parentElement!
  const items = within(section).getAllByRole('listitem')
  expect(items.map((item) => item.textContent)).toEqual(['타사 합류 · 2건', '복지 · 1건'])
})
