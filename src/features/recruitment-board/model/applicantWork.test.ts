import { expect, test } from 'vitest'
import { createSeedApplicants } from '../../../mocks/seedApplicants'
import type { Applicant } from './applicant.types'
import { getApplicantWork, getLifecycleLine, getPrimaryOperationTitles } from './applicantWork'
const base = createSeedApplicants(1, '2026-10-07')[0]
test('routes active evaluation to feedback instead of advancing the stage', () => {
  expect(getApplicantWork(base)?.target).toBe('evaluation')
})
test('prioritizes missing interview schedule over interview feedback', () => {
  expect(getApplicantWork({ ...base, stage: 'INTERVIEW', schedule: null })?.target).toBe(
    '면접 일정 관리',
  )
})
test('routes pending offer and accepted hire to their actual work', () => {
  expect(
    getApplicantWork({
      ...base,
      stage: 'OFFER',
      evaluations: [],
      offer: {
        conditions: '조건',
        proposedAt: '2026-10-07',
        responseDueDate: '2026-10-08',
        status: 'SENT',
        reason: '',
      },
    })?.target,
  ).toBe('오퍼 관리')
  expect(
    getApplicantWork({
      ...base,
      stage: 'HIRED',
      evaluations: [],
      offer: {
        conditions: '조건',
        proposedAt: '2026-10-07',
        responseDueDate: '2026-10-08',
        status: 'ACCEPTED',
        reason: '',
      },
      employment: { plannedStartDate: '2026-10-08', actualStartDate: '' },
    })?.target,
  ).toBe('입사 관리')
})
test('keeps incomplete terminal followup executable and inactive work in support', () => {
  expect(
    getApplicantWork({
      ...base,
      stage: 'REJECTED',
      evaluations: [],
      followUps: [{ id: 'task-1', label: '결과 통보', dueDate: '2026-10-08', done: false }],
    })?.target,
  ).toBe('후속 업무 관리')
  expect(getApplicantWork({ ...base, lifecycle: 'ON_HOLD' })?.target).toBe('지원 상태 관리')
  expect(getApplicantWork({ ...base, archivedAt: '2026-10-08' })?.target).toBe('보관·복원')
})
test('keeps a withdrawn notification actionable before offering support state changes', () => {
  expect(
    getApplicantWork(
      {
        ...base,
        lifecycle: 'WITHDRAWN',
        followUps: [
          {
            id: 'notification',
            label: '종료 통보',
            dueDate: '2026-10-01',
            done: false,
            active: true,
          },
        ],
      },
      '2026-10-08',
    )?.target,
  ).toBe('후속 업무 관리')
})
test('G17 R4: routes a due assignment check to the assignment form', () => {
  const work = getApplicantWork(
    {
      ...base!,
      followUps: [
        {
          id: `assignment-${base!.id}-${base!.positionId}`,
          label: '과제 제출 확인 · 과제 A',
          dueDate: '2026-10-07',
          done: false,
        },
      ],
    },
    '2026-10-07',
  )
  expect(work?.target).toBe('과제 관리')
})
test('G17 R6: an on-hold applicant with a pending assignment is routed to the status form', () => {
  const work = getApplicantWork(
    {
      ...base!,
      lifecycle: 'ON_HOLD',
      followUps: [
        {
          id: `assignment-${base!.id}-${base!.positionId}`,
          label: '과제 제출 확인 · 과제 A',
          dueDate: '2026-10-07',
          done: false,
        },
      ],
    },
    '2026-10-07',
  )
  expect(work?.target).toBe('지원 상태 관리')
})

test('shows the forms each stage needs up front and always the work target, but not the menu forms or 연락 기록', () => {
  const titles = (stage: Applicant['stage']) => [
    ...getPrimaryOperationTitles(
      { ...base, stage, evaluations: [], followUps: [] },
      {
        label: '',
        reason: '',
        target: 'progress',
      },
    ),
  ]
  expect(titles('DOCUMENT_REVIEW')).toEqual(['평가 계획·재평가', '과제 관리', 'progress'])
  expect(titles('INTERVIEW')).toEqual(['면접 일정 관리', '평가 계획·재평가', 'progress'])
  expect(titles('OFFER')).toEqual(['오퍼 관리', '입사 관리', 'progress'])
  // The seed's first applicant has no offer: 최종합격 without an acceptance is covered by its own test.
  expect(titles('HIRED')).toEqual(['오퍼 관리', '입사 관리', '후속 업무 관리', 'progress'])
  expect(titles('REJECTED')).toEqual(['progress'])
  expect(
    getPrimaryOperationTitles(
      { ...base, stage: 'HIRED' },
      { label: '', reason: '', target: '오퍼 관리' },
    ),
  ).toContain('오퍼 관리')
})

const quiet = {
  ...base,
  dueDate: undefined,
  schedule: null,
  evaluations: [],
  followUps: [],
  offer: undefined,
  employment: undefined,
}

test('an ended applicant with nothing pending has no next action', () => {
  expect(getApplicantWork({ ...quiet, stage: 'REJECTED' })).toBeNull()
  expect(getApplicantWork({ ...quiet, stage: 'HIRED' })).toBeNull()
  expect(getPrimaryOperationTitles({ ...quiet, stage: 'REJECTED' }, null)).toEqual(new Set())
})

test('the status line is empty while the application is in progress and drops empty parts', () => {
  expect(getLifecycleLine(quiet)).toBe('')
  expect(getLifecycleLine({ ...quiet, stage: 'REJECTED' })).toBe('')
  expect(getLifecycleLine({ ...quiet, stage: 'HIRED' })).toBe('')
  expect(getLifecycleLine({ ...quiet, lifecycle: 'ON_HOLD', lifecycleReason: '' })).toBe('보류')
  expect(getLifecycleLine({ ...quiet, lifecycle: 'WITHDRAWN', lifecycleReason: '개인 사정' })).toBe(
    '철회 · 개인 사정',
  )
  expect(getLifecycleLine({ ...quiet, stage: 'REJECTED', archivedAt: '2026-10-08' })).toBe('보관됨')
})

test('issue #51 3-2: 최종합격 offers 오퍼 관리 only while no valid accepted offer is on record', () => {
  const offer = {
    conditions: '연봉 6,200만 원',
    proposedAt: '2026-10-01',
    responseDueDate: '2026-10-08',
    status: 'ACCEPTED' as const,
    reason: '',
  }
  const hired = { ...base, stage: 'HIRED' as const, evaluations: [], followUps: [] }
  const titles = (applicant: Applicant) => [...getPrimaryOperationTitles(applicant, null)]
  // Accepted and still valid: the start date can be saved, so the stage's two forms as before.
  expect(titles({ ...hired, offer })).toEqual(['입사 관리', '후속 업무 관리'])
  // Hired with no offer, one not accepted yet, or an acceptance a withdrawal ended: the offer form first.
  for (const none of [
    undefined,
    { ...offer, status: 'SENT' as const },
    { ...offer, active: false },
  ])
    expect(titles({ ...hired, offer: none })).toEqual(['오퍼 관리', '입사 관리', '후속 업무 관리'])
  // 불합격 has no offer to record.
  expect(titles({ ...hired, stage: 'REJECTED', offer: undefined })).toEqual([])
})
