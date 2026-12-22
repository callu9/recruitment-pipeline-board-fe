import { expect, test } from 'vitest'
import { createSeedApplicants } from '../../../mocks/seedApplicants'
import { groupApplicantsByStage } from './applicantBoard'
import { STAGES } from './stages'

test('groups applicants by stage and keeps the incoming order', () => {
  const applicants = createSeedApplicants(12)
  const groups = groupApplicantsByStage(applicants)
  expect(Object.keys(groups)).toEqual(STAGES.map(({ code }) => code))
  STAGES.forEach(({ code }) =>
    expect(groups[code].map(({ id }) => id)).toEqual(
      applicants.filter(({ stage }) => stage === code).map(({ id }) => id),
    ),
  )
  expect(Object.values(groups).flat()).toHaveLength(applicants.length)
})

test('returns every stage even for an empty list', () => {
  const groups = groupApplicantsByStage([])
  expect(Object.values(groups)).toEqual([[], [], [], [], []])
})
