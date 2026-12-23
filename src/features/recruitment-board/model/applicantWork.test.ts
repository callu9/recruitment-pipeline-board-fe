import { expect, test } from 'vitest'
import { createSeedApplicants } from '../../../mocks/seedApplicants'
import type { Applicant } from './applicant.types'
import {
  getApplicantWork,
  getApplicantWorkLine,
  getLifecycleLine,
  getPrimaryOperationTitles,
} from './applicantWork'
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

test('shows the forms each stage needs up front and always the work target', () => {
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
  expect(titles('DOCUMENT_REVIEW')).toEqual(
    expect.arrayContaining(['담당 업무 편집', '평가 계획·재평가', '과제 관리', '연락 기록']),
  )
  expect(titles('INTERVIEW')).toEqual(
    expect.arrayContaining(['면접 일정 관리', '평가 계획·재평가', '연락 기록']),
  )
  expect(titles('OFFER')).toEqual(expect.arrayContaining(['오퍼 관리', '연락 기록', '입사 관리']))
  expect(titles('HIRED')).toEqual(expect.arrayContaining(['입사 관리', '후속 업무 관리']))
  expect(titles('REJECTED')).toEqual(expect.arrayContaining(['연락 기록', '보관·복원']))
  expect(titles('HIRED')).not.toContain('오퍼 관리')
  expect(
    getPrimaryOperationTitles(
      { ...base, stage: 'HIRED' },
      { label: '', reason: '', target: '오퍼 관리' },
    ),
  ).toContain('오퍼 관리')
})

const pendingScreen = {
  id: 'screen',
  type: 'SCREEN' as const,
  status: 'PENDING' as const,
  dueDate: '2026-10-08',
  reviewer: '김하나' as const,
}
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
  expect(getPrimaryOperationTitles({ ...quiet, stage: 'REJECTED' }, null)).toEqual(
    new Set(['연락 기록', '보관·복원']),
  )
})

test('the next action line leaves out an ended stage with work in the queue, unless the detail asks for it', () => {
  const ended = {
    ...quiet,
    stage: 'REJECTED' as const,
    followUps: [{ id: 'task-1', label: '결과 통보', dueDate: '2026-10-06', done: false }],
  }
  expect(getApplicantWork(ended, '2026-10-07')?.label).toBe('후속 업무 처리')
  expect(getApplicantWorkLine(ended, '2026-10-07')).toBeNull()
  expect(getApplicantWorkLine(ended, '2026-10-07', true)).toMatchObject({
    work: { label: '후속 업무 처리', target: '후속 업무 관리', reason: '결과 통보' },
    late: true,
    due: '2026.10.06',
  })
})

test('the next action line shows the due date and marks a late applicant by its oldest date', () => {
  const review = { ...quiet, stage: 'DOCUMENT_REVIEW' as const, evaluations: [pendingScreen] }
  expect(getApplicantWorkLine(review, '2026-10-07')).toMatchObject({
    work: { label: '평가 작성' },
    late: false,
    due: '2026.10.08 · 내일 마감',
    schedule: '',
  })
  expect(getApplicantWorkLine({ ...review, dueDate: '2026-10-05' }, '2026-10-07')).toMatchObject({
    work: { label: '평가 작성' },
    late: true,
    due: '2026.10.05 · 2일 지연',
  })
})

test('the next action line shows the interview once, as the due text or beside it', () => {
  const interview = {
    ...quiet,
    stage: 'INTERVIEW' as const,
    schedule: {
      date: '2026-10-09',
      startTime: '14:00',
      endTime: '15:00',
      format: 'VIDEO' as const,
      interviewer: '이서준',
    },
  }
  expect(getApplicantWorkLine(interview, '2026-10-07')).toMatchObject({
    work: { label: '면접 일정 확인' },
    due: '2026.10.09 14:00 · 화상 면접',
    schedule: '',
  })
  expect(
    getApplicantWorkLine(
      { ...interview, evaluations: [{ ...pendingScreen, type: 'INTERVIEW' as const }] },
      '2026-10-07',
    ),
  ).toMatchObject({
    work: { label: '평가 작성' },
    due: '2026.10.08 · 내일 마감',
    schedule: '2026.10.09 14:00 · 화상 면접',
  })
})

test('the status line never says 진행 for an ended or archived applicant and drops empty parts', () => {
  expect(getLifecycleLine(quiet)).toBe('진행')
  expect(getLifecycleLine({ ...quiet, stage: 'REJECTED' })).toBe('')
  expect(getLifecycleLine({ ...quiet, stage: 'HIRED' })).toBe('')
  expect(getLifecycleLine({ ...quiet, lifecycle: 'ON_HOLD', lifecycleReason: '' })).toBe('보류')
  expect(getLifecycleLine({ ...quiet, lifecycle: 'WITHDRAWN', lifecycleReason: '개인 사정' })).toBe(
    '철회 · 개인 사정',
  )
  expect(getLifecycleLine({ ...quiet, stage: 'REJECTED', archivedAt: '2026-10-08' })).toBe('보관됨')
})
