import { expect, test } from 'vitest'
import { createSeedApplicants } from '../../../mocks/seedApplicants'
import {
  applyStageTransition,
  canTransitionTo,
  getAllowedNextStages,
  getCurrentStageEvaluation,
  getLocalDateString,
  hasAcceptedOffer,
  isHired,
  isInProgress,
  submitApplicantEvaluation,
} from './stages'

test.each([
  ['DOCUMENT_REVIEW', ['INTERVIEW', 'REJECTED']],
  ['INTERVIEW', ['OFFER', 'REJECTED']],
  ['OFFER', ['HIRED', 'REJECTED']],
  ['HIRED', []],
  ['REJECTED', []],
] as const)('allows only the next stages from %s', (currentStage, expectedStages) => {
  expect(getAllowedNextStages(currentStage)).toEqual(expectedStages)
})

test('rejects skipped, previous, and terminal-stage moves', () => {
  expect(canTransitionTo('DOCUMENT_REVIEW', 'OFFER')).toBe(false)
  expect(canTransitionTo('INTERVIEW', 'DOCUMENT_REVIEW')).toBe(false)
  expect(canTransitionTo('HIRED', 'REJECTED')).toBe(false)
  expect(canTransitionTo('REJECTED', 'INTERVIEW')).toBe(false)
})

test('formats a local date without making pure calendar transforms depend on the clock', () => {
  expect(getLocalDateString(new Date(2026, 8, 8, 23, 59))).toBe('2026-09-08')
})

test('updates stage, next action, timeline, and rejection details as one transition', () => {
  const applicant = {
    id: 'applicant-1',
    name: '김민지',
    role: '프론트엔드 개발자' as const,
    appliedAt: '2026-08-01T09:00:00.000Z',
    stage: 'INTERVIEW' as const,
    email: 'minji@example.com',
    phone: '010-0000-0001',
    experienceYears: 3,
    skills: ['React'],
    note: '',
    nextAction: '면접 준비',
    timeline: [{ id: 'initial', at: '2026-09-01', label: '지원서 접수' }],
  }

  const updated = applyStageTransition(applicant, 'REJECTED', '2026-09-08', {
    rejectionReason: '경력 요건 불일치',
    rejectionMemo: '유사 포지션을 추후 검토',
  })

  expect(updated).toMatchObject({
    stage: 'REJECTED',
    nextAction: undefined,
    rejectionReason: '경력 요건 불일치',
    rejectionMemo: '유사 포지션을 추후 검토',
  })
  expect(updated.timeline).toHaveLength(2)
  expect(updated.timeline?.[1]).toMatchObject({ at: '2026-09-08', label: '면접 → 불합격' })
  expect(applicant.stage).toBe('INTERVIEW')
})

test('maps the active stage to its evaluation', () => {
  const applicant = {
    id: 'applicant-1',
    name: '김민지',
    role: '프론트엔드 개발자' as const,
    appliedAt: '2026-08-01T09:00:00.000Z',
    stage: 'DOCUMENT_REVIEW' as const,
    email: 'minji@example.com',
    phone: '010-0000-0001',
    experienceYears: 3,
    skills: ['React'],
    note: '',
    owner: '김하나' as const,
    evaluations: [
      {
        id: 'screen-1',
        type: 'SCREEN' as const,
        status: 'PENDING' as const,
        dueDate: '2026-09-08',
        reviewer: '김하나' as const,
      },
    ],
  }

  expect(getCurrentStageEvaluation(applicant)?.id).toBe('screen-1')
})

test('submits feedback without mutating the source applicant', () => {
  const applicant = {
    id: 'applicant-1',
    name: '김민지',
    role: '프론트엔드 개발자' as const,
    appliedAt: '2026-08-01T09:00:00.000Z',
    stage: 'DOCUMENT_REVIEW' as const,
    email: 'minji@example.com',
    phone: '010-0000-0001',
    experienceYears: 3,
    skills: ['React'],
    note: '',
    owner: '김하나' as const,
    evaluations: [
      {
        id: 'screen-1',
        type: 'SCREEN' as const,
        status: 'PENDING' as const,
        dueDate: '2026-09-08',
        reviewer: '김하나' as const,
      },
    ],
    timeline: [],
  }

  const updated = submitApplicantEvaluation(
    applicant,
    'screen-1',
    {
      reviewer: '이서준',
      judgements: [
        { requirement: 'React 3년 이상', verdict: 'MET', note: '  경력 3년  ' },
        { requirement: 'TypeScript', verdict: 'UNKNOWN', note: ' ' },
      ],
      result: 'HOLD',
      nextCheck: '  과제 결과 확인  ',
    },
    '2026-09-08',
  )

  // A blank ground is not stored, and the record says what the evaluation concluded.
  expect(updated.evaluations?.[0]).toEqual({
    ...applicant.evaluations[0],
    status: 'SUBMITTED',
    reviewer: '이서준',
    judgements: [
      { requirement: 'React 3년 이상', verdict: 'MET', note: '경력 3년' },
      { requirement: 'TypeScript', verdict: 'UNKNOWN' },
    ],
    result: 'HOLD',
    nextCheck: '과제 결과 확인',
    submittedAt: '2026-09-08',
    revisions: undefined,
  })
  // The history line says so, and names the evaluation it was written for.
  expect(updated.timeline?.at(-1)).toMatchObject({
    label: '서류검토 피드백 작성 · 보류 · 과제 결과 확인',
    evaluationId: 'screen-1',
  })
  expect(applicant.evaluations[0]?.status).toBe('PENDING')

  // Evaluating again keeps the first evaluation as a revision; what was left to check belongs to HOLD only.
  const corrected = submitApplicantEvaluation(
    updated,
    'screen-1',
    {
      reviewer: '김하나',
      judgements: [{ requirement: 'TypeScript', verdict: 'MET' }],
      result: 'PASS',
      nextCheck: '남기지 않는 값',
      correctionReason: '과제 확인',
    },
    // The moment of the save, as the app gives it.
    '2026-09-09T10:30:00',
  )
  expect(corrected.evaluations?.[0]).toMatchObject({
    reviewer: '김하나',
    judgements: [{ requirement: 'TypeScript', verdict: 'MET' }],
    result: 'PASS',
    nextCheck: undefined,
    // The evaluation keeps the day.
    submittedAt: '2026-09-09',
    revisions: [
      {
        reviewer: '이서준',
        judgements: updated.evaluations![0].judgements,
        result: 'HOLD',
        nextCheck: '과제 결과 확인',
        submittedAt: '2026-09-08',
        reason: '과제 확인',
      },
    ],
  })
  // Its line keeps the moment, so 기록 can tell it from what else was written that day.
  expect(corrected.timeline?.at(-1)).toMatchObject({
    at: '2026-09-09T10:30:00',
    label: '서류검토 피드백 수정 · 합격',
    reason: '과제 확인',
    evaluationId: 'screen-1',
  })
})

test('creates one pending evaluation when entering an active stage', () => {
  const applicant = {
    id: 'applicant-1',
    name: '김민지',
    role: '프론트엔드 개발자' as const,
    appliedAt: '2026-08-01T09:00:00.000Z',
    stage: 'DOCUMENT_REVIEW' as const,
    email: 'minji@example.com',
    phone: '010-0000-0001',
    experienceYears: 3,
    skills: ['React'],
    note: '',
    owner: '김하나' as const,
    schedule: {
      date: '2026-09-10',
      startTime: '10:00',
      endTime: '11:00',
      format: 'VIDEO' as const,
      interviewer: '이서준',
    },
    evaluations: [
      {
        id: 'screen-1',
        type: 'SCREEN' as const,
        status: 'SUBMITTED' as const,
        dueDate: '2026-09-08',
        reviewer: '김하나' as const,
        judgements: [],
        result: 'PASS' as const,
        submittedAt: '2026-09-08',
      },
    ],
    timeline: [],
  }

  const updated = applyStageTransition(applicant, 'INTERVIEW', '2026-09-08')

  expect(updated.evaluations?.filter(({ type }) => type === 'INTERVIEW')).toEqual([
    expect.objectContaining({ status: 'PENDING', reviewer: '이서준', dueDate: '2026-09-10' }),
  ])
})

test('creates no evaluation when entering 처우협의', () => {
  const applicant = {
    id: 'applicant-1',
    name: '김민지',
    role: '프론트엔드 개발자' as const,
    appliedAt: '2026-08-01T09:00:00.000Z',
    stage: 'INTERVIEW' as const,
    email: 'minji@example.com',
    phone: '010-0000-0001',
    experienceYears: 3,
    skills: ['React'],
    note: '',
    owner: '김하나' as const,
    schedule: {
      date: '2026-09-01',
      startTime: '10:00',
      endTime: '11:00',
      format: 'VIDEO' as const,
      interviewer: '이서준',
    },
    evaluations: [],
    timeline: [],
  }

  const updated = applyStageTransition(applicant, 'OFFER', '2026-09-08')

  expect(updated.evaluations).toEqual([])
})

test('does not duplicate an evaluation that already exists for the target stage', () => {
  const applicant = {
    id: 'applicant-1',
    name: '김민지',
    role: '프론트엔드 개발자' as const,
    appliedAt: '2026-08-01T09:00:00.000Z',
    stage: 'DOCUMENT_REVIEW' as const,
    email: 'minji@example.com',
    phone: '010-0000-0001',
    experienceYears: 3,
    skills: ['React'],
    note: '',
    owner: '김하나' as const,
    evaluations: [
      {
        id: 'interview-1',
        type: 'INTERVIEW' as const,
        status: 'PENDING' as const,
        dueDate: '2026-09-10',
        reviewer: '이서준' as const,
      },
    ],
    timeline: [],
  }

  const updated = applyStageTransition(applicant, 'INTERVIEW', '2026-09-08')

  expect(updated.evaluations?.filter(({ type }) => type === 'INTERVIEW')).toHaveLength(1)
})
test('Form sync R4: returning to the interview stage does not reactivate a cancelled schedule', () => {
  const base = {
    ...createSeedApplicants(1, '2026-10-07')[0]!,
    stage: 'INTERVIEW' as const,
    schedule: {
      date: '2026-10-10',
      startTime: '10:00',
      endTime: '11:00',
      format: 'VIDEO' as const,
      interviewer: '김하나',
      status: 'CANCELLED' as const,
      round: 1,
      active: false,
    },
  }
  const rejected = applyStageTransition(base, 'REJECTED', '2026-10-11', {
    rejectionReason: '역량 미달',
  })
  const corrected = applyStageTransition(rejected, 'INTERVIEW', '2026-10-12', { correction: true })
  expect(corrected.schedule?.active).toBe(false)
  const planned = applyStageTransition(
    applyStageTransition(
      { ...base, schedule: { ...base.schedule, status: 'PLANNED' as const, active: true } },
      'REJECTED',
      '2026-10-11',
      { rejectionReason: '역량 미달' },
    ),
    'INTERVIEW',
    '2026-10-12',
    { correction: true },
  )
  expect(planned.schedule?.active).toBe(true)
})

test('counts as hired only an applicant in 최종합격 who has not withdrawn or declined the offer', () => {
  const hired = { ...createSeedApplicants(1, '2026-10-07')[0]!, stage: 'HIRED' as const }
  // In progress, and on hold: still hired.
  expect(isHired(hired)).toBe(true)
  expect(isHired({ ...hired, lifecycle: 'ACTIVE' })).toBe(true)
  expect(isHired({ ...hired, lifecycle: 'ON_HOLD' })).toBe(true)
  // Gone: not hired, and hired again once resumed.
  expect(isHired({ ...hired, lifecycle: 'WITHDRAWN' })).toBe(false)
  expect(isHired({ ...hired, lifecycle: 'OFFER_DECLINED' })).toBe(false)
  expect(isHired({ ...hired, lifecycle: 'ACTIVE', lifecycleReason: '다시 진행' })).toBe(true)
  // Another stage is not hired, whatever the lifecycle.
  for (const stage of ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER', 'REJECTED'] as const)
    expect(isHired({ ...hired, stage })).toBe(false)
})

test('issue #51 2: in progress is every stage before a result, on hold included; withdrawn, declined, ended or archived is not', () => {
  const screening = createSeedApplicants(1, '2026-12-28')[0]!
  for (const stage of ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER'] as const) {
    expect(isInProgress({ ...screening, stage })).toBe(true)
    expect(isInProgress({ ...screening, stage, lifecycle: 'ACTIVE' })).toBe(true)
    // On hold is still in progress, as hasLeft says.
    expect(isInProgress({ ...screening, stage, lifecycle: 'ON_HOLD' })).toBe(true)
    expect(isInProgress({ ...screening, stage, lifecycle: 'WITHDRAWN' })).toBe(false)
    expect(isInProgress({ ...screening, stage, lifecycle: 'OFFER_DECLINED' })).toBe(false)
    expect(isInProgress({ ...screening, stage, archivedAt: '2026-12-20' })).toBe(false)
  }
  for (const stage of ['HIRED', 'REJECTED'] as const)
    expect(isInProgress({ ...screening, stage })).toBe(false)
})

test('issue #51 3: an accepted offer is valid only while the application it was made in goes on', () => {
  const offer = {
    conditions: '연봉 6,200만 원',
    proposedAt: '2026-12-20',
    responseDueDate: '2026-12-27',
    status: 'ACCEPTED' as const,
    reason: '',
  }
  const offered = { ...createSeedApplicants(1, '2026-12-28')[0]!, stage: 'OFFER' as const, offer }
  expect(hasAcceptedOffer(offered)).toBe(true)
  expect(hasAcceptedOffer({ ...offered, stage: 'HIRED' })).toBe(true)
  // Not accepted, not there, or ended with a withdrawal, a decline or a rejection.
  expect(hasAcceptedOffer({ ...offered, offer: { ...offer, status: 'SENT' } })).toBe(false)
  expect(hasAcceptedOffer({ ...offered, offer: undefined })).toBe(false)
  expect(hasAcceptedOffer({ ...offered, offer: { ...offer, active: false } })).toBe(false)
  expect(hasAcceptedOffer({ ...offered, lifecycle: 'WITHDRAWN' })).toBe(false)
  expect(hasAcceptedOffer({ ...offered, stage: 'REJECTED' })).toBe(false)
  expect(hasAcceptedOffer({ ...offered, archivedAt: '2026-12-28' })).toBe(false)
})

test('issue #51 6-3: a correction is recorded as 단계 정정, the word of its menu', () => {
  const applicant = { ...createSeedApplicants(1, '2026-12-28')[0]!, stage: 'INTERVIEW' as const }
  const label = (correction?: boolean) =>
    applyStageTransition(applicant, 'DOCUMENT_REVIEW', '2026-12-28', {
      actor: '김하나',
      correction,
    }).timeline!.at(-1)!.label
  expect(label(true)).toBe('면접 → 서류검토 (단계 정정)')
  expect(applyStageTransition(applicant, 'OFFER', '2026-12-28').timeline!.at(-1)!.label).toBe(
    '면접 → 처우협의',
  )
})
