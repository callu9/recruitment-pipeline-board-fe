import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import {
  loadApplicants,
  loadPositions,
  POSITIONS_STORAGE_KEY,
  saveApplicants,
  STORAGE_KEY,
} from './mockDb'
import { getRequirements } from '../features/recruitment-board/model/operations'
import type { Applicant } from '../features/recruitment-board/model/applicant.types'
import {
  DEFAULT_FAILURE_RATE,
  MAX_DELAY_MS,
  MIN_DELAY_MS,
  getMockDelay,
  resetMockApiTestConfig,
  setMockApiTestConfig,
} from './mockConfig'

const applicantsUrl = 'http://localhost/api/applicants'
const positionsUrl = 'http://localhost/api/positions'

/** A valid evaluation body for the applicant's position: one verdict per requirement and a result. */
const feedback = (applicant: Pick<Applicant, 'positionId'>, patch: object = {}) => {
  const { must, nice } = getRequirements(
    loadPositions().find(({ id }) => id === applicant.positionId),
  )
  return {
    reviewer: '김하나',
    judgements: [...must, ...nice].map((requirement) => ({ requirement, verdict: 'MET' })),
    result: 'PASS',
    ...patch,
  }
}

beforeEach(() => {
  localStorage.clear()
  resetMockApiTestConfig()
})

afterEach(() => {
  resetMockApiTestConfig()
})

describe('mock applicants API', () => {
  test('returns 30 distinct seeded applicants for the default demo', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })

    const response = await fetch(applicantsUrl)

    expect(response.status).toBe(200)
    const applicants = await response.json()
    expect(applicants).toHaveLength(30)
    expect(new Set(applicants.map(({ name }: { name: string }) => name)).size).toBe(30)
  })

  test('returns 503 when GET failure is forced', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 1 })

    const response = await fetch(applicantsUrl)

    expect(response.status).toBe(503)
    await expect(response.json()).resolves.toMatchObject({ code: 'MOCK_FAILURE' })
  })

  test('returns seeded positions', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })

    const response = await fetch(positionsUrl)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toHaveLength(6)
  })

  test('persists a successful PATCH', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })

    const response = await fetch(`${applicantsUrl}/applicant-001/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'INTERVIEW', overrideReason: '평가 없이 진행 승인' }),
    })

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      id: 'applicant-001',
      stage: 'INTERVIEW',
    })
    expect(loadApplicants().find(({ id }) => id === 'applicant-001')).toMatchObject({
      stage: 'INTERVIEW',
    })
  })

  test('requires a reason for rejection and keeps the rejection details in the applicant history', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const missingReason = await fetch(`${applicantsUrl}/applicant-001/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'REJECTED' }),
    })
    expect(missingReason.status).toBe(400)

    const response = await fetch(`${applicantsUrl}/applicant-001/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stage: 'REJECTED',
        transitionAt: '2026-09-08',
        rejectionReason: '경력 요건 불일치',
        rejectionMemo: '추후 재지원 가능',
      }),
    })
    expect(response.status).toBe(200)
    const updated = await response.json()
    expect(updated).toMatchObject({
      stage: 'REJECTED',
      rejectionReason: '경력 요건 불일치',
      rejectionMemo: '추후 재지원 가능',
      timeline: expect.arrayContaining([
        expect.objectContaining({ at: '2026-09-08', label: '서류검토 → 불합격' }),
      ]),
    })
    expect(updated).not.toHaveProperty('nextAction')
  })

  test('allows explicit detail-only correction without changing the ordinary one-way policy', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    await fetch(applicantsUrl)
    const response = await fetch(`${applicantsUrl}/applicant-001/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'OFFER', correction: true, transitionAt: '2026-09-08' }),
    })
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      stage: 'OFFER',
      timeline: expect.arrayContaining([
        expect.objectContaining({ label: '서류검토 → 처우협의 (단계 수정)' }),
      ]),
    })
  })

  test('does not change storage when PATCH failure is forced', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    await fetch(applicantsUrl)
    const before = localStorage.getItem('recruitment-pipeline-board:applicants:v3')
    setMockApiTestConfig({ delayMs: 0, failureRate: 1 })

    const response = await fetch(`${applicantsUrl}/applicant-001/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'INTERVIEW', overrideReason: '평가 없이 진행 승인' }),
    })

    expect(response.status).toBe(503)
    expect(localStorage.getItem('recruitment-pipeline-board:applicants:v3')).toBe(before)
  })

  test('does not initialize storage when the first PATCH fails', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 1 })

    const response = await fetch(`${applicantsUrl}/applicant-001/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'INTERVIEW', overrideReason: '평가 없이 진행 승인' }),
    })

    expect(response.status).toBe(503)
    expect(localStorage.getItem('recruitment-pipeline-board:applicants:v3')).toBeNull()
  })

  test.each([
    ['missing body', undefined, 'INVALID_BODY'],
    ['malformed JSON', '{', 'INVALID_BODY'],
    ['array body', '[]', 'INVALID_BODY'],
    ['null body', 'null', 'INVALID_BODY'],
    ['primitive body', '"HIRED"', 'INVALID_BODY'],
    ['non-string stage', '{"stage":3}', 'INVALID_STAGE'],
    ['unknown stage', '{"stage":"UNKNOWN"}', 'INVALID_STAGE'],
  ])('rejects %s without changing storage', async (_name, body, code) => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    await fetch(applicantsUrl)
    const before = localStorage.getItem('recruitment-pipeline-board:applicants:v3')

    const response = await fetch(`${applicantsUrl}/applicant-001/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
    })

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toMatchObject({ code })
    expect(localStorage.getItem('recruitment-pipeline-board:applicants:v3')).toBe(before)
  })

  test('rejects an unknown applicant without changing storage', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    await fetch(applicantsUrl)
    const before = localStorage.getItem('recruitment-pipeline-board:applicants:v3')

    const response = await fetch(`${applicantsUrl}/missing/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: 'HIRED' }),
    })

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toMatchObject({ code: 'NOT_FOUND' })
    expect(localStorage.getItem('recruitment-pipeline-board:applicants:v3')).toBe(before)
  })

  test('submits the current-stage evaluation and persists it', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const applicant = loadApplicants()[0]!
    const evaluation = applicant.evaluations!.find(({ type }) => type === 'SCREEN')!
    const { judgements } = feedback(applicant)

    const response = await fetch(`${applicantsUrl}/${applicant.id}/evaluations/${evaluation.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        feedback(applicant, {
          reviewer: '이서준',
          judgements: judgements.map((judgement, index) =>
            index ? judgement : { ...judgement, verdict: 'UNMET', note: ' 경력 2년 ' },
          ),
          result: 'HOLD',
          nextCheck: ' 과제 결과 확인 ',
        }),
      ),
    })

    const saved = {
      status: 'SUBMITTED',
      reviewer: '이서준',
      judgements: [{ ...judgements[0], verdict: 'UNMET', note: '경력 2년' }, ...judgements.slice(1)],
      result: 'HOLD',
      nextCheck: '과제 결과 확인',
    }
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      id: applicant.id,
      evaluations: expect.arrayContaining([
        expect.objectContaining({ id: evaluation.id, ...saved, submittedAt: expect.any(String) }),
      ]),
      timeline: expect.arrayContaining([
        expect.objectContaining({ label: '서류검토 피드백 작성 · 보류 · 과제 결과 확인' }),
      ]),
    })
    expect(loadApplicants()[0]?.evaluations?.find(({ id }) => id === evaluation.id)).toMatchObject(
      saved,
    )
  })

  type Feedback = ReturnType<typeof feedback>
  test.each<[string, (body: Feedback) => object]>([
    ['no result', (body) => ({ ...body, result: undefined })],
    ['an unknown result', (body) => ({ ...body, result: 'MAYBE' })],
    ['a hold that leaves nothing to check', (body) => ({ ...body, result: 'HOLD', nextCheck: ' ' })],
    ['no judgements', (body) => ({ ...body, judgements: undefined })],
    ['a requirement left out', (body) => ({ ...body, judgements: body.judgements.slice(1) })],
    [
      'a requirement judged twice',
      (body) => ({ ...body, judgements: [...body.judgements, body.judgements[0]] }),
    ],
    [
      'a requirement the position does not have',
      (body) => ({
        ...body,
        judgements: [...body.judgements.slice(1), { requirement: '없는 요건', verdict: 'MET' }],
      }),
    ],
    [
      'an unknown verdict',
      (body) => ({
        ...body,
        judgements: body.judgements.map((judgement) => ({ ...judgement, verdict: 'GOOD' })),
      }),
    ],
    ['an unknown reviewer', (body) => ({ ...body, reviewer: '없는 담당자' })],
  ])('rejects feedback with %s without changing storage', async (_name, change) => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const applicant = loadApplicants()[0]!
    const evaluation = applicant.evaluations![0]!
    const before = localStorage.getItem(STORAGE_KEY)

    const response = await fetch(`${applicantsUrl}/${applicant.id}/evaluations/${evaluation.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(change(feedback(applicant))),
    })

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toMatchObject({ code: 'INVALID_BODY' })
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before)
  })

  test('rejects malformed feedback JSON without changing storage', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const applicant = loadApplicants()[0]!
    const evaluation = applicant.evaluations![0]!
    const before = localStorage.getItem(STORAGE_KEY)

    const response = await fetch(`${applicantsUrl}/${applicant.id}/evaluations/${evaluation.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: '{',
    })

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toMatchObject({ code: 'INVALID_BODY' })
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before)
  })

  test('allows completing an earlier stage evaluation and preserves the original stage', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const applicants = loadApplicants()
    const applicant = applicants[0]!
    const otherEvaluation = {
      ...applicant.evaluations![0]!,
      id: 'interview-evaluation',
      type: 'INTERVIEW' as const,
    }
    saveApplicants(
      applicants.map((current) =>
        current.id === applicant.id
          ? { ...current, evaluations: [...current.evaluations!, otherEvaluation] }
          : current,
      ),
    )
    const before = localStorage.getItem(STORAGE_KEY)

    const response = await fetch(
      `${applicantsUrl}/${applicant.id}/evaluations/${otherEvaluation.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedback(applicant)),
      },
    )

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({
      stage: applicant.stage,
      evaluations: expect.arrayContaining([
        expect.objectContaining({ id: otherEvaluation.id, status: 'SUBMITTED' }),
      ]),
    })
    expect(localStorage.getItem(STORAGE_KEY)).not.toBe(before)
  })

  test('rejects overwriting submitted feedback without changing storage', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const applicants = loadApplicants()
    const applicant = applicants[0]!
    const evaluation = {
      ...applicant.evaluations![0]!,
      status: 'SUBMITTED' as const,
      judgements: [],
      result: 'PASS' as const,
      submittedAt: '2026-09-07',
    }
    saveApplicants(
      applicants.map((current) =>
        current.id === applicant.id ? { ...current, evaluations: [evaluation] } : current,
      ),
    )
    const before = localStorage.getItem(STORAGE_KEY)

    const response = await fetch(`${applicantsUrl}/${applicant.id}/evaluations/${evaluation.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(feedback(applicant, { reviewer: '이서준', result: 'FAIL' })),
    })

    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toMatchObject({ code: 'INVALID_EVALUATION' })
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before)

    const corrected = await fetch(`${applicantsUrl}/${applicant.id}/evaluations/${evaluation.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        feedback(applicant, { reviewer: '이서준', result: 'FAIL', correctionReason: '결과 정정' }),
      ),
    })
    expect(corrected.status).toBe(200)
    expect(loadApplicants()[0]?.evaluations?.[0]).toMatchObject({
      result: 'FAIL',
      revisions: [{ reviewer: evaluation.reviewer, result: 'PASS', reason: '결과 정정' }],
    })
  })

  test.each([
    ['applicant', `${applicantsUrl}/missing/evaluations/evaluation-1`],
    ['evaluation', `${applicantsUrl}/applicant-001/evaluations/missing`],
  ])('rejects a missing feedback %s without changing storage', async (_name, url) => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    loadApplicants()
    const before = localStorage.getItem(STORAGE_KEY)

    const response = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reviewer: '김하나', judgements: [], result: 'PASS' }),
    })

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toMatchObject({ code: 'NOT_FOUND' })
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before)
  })

  test('does not persist feedback when the mock failure is forced', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const applicant = loadApplicants()[0]!
    const evaluation = applicant.evaluations![0]!
    const before = localStorage.getItem(STORAGE_KEY)
    setMockApiTestConfig({ delayMs: 0, failureRate: 1 })

    const response = await fetch(`${applicantsUrl}/${applicant.id}/evaluations/${evaluation.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(feedback(applicant)),
    })

    expect(response.status).toBe(503)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before)
  })

  test.each([
    ['DOCUMENT_REVIEW', 'OFFER'],
    ['INTERVIEW', 'DOCUMENT_REVIEW'],
    ['HIRED', 'REJECTED'],
    ['REJECTED', 'INTERVIEW'],
  ] as const)(
    'rejects the forbidden %s → %s transition without changing storage',
    async (currentStage, targetStage) => {
      setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
      const applicants = loadApplicants()
      localStorage.setItem(
        'recruitment-pipeline-board:applicants:v3',
        JSON.stringify([{ ...applicants[0], stage: currentStage }]),
      )
      const before = localStorage.getItem('recruitment-pipeline-board:applicants:v3')

      const response = await fetch(`${applicantsUrl}/applicant-001/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: targetStage }),
      })

      expect(response.status).toBe(409)
      await expect(response.json()).resolves.toMatchObject({ code: 'INVALID_TRANSITION' })
      expect(localStorage.getItem('recruitment-pipeline-board:applicants:v3')).toBe(before)
    },
  )

  test('uses the documented delay range and default failure rate', () => {
    expect(getMockDelay(() => 0)).toBe(MIN_DELAY_MS)
    expect(getMockDelay(() => 0.999999)).toBe(MAX_DELAY_MS)
    expect(DEFAULT_FAILURE_RATE).toBe(0.15)
  })

  test('keeps two successful PATCH changes after a later GET', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })

    await Promise.all([
      fetch(`${applicantsUrl}/applicant-001/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: 'INTERVIEW', overrideReason: '평가 없이 진행 승인' }),
      }),
      fetch(`${applicantsUrl}/applicant-002/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: 'REJECTED', rejectionReason: '직무 요건 불일치' }),
      }),
    ])

    const response = await fetch(applicantsUrl)
    const applicants = await response.json()

    expect(applicants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'applicant-001', stage: 'INTERVIEW' }),
        expect.objectContaining({ id: 'applicant-002', stage: 'REJECTED' }),
      ]),
    )
  })
})

describe('evaluation API and position requirements', () => {
  test('judges against the requirements the position has now', async () => {
    setMockApiTestConfig({ delayMs: 0, failureRate: 0 })
    const applicant = loadApplicants()[0]!
    const seeded = feedback(applicant)
    const setRequirements = (requirements?: { must: string[]; nice: string[] }) =>
      localStorage.setItem(
        POSITIONS_STORAGE_KEY,
        JSON.stringify(
          loadPositions().map((position) =>
            position.id === applicant.positionId ? { ...position, requirements } : position,
          ),
        ),
      )
    setRequirements({ must: ['문제 해결'], nice: ['협업'] })
    const evaluation = applicant.evaluations!.find(({ type }) => type === 'SCREEN')!
    const send = (body: object) =>
      fetch(`${applicantsUrl}/${applicant.id}/evaluations/${evaluation.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    const before = localStorage.getItem(STORAGE_KEY)
    expect((await send(seeded)).status).toBe(400)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before)

    const judgements = feedback(applicant).judgements
    expect(judgements.map(({ requirement }) => requirement)).toEqual(['문제 해결', '협업'])
    expect((await send(feedback(applicant))).status).toBe(200)
    expect(
      loadApplicants()[0]?.evaluations?.find(({ id }) => id === evaluation.id)?.judgements,
    ).toEqual(judgements)

    // A position without requirements takes an evaluation with no judgements.
    setRequirements(undefined)
    expect((await send({ ...seeded, correctionReason: '요건 변경' })).status).toBe(400)
    expect((await send(feedback(applicant, { correctionReason: '요건 변경' }))).status).toBe(200)
    expect(
      loadApplicants()[0]?.evaluations?.find(({ id }) => id === evaluation.id)?.judgements,
    ).toEqual([])
  })
})
