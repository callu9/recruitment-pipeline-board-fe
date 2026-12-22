import { describe, expect, test } from 'vitest'
import { APPLICANT_ROLES } from '../features/recruitment-board/model/applicant.types'
import { STAGES } from '../features/recruitment-board/model/stages'
import { createSeedApplicants } from './seedApplicants'

describe('createSeedApplicants', () => {
  test('includes Korean and English names in the default seed', () => {
    const names = createSeedApplicants().map(({ name }) => name)

    expect(names).toContain('김민지')
    expect(names).toContain('Alex Kim')
  })

  test('keeps the default demo compact with distinct names and all roles and stages', () => {
    const applicants = createSeedApplicants(undefined, '2026-10-07')

    expect(applicants).toHaveLength(30)
    expect(new Set(applicants.map(({ name }) => name)).size).toBe(applicants.length)
    expect(new Set(applicants.map(({ role }) => role))).toEqual(new Set(APPLICANT_ROLES))
    expect(new Set(applicants.map(({ stage }) => stage))).toEqual(
      new Set(STAGES.map(({ code }) => code)),
    )
    expect(applicants.some(({ schedule }) => schedule?.date === '2026-10-07')).toBe(true)
    expect(applicants.some(({ stage, schedule }) => stage === 'INTERVIEW' && !schedule)).toBe(true)
  })

  test('creates the same applicants for the same size', () => {
    expect(createSeedApplicants(240)).toEqual(createSeedApplicants(240))
  })

  test('accepts an injected local date for deterministic operational dates', () => {
    const applicants = createSeedApplicants(2, '2026-09-07')

    expect(applicants[1]?.schedule?.date).toBe('2026-09-07')
    expect(applicants[0]?.dueDate).toBe('2026-09-05')
  })

  test('preserves requested size, unique IDs, and role and stage cycles', () => {
    const applicants = createSeedApplicants(13)

    expect(applicants).toHaveLength(13)
    expect(new Set(applicants.map(({ id }) => id))).toHaveLength(13)
    expect(applicants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'applicant-001',
          role: APPLICANT_ROLES[0],
          appliedAt: '2026-08-01T09:00:00.000Z',
          stage: STAGES[0].code,
          email: 'applicant1@example.com',
          phone: '010-1000-1000',
        }),
        expect.objectContaining({
          id: 'applicant-007',
          role: APPLICANT_ROLES[0],
          appliedAt: '2026-08-07T09:00:00.000Z',
          stage: STAGES[1].code,
          email: 'applicant7@example.com',
          phone: '010-1006-1042',
        }),
      ]),
    )
  })

  test('creates 1,000 applicants with unique IDs', () => {
    const applicants = createSeedApplicants(1000)

    expect(applicants).toHaveLength(1000)
    expect(new Set(applicants.map(({ id }) => id))).toHaveLength(1000)
    expect(new Set(applicants.map(({ name }) => name)).size).toBe(1000)
    expect(applicants[0]).toMatchObject({ id: 'applicant-001', stage: STAGES[0].code })
    expect(applicants[999]).toMatchObject({ id: 'applicant-1000' })
  })
})
