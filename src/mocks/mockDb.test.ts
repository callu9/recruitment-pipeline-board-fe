import { afterEach, describe, expect, test, vi } from 'vitest'
import type { Applicant } from '../features/recruitment-board/model/applicant.types'
import { getLocalDateString } from '../features/recruitment-board/model/stages'
import { resetMockApiTestConfig, setMockApiTestConfig } from './mockConfig'
import {
  POSITIONS_STORAGE_KEY,
  STORAGE_KEY,
  getApplicantsStorageKey,
  loadApplicants,
  loadPositions,
  saveApplicants,
  updateApplicantEvaluation,
  updateApplicantStage,
} from './mockDb'
import { createSeedApplicants, SEED_POSITIONS } from './seedApplicants'

const validApplicant: Applicant = {
  id: 'applicant-001',
  name: '지원자 001',
  role: '프론트엔드 개발자',
  appliedAt: '2026-08-01T09:00:00.000Z',
  stage: 'DOCUMENT_REVIEW',
  email: 'applicant1@example.com',
  phone: '010-1000-1000',
  experienceYears: 3,
  skills: ['React', 'TypeScript'],
  note: '프론트엔드 개발자 지원자',
}

afterEach(() => {
  localStorage.clear()
  resetMockApiTestConfig()
  vi.restoreAllMocks()
})

describe('loadApplicants', () => {
  test('preserves a larger stored list and edits even when applicant names repeat', () => {
    const storedApplicants = createSeedApplicants(240).map((applicant) => ({
      ...applicant,
      name: 'Saved Applicant',
    }))
    storedApplicants[0] = {
      ...storedApplicants[0],
      stage: 'INTERVIEW',
      notes: [{ id: 'saved-note', author: '김하나', createdAt: '2026-10-07', text: '보존할 메모' }],
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedApplicants))

    expect(loadApplicants()).toEqual(storedApplicants)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')).toEqual(storedApplicants)
  })

  test('backfills workspace fields for valid legacy records without changing applicant data', () => {
    const legacyApplicant = {
      ...validApplicant,
      name: 'Saved Applicant',
      stage: 'INTERVIEW' as const,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify([legacyApplicant]))

    const migrated = loadApplicants()

    expect(migrated).toHaveLength(1)
    expect(migrated[0]).toMatchObject({
      ...legacyApplicant,
      owner: '김하나',
      positionId: 'position-frontend',
      nextAction: expect.any(String),
      dueDate: expect.any(String),
      evaluations: expect.any(Array),
      notes: expect.any(Array),
      timeline: expect.any(Array),
    })
    expect(migrated[0]?.schedule).toBeDefined()
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')[0]).toMatchObject({
      stage: 'INTERVIEW',
      name: 'Saved Applicant',
    })
  })

  test('gives stored applicants without a timeline or notes empty lists instead of seed data', () => {
    const stored = { ...validApplicant, stage: 'DOCUMENT_REVIEW' as const }
    localStorage.setItem(STORAGE_KEY, JSON.stringify([stored]))

    const [migrated] = loadApplicants()

    expect(migrated?.timeline).toEqual([])
    expect(migrated?.notes).toEqual([])
    expect(migrated?.stage).toBe('DOCUMENT_REVIEW')
  })

  test('stores seed data only when storage is empty', () => {
    const applicants = loadApplicants()

    expect(applicants.map(({ name }) => name)).toContain('이하은')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')).toEqual(applicants)
  })

  test('ignores data saved under the previous storage keys and leaves it untouched', () => {
    const oldApplicants = JSON.stringify([{ ...validApplicant, name: '예전 지원자' }])
    const oldPositions = JSON.stringify([{ ...SEED_POSITIONS[0], title: '예전 포지션' }])
    localStorage.setItem('recruitment-pipeline-board:applicants:v1', oldApplicants)
    localStorage.setItem('recruitment-pipeline-board:positions:v1', oldPositions)

    expect(STORAGE_KEY).toBe('recruitment-pipeline-board:applicants:v3')
    expect(POSITIONS_STORAGE_KEY).toBe('recruitment-pipeline-board:positions:v3')
    expect(loadApplicants()).toEqual(createSeedApplicants())
    expect(loadPositions()).toEqual(SEED_POSITIONS)
    expect(localStorage.getItem('recruitment-pipeline-board:applicants:v1')).toBe(oldApplicants)
    expect(localStorage.getItem('recruitment-pipeline-board:positions:v1')).toBe(oldPositions)
  })

  test('isolates the 1,000 applicant mode and preserves its stage updates', () => {
    saveApplicants([{ ...validApplicant, name: 'Default mode applicant' }])
    const defaultStorage = localStorage.getItem(STORAGE_KEY)

    setMockApiTestConfig({ applicantSeedSize: 1000 })
    const performanceApplicants = loadApplicants()
    const performanceStorageKey = getApplicantsStorageKey()

    expect(performanceStorageKey).toBe(`${STORAGE_KEY}:1000`)
    expect(performanceApplicants).toHaveLength(1000)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(defaultStorage)

    updateApplicantStage('applicant-001', 'INTERVIEW')

    expect(loadApplicants().find(({ id }) => id === 'applicant-001')).toMatchObject({
      stage: 'INTERVIEW',
      nextAction: expect.any(String),
    })
    expect(loadApplicants().find(({ id }) => id === 'applicant-001')?.timeline).toHaveLength(2)
    expect(JSON.parse(localStorage.getItem(performanceStorageKey) ?? '[]')).toHaveLength(1000)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(defaultStorage)
  })

  test.each([
    ['id', { ...validApplicant, id: 1 }],
    [
      'missing name',
      {
        id: 'applicant-001',
        role: '프론트엔드 개발자',
        appliedAt: '2026-08-01T09:00:00.000Z',
        stage: 'DOCUMENT_REVIEW',
        email: 'applicant1@example.com',
        phone: '010-1000-1000',
        experienceYears: 3,
        skills: ['React', 'TypeScript'],
        note: '프론트엔드 개발자 지원자',
      },
    ],
    ['role', { ...validApplicant, role: 'Unknown Role' }],
    ['appliedAt', { ...validApplicant, appliedAt: 1 }],
    ['stage', { ...validApplicant, stage: 'UNKNOWN' }],
    ['email', { ...validApplicant, email: 1 }],
    ['phone', { ...validApplicant, phone: 1 }],
    ['experienceYears', { ...validApplicant, experienceYears: '3' }],
    ['skills', { ...validApplicant, skills: ['React', 1] }],
    ['note', { ...validApplicant, note: 1 }],
  ])('resets storage when %s is invalid', (_field, applicant) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([applicant]))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    expect(loadApplicants()).toHaveLength(30)
    expect(warn).toHaveBeenCalled()
  })
})

describe('updateApplicantEvaluation', () => {
  test('updates one evaluation and leaves other applicants unchanged', () => {
    const applicants = createSeedApplicants(2)
    saveApplicants(applicants)
    const evaluation = applicants[0]?.evaluations?.[0]
    expect(evaluation).toBeDefined()

    const updated = updateApplicantEvaluation(
      applicants[0]!.id,
      evaluation!.id,
      {
        reviewer: '이서준',
        judgements: [{ requirement: 'TypeScript', verdict: 'MET', note: '이력서 · TypeScript' }],
        result: 'PASS',
      },
      '2026-09-08',
    )

    expect(updated.evaluations?.[0]).toMatchObject({
      status: 'SUBMITTED',
      result: 'PASS',
      judgements: [{ requirement: 'TypeScript', verdict: 'MET', note: '이력서 · TypeScript' }],
    })
    expect(loadApplicants()[1]).toEqual(applicants[1])

    // A save from the app is stamped with its moment on the history line and with its day on the evaluation.
    const line = updateApplicantEvaluation(applicants[0]!.id, evaluation!.id, {
      reviewer: '이서준',
      judgements: [],
      result: 'PASS',
      correctionReason: '근거 보완',
    }).timeline!.at(-1)!
    expect(line.at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    expect(loadApplicants()[0]!.evaluations![0]!.submittedAt).toBe(getLocalDateString(line.at))
  })
})
