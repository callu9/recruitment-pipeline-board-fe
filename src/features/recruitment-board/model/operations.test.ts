import { expect, test } from 'vitest'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'
import {
  applyApplicantOperation,
  contactVersion,
  createApplication,
  getAssignmentStatus,
  withCurrentAssignmentChecks,
  getRequirements,
  getTransitionIssues,
  isValidEvaluation,
  parseIntakeList,
  requiredText,
  toIntakeList,
} from './operations'
import {
  applyStageTransition,
  getCurrentStageEvaluation,
  submitApplicantEvaluation,
} from './stages'
import {
  getCalendarEvents,
  getWorkDueDates,
  getMissingEvaluations,
  getTodayActionableApplicants,
} from './workspaceSelectors'
import type { Applicant, ApplicantStage } from './applicant.types'
import { getApplicantWork } from './applicantWork'

const source = () => createSeedApplicants(2, '2026-10-07')[1]!
test('saves schedule revisions and excludes cancelled work', () => {
  const first = applyApplicantOperation(
    source(),
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-30',
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'CONFIRMED',
        round: 1,
      },
    },
    '김하나',
    '2026-10-07',
  )
  const updated = applyApplicantOperation(
    first,
    { kind: 'schedule', schedule: { ...first.schedule!, status: 'CANCELLED' } },
    '이서준',
    '2026-10-08',
  )
  expect(updated.schedule?.history?.at(-1)?.status).toBe('CONFIRMED')
  expect(updated.schedule?.active).toBe(false)
  expect(updated.timeline?.at(-1)?.actor).toBe('이서준')
})
test('saves where an interview takes place, trimmed, and drops an empty one', () => {
  const save = (location?: unknown) =>
    applyApplicantOperation(
      source(),
      { kind: 'schedule', schedule: { ...source().schedule!, location: location as string } },
      '김하나',
      '2026-10-07',
    ).schedule
  expect(save(' https://example.com/meet/1 ')?.location).toBe('https://example.com/meet/1')
  expect(save('본사 3층 회의실 A')?.location).toBe('본사 3층 회의실 A')
  expect(save('  ')).not.toHaveProperty('location', expect.anything())
  expect(save()).not.toHaveProperty('location', expect.anything())
  // The place it had before stays in the history.
  expect(save('본사 5층 면접실')?.history?.at(-1)?.location).toBe(source().schedule!.location)
  expect(() => save(3)).toThrow('일정 형식·상태·회차가 올바르지 않습니다.')
})
test('rejects malformed dates and backwards time ranges', () => {
  expect(() =>
    applyApplicantOperation(
      source(),
      {
        kind: 'schedule',
        schedule: {
          date: '2026-02-30',
          startTime: '11:00',
          endTime: '10:00',
          format: 'VIDEO',
          interviewer: '김하나',
        },
      },
      '김하나',
      '2026-10-07',
    ),
  ).toThrow()
})
test('returns progress warnings consistently without blocking existing applicants in closed positions', () => {
  expect(
    getTransitionIssues({ ...source(), evaluations: [], schedule: null }, 'OFFER', SEED_POSITIONS)
      .warnings,
  ).toHaveLength(2)
  expect(
    getTransitionIssues({ ...source(), positionId: 'position-qa' }, 'OFFER', SEED_POSITIONS)
      .blockers,
  ).toEqual([])
})

test('saves validated profile and work details without losing schedule or evaluation history', () => {
  const updated = applyApplicantOperation(
    source(),
    {
      kind: 'profile',
      name: '새 이름',
      email: 'new@example.com',
      phone: '010',
      resumeUrl: 'https://example.com/resume',
      portfolioUrl: '',
      source: '추천',
    },
    '김하나',
    '2026-10-07',
  )
  expect(updated.name).toBe('새 이름')
  expect(updated.resumeUrl).toBe('https://example.com/resume')
  expect(updated.schedule).toEqual(source().schedule)
  expect(() =>
    applyApplicantOperation(
      source(),
      {
        kind: 'profile',
        name: '새 이름',
        email: 'bad',
        phone: '010',
        resumeUrl: 'javascript:alert(1)',
        portfolioUrl: '',
        source: '추천',
      },
      '김하나',
      '2026-10-07',
    ),
  ).toThrow()
})
test('profile edit saves the current company, desired salary and start date, clears an emptied one and keeps one left out', () => {
  const profile = {
    kind: 'profile' as const,
    name: '이하은',
    email: 'applicant2@example.com',
    phone: '010',
    resumeUrl: '',
    portfolioUrl: '',
    source: '직원 추천',
  }
  const edit = (values: object, from = source()) =>
    applyApplicantOperation(from, { ...profile, ...values }, '김하나', '2026-10-07')
  const saved = edit({
    currentCompany: ' 서버룸 ',
    desiredSalary: 6800,
    availableFrom: '2026-11-02',
  })
  expect(saved).toMatchObject({
    currentCompany: '서버룸',
    desiredSalary: 6800,
    availableFrom: '2026-11-02',
    source: '직원 추천',
  })
  expect(edit({}, saved)).toMatchObject({
    currentCompany: '서버룸',
    desiredSalary: 6800,
    availableFrom: '2026-11-02',
  })
  const cleared = edit({ currentCompany: ' ', desiredSalary: 0, availableFrom: '' }, saved)
  expect(cleared.currentCompany).toBeUndefined()
  expect(cleared.desiredSalary).toBeUndefined()
  expect(cleared.availableFrom).toBeUndefined()
  for (const invalid of [
    { desiredSalary: -1 },
    { desiredSalary: 6800.5 },
    { availableFrom: '2026-13-01' },
    { currentCompany: 3 },
  ])
    expect(() => edit(invalid)).toThrow('입력을 확인해 주세요.')
})
test('a memo saved alone adds the memo without logging an owner or work change', () => {
  const before = source()
  const work = {
    kind: 'work' as const,
    owner: before.owner!,
    dueDate: before.dueDate ?? '',
    nextAction: before.nextAction ?? '',
  }
  const memo = applyApplicantOperation(
    before,
    { ...work, note: ' 퇴사 가능일 1.15 ' },
    '박민지',
    '2026-10-07T03:00:00.000Z',
  )
  expect(memo.notes?.at(-1)).toEqual({
    id: `note-${before.id}-${before.notes!.length + 1}`,
    author: '박민지',
    createdAt: '2026-10-07T03:00:00.000Z',
    text: '퇴사 가능일 1.15',
  })
  expect(memo.timeline).toEqual(before.timeline)
  // A change of the work, with or without a memo, is logged as before.
  for (const note of ['', '함께 남긴 메모'])
    expect(
      applyApplicantOperation(
        before,
        { ...work, nextAction: '서류 보완', note },
        '박민지',
        '2026-10-07',
      ).timeline?.at(-1),
    ).toMatchObject({ label: '담당자·업무 변경', actor: '박민지' })
  expect(
    applyApplicantOperation(before, { ...work, note: '' }, '박민지', '2026-10-07').timeline?.at(-1),
  ).toMatchObject({ label: '담당자·업무 변경' })
})
test('retains assignment and appends authored notes', () => {
  const updated = applyApplicantOperation(
    source(),
    {
      kind: 'work',
      owner: '박민지',
      dueDate: '2026-10-20',
      nextAction: '면접 준비',
      note: '새 메모',
    },
    '이서준',
    '2026-10-07',
  )
  expect(updated.owner).toBe('박민지')
  expect(updated.notes?.at(-1)).toMatchObject({ author: '이서준', text: '새 메모' })
})

test('records contact completion and a dated follow-up', () => {
  const updated = applyApplicantOperation(
    source(),
    {
      kind: 'contact',
      channel: '이메일',
      content: '면접 안내',
      date: '2026-10-07',
      status: 'DONE',
      reply: '확인',
      followUpDate: '2026-10-10',
    },
    '김하나',
    '2026-10-07',
  )
  expect(updated.contacts?.at(-1)).toMatchObject({ status: 'DONE', reply: '확인' })
  expect(updated.followUps?.at(-1)?.dueDate).toBe('2026-10-10')
})
test('preserves earlier offer conditions and distinguishes acceptance from actual start', () => {
  const proposed = applyApplicantOperation(
    source(),
    {
      kind: 'offer',
      conditions: '연봉 5000',
      proposedAt: '2026-10-07',
      responseDueDate: '2026-10-15',
      status: 'SENT',
      reason: '',
    },
    '김하나',
    '2026-10-07',
  )
  const accepted = applyApplicantOperation(
    proposed,
    {
      kind: 'offer',
      conditions: '연봉 5500',
      proposedAt: '2026-10-08',
      responseDueDate: '2026-10-16',
      status: 'ACCEPTED',
      reason: '조건 변경',
    },
    '김하나',
    '2026-10-08',
  )
  expect(accepted.offer?.history?.[0].conditions).toBe('연봉 5000')
  expect(accepted.employment?.actualStartDate).toBeUndefined()
  expect(() =>
    applyApplicantOperation(
      accepted,
      { kind: 'employment', plannedStartDate: '', actualStartDate: '2026-10-10' },
      '김하나',
      '2026-10-10',
    ),
  ).toThrow()
})
test('retires planned start and leaves notification work when an offer is declined', () => {
  const updated = applyApplicantOperation(
    {
      ...source(),
      stage: 'HIRED',
      employment: { plannedStartDate: '2026-10-20', actualStartDate: '' },
      followUps: [{ id: 'handoff-old', label: '입사 인계', dueDate: '2026-10-20', done: false }],
    },
    {
      kind: 'offer',
      conditions: '연봉 5000',
      proposedAt: '2026-10-07',
      responseDueDate: '2026-10-15',
      status: 'DECLINED',
      reason: '다른 제안 선택',
    },
    '김하나',
    '2026-10-07',
  )
  expect(updated.employment).toMatchObject({ plannedStartDate: '2026-10-20', active: false })
  expect(updated.followUps?.find(({ id }) => id === 'handoff-old')?.active).toBe(false)
  expect(updated.followUps?.at(-1)).toMatchObject({ label: '종료 확인 통보', done: false })
})
test('blocks suspended and archived applicants, resumes without changing stage, and requires deletion confirmation', () => {
  const held = applyApplicantOperation(
    source(),
    { kind: 'lifecycle', status: 'ON_HOLD', reason: '일정 연기' },
    '김하나',
    '2026-10-07',
  )
  expect(getTransitionIssues(held, 'OFFER', SEED_POSITIONS).blockers).toHaveLength(1)
  const resumed = applyApplicantOperation(
    held,
    { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
    '김하나',
    '2026-10-08',
  )
  expect(resumed.stage).toBe(source().stage)
  expect(() =>
    applyApplicantOperation(
      resumed,
      { kind: 'delete', confirmation: 'bad', reason: '요청' },
      '김하나',
      '2026-10-08',
    ),
  ).toThrow()
})

test('schedules a fresh reevaluation while retaining submitted evidence', () => {
  const original = {
    ...source(),
    evaluations: [
      {
        id: 'old',
        type: 'INTERVIEW' as const,
        status: 'SUBMITTED' as const,
        reviewer: '김하나' as const,
        dueDate: '2026-10-07',
        judgements: [{ requirement: 'TypeScript', verdict: 'MET' as const, note: '기존 근거' }],
        result: 'PASS' as const,
      },
    ],
  }
  const updated = applyApplicantOperation(
    original,
    {
      kind: 'evaluation-plan',
      evaluationId: 'old',
      reviewer: '박민지',
      dueDate: '2026-10-20',
      reassess: true,
      reason: '추가 확인',
    },
    '이서준',
    '2026-10-07',
  )
  expect(updated.evaluations).toHaveLength(2)
  expect(updated.evaluations?.[0]).toEqual(original.evaluations[0])
  expect(updated.evaluations?.[1]).toMatchObject({
    status: 'PENDING',
    reviewer: '박민지',
    dueDate: '2026-10-20',
  })
})

const hired = (): Applicant => ({
  ...source(),
  stage: 'HIRED',
  dueDate: undefined,
  evaluations: [],
  offer: {
    conditions: '조건',
    proposedAt: '2026-10-01',
    responseDueDate: '2026-10-10',
    status: 'ACCEPTED',
    reason: '',
  },
  employment: { plannedStartDate: '2026-11-01', actualStartDate: '' },
  followUps: [{ id: 'handoff-old', label: '입사 인계', dueDate: '2026-10-10', done: false }],
})
const terminationPaths: Array<[string, (applicant: Applicant) => Applicant]> = [
  [
    'withdrawal',
    (applicant) =>
      applyApplicantOperation(
        applicant,
        { kind: 'lifecycle', status: 'WITHDRAWN', reason: '철회' },
        '김하나',
        '2026-10-08',
      ),
  ],
  [
    'lifecycle decline',
    (applicant) =>
      applyApplicantOperation(
        applicant,
        { kind: 'lifecycle', status: 'OFFER_DECLINED', reason: '거절' },
        '김하나',
        '2026-10-08',
      ),
  ],
  [
    'offer decline',
    (applicant) =>
      applyApplicantOperation(
        applicant,
        { kind: 'offer', ...applicant.offer!, status: 'DECLINED', reason: '거절' },
        '김하나',
        '2026-10-08',
      ),
  ],
  [
    'rejection correction',
    (applicant) =>
      applyStageTransition(applicant, 'REJECTED', '2026-10-08', {
        correction: true,
        rejectionReason: '정정',
      }),
  ],
]
test.each(terminationPaths)(
  'retires hiring work and retains evidence through %s',
  (_name, terminate) => {
    const ended = terminate(hired())
    expect(ended.employment).toMatchObject({ plannedStartDate: '2026-11-01', active: false })
    expect(ended.followUps?.find(({ id }) => id === 'handoff-old')?.active).toBe(false)
    expect(
      getCalendarEvents([ended]).some(({ type }) => type === 'START_DATE' || type === 'OFFER'),
    ).toBe(false)
    expect(getCalendarEvents([ended]).some(({ type }) => type === 'FOLLOW_UP')).toBe(true)
    expect(getWorkDueDates(ended)).toEqual(['2026-10-08'])
    expect(() =>
      applyApplicantOperation(
        ended,
        { kind: 'employment', plannedStartDate: '2026-10-08', actualStartDate: '2026-10-08' },
        '김하나',
        '2026-10-08',
      ),
    ).toThrow()
  },
)
test.each(terminationPaths)(
  'rejects %s after actual employment without losing the start record',
  (_name, terminate) => {
    const employed = {
      ...hired(),
      employment: { plannedStartDate: '2026-10-01', actualStartDate: '2026-10-01' },
    }
    expect(() => terminate(employed)).toThrow('실제 입사')
    expect(() =>
      applyStageTransition(employed, 'INTERVIEW', '2026-10-08', { correction: true }),
    ).toThrow('실제 입사')
    expect(getTransitionIssues(employed, 'INTERVIEW', SEED_POSITIONS).blockers).toContain(
      '실제 입사 후에는 전형 단계를 변경할 수 없습니다.',
    )
  },
)
test('retires an unanswered offer after rejection and requires new acceptance and plan after resumption', () => {
  const sent = {
    ...hired(),
    stage: 'OFFER' as const,
    offer: { ...hired().offer!, status: 'SENT' as const },
  }
  const rejected = applyStageTransition(sent, 'REJECTED', '2026-10-08', { rejectionReason: '종료' })
  expect(rejected.offer).toMatchObject({ status: 'SENT', active: false })
  expect(getCalendarEvents([rejected]).some(({ type }) => type === 'OFFER')).toBe(false)
  const declined = terminationPaths[1][1](hired())
  expect(declined.offer).toMatchObject({ status: 'DECLINED', active: false })
  expect(declined.offer?.history?.at(-1)).toMatchObject({ status: 'ACCEPTED' })
  const resumed = applyApplicantOperation(
    declined,
    { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
    '김하나',
    '2026-10-08',
  )
  expect(() =>
    applyApplicantOperation(
      resumed,
      { kind: 'employment', plannedStartDate: '2026-11-01', actualStartDate: '' },
      '김하나',
      '2026-10-08',
    ),
  ).toThrow()
  const accepted = applyApplicantOperation(
    resumed,
    {
      kind: 'offer',
      conditions: '새 조건',
      proposedAt: '2026-10-08',
      responseDueDate: '2026-10-15',
      status: 'ACCEPTED',
      reason: '재수락',
    },
    '김하나',
    '2026-10-08',
  )
  expect(getCalendarEvents([accepted]).some(({ type }) => type === 'START_DATE')).toBe(false)
  const planned = applyApplicantOperation(
    accepted,
    { kind: 'employment', plannedStartDate: '2026-11-02', actualStartDate: '' },
    '김하나',
    '2026-10-08',
  )
  expect(
    getCalendarEvents([planned]).some(
      ({ type, date }) => type === 'START_DATE' && date === '2026-11-02',
    ),
  ).toBe(true)
  expect(planned.employment?.history?.at(-1)).toMatchObject({
    plannedStartDate: '2026-11-01',
    active: false,
  })
  const completed = {
    ...planned,
    employment: { ...planned.employment!, actualStartDate: '2026-10-08' },
  }
  expect(() =>
    applyApplicantOperation(
      completed,
      { kind: 'employment', plannedStartDate: '2026-11-02', actualStartDate: '' },
      '김하나',
      '2026-10-08',
    ),
  ).toThrow('실제 입사')
})
test('tracks the first planned contact before follow-up and clears completed contact work', () => {
  const contact = {
    kind: 'contact' as const,
    channel: '전화',
    content: '확인',
    date: '2026-10-08',
    status: 'PLANNED' as const,
    reply: '',
    followUpDate: '2026-10-15',
  }
  const initial = applyApplicantOperation(
    { ...source(), stage: 'OFFER', dueDate: undefined, evaluations: [], schedule: null },
    contact,
    '김하나',
    '2026-10-08',
  )
  expect(getWorkDueDates(initial)).toEqual(['2026-10-08'])
  expect(getCalendarEvents([initial]).map(({ date }) => date)).toEqual(['2026-10-08'])
  const completedFromTask = applyApplicantOperation(
    initial,
    { kind: 'task', ...initial.followUps![0], done: true },
    '김하나',
    '2026-10-08',
  )
  expect(completedFromTask.contacts?.[0].status).toBe('DONE')
  expect(getWorkDueDates(completedFromTask)).toEqual(['2026-10-15'])
  const id = initial.contacts![0].id
  const done = applyApplicantOperation(
    initial,
    { ...contact, id, status: 'DONE', reply: '확인함' },
    '김하나',
    '2026-10-08',
  )
  expect(getWorkDueDates(done)).toEqual(['2026-10-15'])
  const followUpDone = applyApplicantOperation(
    done,
    { kind: 'task', ...done.followUps![0], done: true },
    '김하나',
    '2026-10-15',
  )
  expect(getWorkDueDates(followUpDone)).toEqual([])
  expect(getCalendarEvents([followUpDone])).toEqual([])
  expect(followUpDone.contacts?.[0].followUpDate).toBe('')
  const replied = applyApplicantOperation(
    done,
    { ...contact, id, status: 'DONE', reply: '재연락 불필요', followUpDate: '' },
    '김하나',
    '2026-10-09',
  )
  expect(getWorkDueDates(replied)).toEqual([])
})
test('does not revive legacy hiring work with missing active flags when resuming or correcting rejection', () => {
  const legacy = { ...hired(), lifecycle: 'OFFER_DECLINED' as const, lifecycleReason: '거절' }
  const resumed = applyApplicantOperation(
    legacy,
    { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
    '김하나',
    '2026-10-08',
  )
  expect(resumed.offer).toMatchObject({ status: 'DECLINED', active: false })
  expect(resumed.employment?.active).toBe(false)
  expect(getCalendarEvents([resumed])).toEqual([])
  expect(() =>
    applyApplicantOperation(
      resumed,
      { kind: 'employment', plannedStartDate: '2026-11-01', actualStartDate: '' },
      '김하나',
      '2026-10-08',
    ),
  ).toThrow()
  const corrected = applyStageTransition({ ...hired(), stage: 'REJECTED' }, 'OFFER', '2026-10-08', {
    correction: true,
  })
  expect(corrected.offer?.active).toBe(false)
  expect(corrected.employment?.active).toBe(false)
})

test.each([false, true])(
  'restores current evaluations on resumption through hold=%s without replacing evidence',
  (viaHold) => {
    const original: Applicant = {
      ...source(),
      schedule: { ...source().schedule!, status: 'COMPLETED' },
      evaluations: [
        {
          id: 'prior',
          type: 'SCREEN',
          status: 'SUBMITTED',
          reviewer: '김하나',
          dueDate: '2026-10-01',
          judgements: [],
          result: 'PASS',
          active: false,
        },
        {
          id: 'round-1',
          type: 'INTERVIEW',
          round: 1,
          status: 'SUBMITTED',
          reviewer: '김하나',
          dueDate: '2026-10-07',
          judgements: [],
          result: 'PASS',
          active: true,
        },
        {
          id: 'round-2',
          type: 'INTERVIEW',
          round: 2,
          status: 'PENDING',
          reviewer: '김하나',
          dueDate: '2026-10-08',
          active: true,
        },
      ],
    }
    const lifecycle = (applicant: Applicant, status: 'WITHDRAWN' | 'ON_HOLD' | 'ACTIVE') =>
      applyApplicantOperation(
        applicant,
        { kind: 'lifecycle', status, reason: '상태 확인' },
        '김하나',
        '2026-10-08',
      )
    const ended = lifecycle(original, 'WITHDRAWN')
    const resumed = lifecycle(viaHold ? lifecycle(ended, 'ON_HOLD') : ended, 'ACTIVE')
    expect(resumed.stage).toBe('INTERVIEW')
    expect(resumed.evaluations?.[0]).toEqual(original.evaluations![0])
    expect(resumed.evaluations?.[1]).toEqual(original.evaluations![1])
    expect(getCurrentStageEvaluation(resumed)).toMatchObject({
      id: 'round-2',
      status: 'PENDING',
      active: true,
    })
    expect(getMissingEvaluations([resumed])).toEqual([resumed])
    expect(getTodayActionableApplicants([resumed], '2026-10-08')).toEqual([resumed])
    const planned = applyApplicantOperation(
      resumed,
      {
        kind: 'evaluation-plan',
        evaluationId: 'round-2',
        reviewer: '박민지',
        dueDate: '2026-10-09',
        reassess: false,
        reason: '재배정',
      },
      '김하나',
      '2026-10-08',
    )
    expect(getCurrentStageEvaluation(planned)).toMatchObject({
      reviewer: '박민지',
      dueDate: '2026-10-09',
      active: true,
    })
    const submitted = submitApplicantEvaluation(
      planned,
      'round-2',
      { reviewer: '박민지', judgements: [], result: 'PASS' },
      '2026-10-09',
    )
    expect(getMissingEvaluations([submitted])).toEqual([])
    expect(getTransitionIssues(submitted, 'OFFER', SEED_POSITIONS).warnings).toEqual([])
    expect(submitted.evaluations?.slice(0, 2)).toEqual(original.evaluations?.slice(0, 2))
  },
)

test.each(['CANCELLED', 'POSTPONED', 'NO_SHOW'] as const)(
  'does not restore a %s interview evaluation when resuming',
  (status) => {
    const scheduled = applyApplicantOperation(
      source(),
      { kind: 'schedule', schedule: { ...source().schedule!, round: 1, status } },
      '김하나',
      '2026-10-08',
    )
    const ended = applyApplicantOperation(
      scheduled,
      { kind: 'lifecycle', status: 'WITHDRAWN', reason: '철회' },
      '김하나',
      '2026-10-08',
    )
    const resumed = applyApplicantOperation(
      ended,
      { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
      '김하나',
      '2026-10-08',
    )
    expect(getMissingEvaluations([resumed])).toEqual([])
    expect(resumed.schedule).toMatchObject({ status, active: false })
  },
)

const resumePaths = [
  ['hold', ['ON_HOLD']],
  ['withdrawal', ['WITHDRAWN']],
  ['withdrawal then hold', ['WITHDRAWN', 'ON_HOLD']],
] as const
const retiredRounds = (['CANCELLED', 'POSTPONED', 'NO_SHOW'] as const).flatMap((status) =>
  resumePaths.map(([path, stops]) => ({ status, path, stops })),
)
test.each(retiredRounds)(
  'preserves $status round history after a later round is submitted and resumed via $path',
  ({ status, stops }) => {
    const schedule = { ...source().schedule!, date: '2026-10-08', round: 1, status }
    const retired = applyApplicantOperation(
      { ...source(), evaluations: [] },
      { kind: 'schedule', schedule },
      '김하나',
      '2026-10-08',
    )
    const later = applyApplicantOperation(
      retired,
      { kind: 'schedule', schedule: { ...schedule, round: 2, status: 'COMPLETED' } },
      '김하나',
      '2026-10-08',
    )
    const evaluation = later.evaluations!.find(({ round }) => round === 2)!
    const completed = submitApplicantEvaluation(
      later,
      evaluation.id,
      { reviewer: '김하나', judgements: [], result: 'PASS' },
      '2026-10-08',
    )
    expect(getMissingEvaluations([completed])).toEqual([])
    expect(getTransitionIssues(completed, 'OFFER', SEED_POSITIONS).warnings).toEqual([])
    let stopped = completed
    for (const state of stops)
      stopped = applyApplicantOperation(
        stopped,
        { kind: 'lifecycle', status: state, reason: '중단' },
        '김하나',
        '2026-10-08',
      )
    const resumed = applyApplicantOperation(
      stopped,
      { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
      '김하나',
      '2026-10-08',
    )
    expect(resumed.evaluations).toEqual(completed.evaluations)
    expect(resumed.schedule).toMatchObject({
      status: 'COMPLETED',
      history: expect.arrayContaining([expect.objectContaining({ round: 1, status })]),
    })
    expect(getMissingEvaluations([resumed])).toEqual([])
    expect(getTransitionIssues(resumed, 'OFFER', SEED_POSITIONS).warnings).toEqual([])
  },
)
test('restores all suspended pending rounds and reassessments while leaving separately retired work inactive', () => {
  const original: Applicant = {
    ...source(),
    schedule: null,
    evaluations: [
      {
        id: 'retired',
        type: 'INTERVIEW',
        round: 1,
        status: 'PENDING',
        reviewer: '김하나',
        dueDate: '2026-10-08',
        active: false,
      },
      {
        id: 'pending-2',
        type: 'INTERVIEW',
        round: 2,
        status: 'PENDING',
        reviewer: '김하나',
        dueDate: '2026-10-08',
        active: true,
      },
      {
        id: 'pending-3',
        type: 'INTERVIEW',
        round: 3,
        status: 'PENDING',
        reviewer: '김하나',
        dueDate: '2026-10-08',
        active: true,
      },
      {
        id: 'submitted',
        type: 'INTERVIEW',
        round: 4,
        status: 'SUBMITTED',
        reviewer: '김하나',
        dueDate: '2026-10-08',
        active: true,
        judgements: [],
        result: 'PASS',
      },
    ],
  }
  const reassessed = applyApplicantOperation(
    original,
    {
      kind: 'evaluation-plan',
      evaluationId: 'submitted',
      reviewer: '박민지',
      dueDate: '2026-10-09',
      reassess: true,
      reason: '추가 확인',
    },
    '김하나',
    '2026-10-08',
  )
  const ended = applyApplicantOperation(
    reassessed,
    { kind: 'lifecycle', status: 'WITHDRAWN', reason: '중단' },
    '김하나',
    '2026-10-08',
  )
  const repeated = applyApplicantOperation(
    ended,
    { kind: 'lifecycle', status: 'WITHDRAWN', reason: '중단 확인' },
    '김하나',
    '2026-10-08',
  )
  const resumed = applyApplicantOperation(
    repeated,
    { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
    '김하나',
    '2026-10-08',
  )
  expect(resumed.evaluations).toEqual(reassessed.evaluations)
  expect(
    resumed.evaluations
      ?.filter((item) => item.active && item.status === 'PENDING')
      .map(({ id }) => id),
  ).toEqual(['pending-2', 'pending-3', reassessed.evaluations!.at(-1)!.id])
})
test('discards restoration eligibility if a suspended round is explicitly cancelled', () => {
  const ended = applyApplicantOperation(
    source(),
    { kind: 'lifecycle', status: 'WITHDRAWN', reason: '중단' },
    '김하나',
    '2026-10-08',
  )
  const cancelled = applyApplicantOperation(
    ended,
    { kind: 'schedule', schedule: { ...ended.schedule!, status: 'CANCELLED' } },
    '김하나',
    '2026-10-08',
  )
  const resumed = applyApplicantOperation(
    cancelled,
    { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
    '김하나',
    '2026-10-08',
  )
  expect(getMissingEvaluations([resumed])).toEqual([])
})
test('allows explicit reallocation of legacy inactive current evaluation without reviving unrelated evidence', () => {
  const legacy = { ...createSeedApplicants(1, '2026-10-07')[0], lifecycle: 'ACTIVE' as const }
  legacy.evaluations = legacy.evaluations?.map((item) => ({ ...item, active: false }))
  const updated = applyApplicantOperation(
    legacy,
    {
      kind: 'evaluation-plan',
      evaluationId: legacy.evaluations![0].id,
      reviewer: '박민지',
      dueDate: '2026-10-09',
      reassess: false,
      reason: '기존 종료 기록 재배정',
    },
    '김하나',
    '2026-10-08',
  )
  expect(getCurrentStageEvaluation(updated)).toMatchObject({ active: true, reviewer: '박민지' })
  expect(getMissingEvaluations([updated])).toEqual([updated])
})

test('G17: tracks assignment submission and warns before interview until it is confirmed', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId
      ? { ...position, assignment: '로그인 화면 구현' }
      : position,
  )
  const applicant = { ...source(), stage: 'DOCUMENT_REVIEW' as const }
  expect(getTransitionIssues(applicant, 'INTERVIEW', positions).warnings).toContain(
    '과제 제출 확인이 완료되지 않았습니다.',
  )
  const sent = applyApplicantOperation(
    applicant,
    { kind: 'assignment', assignment: '로그인 화면 구현', dueDate: '2026-10-12', submitted: false },
    '김하나',
    '2026-10-07',
    positions,
  )
  expect(
    sent.followUps?.find(({ id }) => id === `assignment-${applicant.id}-${applicant.positionId}`),
  ).toMatchObject({
    dueDate: '2026-10-12',
    done: false,
    label: '과제 제출 확인 · 로그인 화면 구현',
  })
  const submitted = applyApplicantOperation(
    sent,
    { kind: 'assignment', assignment: '로그인 화면 구현', dueDate: '2026-10-12', submitted: true },
    '김하나',
    '2026-10-11',
    positions,
  )
  expect(submitted.followUps?.filter(({ id }) => id.startsWith('assignment-'))).toHaveLength(1)
  expect(getTransitionIssues(submitted, 'INTERVIEW', positions).warnings).not.toContain(
    '과제 제출 확인이 완료되지 않았습니다.',
  )
  expect(() =>
    applyApplicantOperation(
      applicant,
      {
        kind: 'assignment',
        assignment: '로그인 화면 구현',
        dueDate: '2026-10-12',
        submitted: false,
      },
      '김하나',
      '2026-10-07',
      SEED_POSITIONS,
    ),
  ).toThrow('과제가 없는 포지션입니다.')
})
test('reads position requirements without blanks or repeats, a must winning over a nice', () => {
  expect(getRequirements()).toEqual({ must: [], nice: [] })
  expect(
    getRequirements({ requirements: { must: [' React ', '', 'React', 'SQL'], nice: ['SQL', ' Go'] } }),
  ).toEqual({ must: ['React', 'SQL'], nice: ['Go'] })
})
test('accepts an evaluation only with a result and one verdict per requirement', () => {
  const judgements = [
    { requirement: 'React', verdict: 'MET', note: '이력서 · React' },
    { requirement: 'SQL', verdict: 'UNKNOWN' },
  ]
  const valid = (value: object, requirements = ['React', 'SQL']) =>
    isValidEvaluation(requirements, value)
  expect(valid({ judgements, result: 'PASS' })).toBe(true)
  expect(valid({ judgements: [], result: 'FAIL' }, [])).toBe(true)
  expect(valid({ judgements, result: 'HOLD', nextCheck: '과제 결과 확인' })).toBe(true)
  expect(valid({ judgements })).toBe(false)
  expect(valid({ judgements, result: 'MAYBE' })).toBe(false)
  expect(valid({ judgements, result: 'HOLD' })).toBe(false)
  expect(valid({ judgements, result: 'HOLD', nextCheck: '  ' })).toBe(false)
  expect(valid({ result: 'PASS' })).toBe(false)
  expect(valid({ judgements: judgements.slice(0, 1), result: 'PASS' })).toBe(false)
  expect(valid({ judgements: [judgements[0], judgements[0]], result: 'PASS' })).toBe(false)
  expect(valid({ judgements, result: 'PASS' }, ['React'])).toBe(false)
  expect(
    valid({ judgements: [judgements[0], { requirement: 'SQL', verdict: 'GOOD' }], result: 'PASS' }),
  ).toBe(false)
  expect(
    valid({ judgements: [judgements[0], { requirement: 'SQL', verdict: 'MET', note: 3 }], result: 'PASS' }),
  ).toBe(false)
})
test('asks for no evaluation when an offer applicant is hired', () => {
  const offer = applyStageTransition(
    { ...source(), stage: 'INTERVIEW', evaluations: [] },
    'OFFER',
    '2026-10-08',
  )
  expect(offer.evaluations).toEqual([])
  expect(getTransitionIssues(offer, 'HIRED', SEED_POSITIONS).warnings).not.toContain(
    '현재 전형 평가가 완료되지 않았습니다.',
  )
  expect(
    getTransitionIssues({ ...source(), stage: 'INTERVIEW', evaluations: [] }, 'OFFER', SEED_POSITIONS)
      .warnings,
  ).toContain('현재 전형 평가가 완료되지 않았습니다.')
})
test('G17: retires a pending assignment check when the application ends', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId
      ? { ...position, assignment: '로그인 화면 구현' }
      : position,
  )
  const sent = applyApplicantOperation(
    { ...source(), stage: 'DOCUMENT_REVIEW' as const },
    { kind: 'assignment', assignment: '로그인 화면 구현', dueDate: '2026-10-12', submitted: false },
    '김하나',
    '2026-10-07',
    positions,
  )
  const withdrawn = applyApplicantOperation(
    sent,
    { kind: 'lifecycle', status: 'WITHDRAWN', reason: '지원 철회' },
    '김하나',
    '2026-10-08',
    positions,
  )
  expect(withdrawn.followUps?.find(({ id }) => id.startsWith('assignment-'))?.active).toBe(false)
})
test('G17 R1: an assignment completed for another position or assignment text does not count', () => {
  const withAssignment = (id: string, assignment: string) =>
    SEED_POSITIONS.map((position) =>
      position.id === id ? { ...position, assignment, status: 'OPEN' as const } : position,
    )
  const other = SEED_POSITIONS.find(({ id }) => id !== source().positionId)!
  const positions = withAssignment(source().positionId!, '로그인 화면 구현').map((position) =>
    position.id === other.id
      ? { ...position, assignment: '데이터 분석 과제', status: 'OPEN' as const }
      : position,
  )
  const applicant = { ...source(), stage: 'DOCUMENT_REVIEW' as const }
  const done = applyApplicantOperation(
    applicant,
    { kind: 'assignment', assignment: '로그인 화면 구현', dueDate: '2026-10-12', submitted: true },
    '김하나',
    '2026-10-07',
    positions,
  )
  const moved = applyApplicantOperation(
    done,
    { kind: 'transfer', positionId: other.id, reason: '직무 변경' },
    '김하나',
    '2026-10-08',
    positions,
  )
  expect(getTransitionIssues(moved, 'INTERVIEW', positions).warnings).toContain(
    '과제 제출 확인이 완료되지 않았습니다.',
  )
  const changedText = positions.map((position) =>
    position.id === source().positionId ? { ...position, assignment: '새 과제' } : position,
  )
  expect(getTransitionIssues(done, 'INTERVIEW', changedText).warnings).toContain(
    '과제 제출 확인이 완료되지 않았습니다.',
  )
})
test('G17 R1: rejects assignment updates for ended applications', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId
      ? { ...position, assignment: '로그인 화면 구현' }
      : position,
  )
  const withdrawn = applyApplicantOperation(
    { ...source(), stage: 'DOCUMENT_REVIEW' as const },
    { kind: 'lifecycle', status: 'WITHDRAWN', reason: '지원 철회' },
    '김하나',
    '2026-10-08',
    positions,
  )
  expect(() =>
    applyApplicantOperation(
      withdrawn,
      {
        kind: 'assignment',
        assignment: '로그인 화면 구현',
        dueDate: '2026-10-12',
        submitted: false,
      },
      '김하나',
      '2026-10-09',
      positions,
    ),
  ).toThrow('전형을 복원·재개한 후 과제를 기록해 주세요.')
})
test('G17 R2: ordinary stage moves keep assignment work and ending keeps a completed confirmation', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId
      ? { ...position, assignment: '로그인 화면 구현' }
      : position,
  )
  const sent = applyApplicantOperation(
    { ...source(), stage: 'DOCUMENT_REVIEW' as const },
    { kind: 'assignment', assignment: '로그인 화면 구현', dueDate: '2026-10-12', submitted: false },
    '김하나',
    '2026-10-07',
    positions,
  )
  expect(
    applyStageTransition(sent, 'INTERVIEW', '2026-10-08').followUps?.find(({ id }) =>
      id.startsWith('assignment-'),
    )?.active,
  ).not.toBe(false)
  const done = applyApplicantOperation(
    sent,
    { kind: 'assignment', assignment: '로그인 화면 구현', dueDate: '2026-10-12', submitted: true },
    '김하나',
    '2026-10-08',
    positions,
  )
  const resumed = applyApplicantOperation(
    applyApplicantOperation(
      done,
      { kind: 'lifecycle', status: 'WITHDRAWN', reason: '철회' },
      '김하나',
      '2026-10-09',
      positions,
    ),
    { kind: 'lifecycle', status: 'ACTIVE', reason: '재개' },
    '김하나',
    '2026-10-10',
    positions,
  )
  expect(getAssignmentStatus(resumed, positions)?.task?.done).toBe(true)
})
test('G17 R3: keeps assignment work when the transfer form saves the same position', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId
      ? { ...position, assignment: '과제 A', status: 'OPEN' as const }
      : position,
  )
  const sent = applyApplicantOperation(
    { ...source(), stage: 'DOCUMENT_REVIEW' as const },
    { kind: 'assignment', assignment: '과제 A', dueDate: '2026-10-12', submitted: false },
    '김하나',
    '2026-10-07',
    positions,
  )
  const same = applyApplicantOperation(
    sent,
    { kind: 'transfer', positionId: sent.positionId!, reason: '사유만 기록' },
    '김하나',
    '2026-10-08',
    positions,
  )
  expect(getAssignmentStatus(same, positions)?.task).toMatchObject({ done: false })
})
test('G17 R3: keeps the earlier assignment record when the assignment text changes', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId ? { ...position, assignment: '과제 A' } : position,
  )
  const done = applyApplicantOperation(
    { ...source(), stage: 'DOCUMENT_REVIEW' as const },
    { kind: 'assignment', assignment: '과제 A', dueDate: '2026-10-12', submitted: true },
    '김하나',
    '2026-10-07',
    positions,
  )
  const changed = positions.map((position) =>
    position.id === source().positionId ? { ...position, assignment: '과제 B' } : position,
  )
  const next = applyApplicantOperation(
    done,
    { kind: 'assignment', assignment: '과제 B', dueDate: '2026-10-20', submitted: false },
    '김하나',
    '2026-10-08',
    changed,
  )
  expect(next.followUps?.find(({ label }) => label === '과제 제출 확인 · 과제 A')).toMatchObject({
    done: true,
    active: false,
  })
  expect(getAssignmentStatus(next, changed)?.task).toMatchObject({
    label: '과제 제출 확인 · 과제 B',
    done: false,
  })
  expect(next.timeline?.at(-1)?.label).toContain('과제 B')
})
test('G17 R4: assignment checks are edited only through the assignment form', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId ? { ...position, assignment: '과제 A' } : position,
  )
  const sent = applyApplicantOperation(
    { ...source(), stage: 'DOCUMENT_REVIEW' as const },
    { kind: 'assignment', assignment: '과제 A', dueDate: '2026-10-12', submitted: true },
    '김하나',
    '2026-10-07',
    positions,
  )
  expect(() =>
    applyApplicantOperation(
      sent,
      {
        kind: 'task',
        id: getAssignmentStatus(sent, positions)!.id,
        label: '과제 제출 확인 · 과제 A',
        dueDate: '2026-10-13',
        done: false,
      },
      '김하나',
      '2026-10-08',
      positions,
    ),
  ).toThrow('과제는 과제 관리에서 기록해 주세요.')
})
test('G17 R5: a cleared or changed assignment hides only its pending check at read time and does not block archive', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId ? { ...position, assignment: '과제 A' } : position,
  )
  const pending = {
    id: `assignment-${source().id}-${source().positionId}`,
    label: '과제 제출 확인 · 과제 A',
    dueDate: '2026-10-12',
    done: false,
  }
  const applicant = { ...source(), followUps: [pending, { ...pending, id: 'other-task' }] }
  expect(withCurrentAssignmentChecks(applicant, positions)).toBe(applicant)
  expect(withCurrentAssignmentChecks(applicant, [])).toBe(applicant)
  const cleared = positions.map((position) =>
    position.id === source().positionId ? { ...position, assignment: '' } : position,
  )
  expect(withCurrentAssignmentChecks(applicant, cleared).followUps).toEqual([
    { ...pending, active: false },
    { ...pending, id: 'other-task' },
  ])
  const rejected = applyStageTransition(
    { ...applicant, followUps: [pending] },
    'REJECTED',
    '2026-10-08',
    { rejectionReason: '역량 미달' },
  )
  const notified = {
    ...rejected,
    followUps: rejected.followUps!.map((task) =>
      task.id === pending.id ? { ...task, active: undefined } : { ...task, done: true },
    ),
  }
  expect(() =>
    applyApplicantOperation(
      notified,
      { kind: 'archive', archived: true, talentPool: false, reconnectDate: '', reason: '종료' },
      '김하나',
      '2026-10-09',
      cleared,
    ),
  ).not.toThrow()
})
test('G17 R5: final pass retires a pending assignment check and keeps a completed one', () => {
  const pending = {
    id: `assignment-${source().id}-${source().positionId}`,
    label: '과제 제출 확인 · 과제 A',
    dueDate: '2026-10-12',
    done: false,
  }
  const hired = applyStageTransition(
    {
      ...source(),
      stage: 'OFFER' as const,
      followUps: [pending, { ...pending, id: `${pending.id}-history-1`, done: true }],
    },
    'HIRED',
    '2026-10-09',
  )
  expect(hired.followUps?.slice(0, 2).map(({ active }) => active)).toEqual([false, undefined])
})
test('G17 R6: rejects an assignment confirmation made against different assignment text', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId ? { ...position, assignment: '과제 B' } : position,
  )
  expect(() =>
    applyApplicantOperation(
      { ...source(), stage: 'DOCUMENT_REVIEW' as const },
      { kind: 'assignment', assignment: '과제 A', dueDate: '2026-10-12', submitted: true },
      '김하나',
      '2026-10-07',
      positions,
    ),
  ).toThrow('포지션 과제가 변경되었습니다.')
})
test('G18 R7: blocks moving an application with an actual start to another position', () => {
  const other = SEED_POSITIONS.find(({ id }) => id !== source().positionId)!
  const positions = SEED_POSITIONS.map((position) =>
    position.id === other.id ? { ...position, status: 'OPEN' as const } : position,
  )
  const started = {
    ...source(),
    stage: 'HIRED' as const,
    employment: { plannedStartDate: '2026-10-01', actualStartDate: '2026-10-01', active: true },
  }
  expect(() =>
    applyApplicantOperation(
      started,
      { kind: 'transfer', positionId: other.id, reason: '재배정' },
      '김하나',
      '2026-10-08',
      positions,
    ),
  ).toThrow('실제 입사 후에는 포지션 배정을 변경할 수 없습니다.')
})
test('G18 R8: rejects an actual start date before the application date', () => {
  const hired = {
    ...source(),
    appliedAt: '2026-10-10T09:00:00.000Z',
    stage: 'HIRED' as const,
    offer: {
      conditions: '연봉',
      proposedAt: '2026-10-10',
      responseDueDate: '2026-10-12',
      status: 'ACCEPTED' as const,
      reason: '',
      active: true,
    },
  }
  expect(() =>
    applyApplicantOperation(
      hired,
      { kind: 'employment', plannedStartDate: '2026-10-09', actualStartDate: '2026-10-09' },
      '김하나',
      '2026-10-13',
      SEED_POSITIONS,
    ),
  ).toThrow('입사일은 접수일 이후여야 합니다.')
})
test('PR review P1: follow-up IDs stay unique after a completed contact removes its task', () => {
  let applicant: Applicant = { ...source(), followUps: [] }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      channel: '전화',
      content: '안내',
      date: '2026-10-08',
      status: 'PLANNED',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-07',
  )
  applicant = applyApplicantOperation(
    applicant,
    { kind: 'task', label: '업무 A', dueDate: '2026-10-09', done: false },
    '김하나',
    '2026-10-07',
  )
  const contactId = applicant.contacts!.at(-1)!.id
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      id: contactId,
      channel: '전화',
      content: '안내',
      date: '2026-10-08',
      status: 'DONE',
      reply: '확인',
      followUpDate: '',
    },
    '김하나',
    '2026-10-08',
  )
  applicant = applyApplicantOperation(
    applicant,
    { kind: 'task', label: '업무 B', dueDate: '2026-10-10', done: false },
    '김하나',
    '2026-10-08',
  )
  const ids = applicant.followUps!.map(({ id }) => id)
  expect(new Set(ids).size).toBe(ids.length)
  const a = applicant.followUps!.find(({ label }) => label === '업무 A')!
  applicant = applyApplicantOperation(
    applicant,
    { kind: 'task', id: a.id, label: '업무 A', dueDate: '2026-10-09', done: true },
    '김하나',
    '2026-10-09',
  )
  expect(applicant.followUps!.find(({ label }) => label === '업무 B')).toMatchObject({
    dueDate: '2026-10-10',
    done: false,
  })
})
test('PR review P2: stage correction keeps a cancelled interview round inactive', () => {
  let applicant: Applicant = { ...source(), stage: 'INTERVIEW', evaluations: [], schedule: null }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-10',
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'CANCELLED',
        round: 1,
      },
    },
    '김하나',
    '2026-10-07',
  )
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-11',
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'COMPLETED',
        round: 2,
      },
    },
    '김하나',
    '2026-10-08',
  )
  const round2 = applicant.evaluations!.find(({ round }) => round === 2)!
  applicant = submitApplicantEvaluation(
    applicant,
    round2.id,
    { reviewer: '김하나', judgements: [], result: 'PASS' },
    '2026-10-11',
  )
  const offer = applyStageTransition(applicant, 'OFFER', '2026-10-12')
  const corrected = applyStageTransition(offer, 'INTERVIEW', '2026-10-13', { correction: true })
  expect(
    corrected.evaluations!.find(({ round, type }) => type === 'INTERVIEW' && round === 1)?.active,
  ).toBe(false)
})
test('PR review R4: cancelling a round retires every evaluation of that round', () => {
  let applicant: Applicant = { ...source(), stage: 'INTERVIEW', evaluations: [], schedule: null }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-10',
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'COMPLETED',
        round: 1,
      },
    },
    '김하나',
    '2026-10-07',
  )
  const first = applicant.evaluations!.find(({ round }) => round === 1)!
  applicant = submitApplicantEvaluation(
    applicant,
    first.id,
    { reviewer: '김하나', judgements: [], result: 'PASS' },
    '2026-10-10',
  )
  for (const day of ['2026-10-11', '2026-10-12'])
    applicant = applyApplicantOperation(
      applicant,
      {
        kind: 'evaluation-plan',
        evaluationId: first.id,
        reviewer: '박민지',
        dueDate: '2026-10-20',
        reassess: true,
        reason: '재평가',
      },
      '김하나',
      day,
    )
  applicant = applyApplicantOperation(
    applicant,
    { kind: 'schedule', schedule: { ...applicant.schedule!, status: 'CANCELLED' } },
    '김하나',
    '2026-10-13',
  )
  expect(
    applicant
      .evaluations!.filter(({ round, type }) => type === 'INTERVIEW' && round === 1)
      .map(({ active }) => active),
  ).toEqual([false, false, false])
})
test('PR review R4: cancelled rounds do not count as completed interview rounds', () => {
  const positions = SEED_POSITIONS.map((position) =>
    position.id === source().positionId ? { ...position, requiredInterviewRounds: 2 } : position,
  )
  let applicant: Applicant = { ...source(), stage: 'INTERVIEW', evaluations: [], schedule: null }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-10',
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'COMPLETED',
        round: 1,
      },
    },
    '김하나',
    '2026-10-07',
  )
  applicant = submitApplicantEvaluation(
    applicant,
    applicant.evaluations!.find(({ round }) => round === 1)!.id,
    { reviewer: '김하나', judgements: [], result: 'PASS' },
    '2026-10-10',
  )
  applicant = applyApplicantOperation(
    applicant,
    { kind: 'schedule', schedule: { ...applicant.schedule!, status: 'CANCELLED' } },
    '김하나',
    '2026-10-11',
  )
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-12',
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'COMPLETED',
        round: 2,
      },
    },
    '김하나',
    '2026-10-11',
  )
  applicant = submitApplicantEvaluation(
    applicant,
    applicant.evaluations!.find(({ round }) => round === 2)!.id,
    { reviewer: '김하나', judgements: [], result: 'PASS' },
    '2026-10-12',
  )
  expect(getTransitionIssues(applicant, 'OFFER', positions).warnings).toContain(
    '필요한 면접 회차의 평가가 완료되지 않았습니다.',
  )
})
test('PR review R5/R6: dates of contact-linked tasks are edited only in the contact form', () => {
  let applicant: Applicant = { ...source(), followUps: [] }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      channel: '전화',
      content: '안내',
      date: '2026-10-10',
      status: 'PLANNED',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-07',
  )
  const contact = applicant.contacts!.at(-1)!
  const task = applicant.followUps!.find(({ id }) => id === contact.id)!
  expect(() =>
    applyApplicantOperation(
      applicant,
      { kind: 'task', id: task.id, label: task.label, dueDate: '2026-10-12', done: false },
      '김하나',
      '2026-10-08',
    ),
  ).toThrow('연락에서 만든 업무의 날짜는 연락 기록에서 바꿔 주세요.')
  expect(() =>
    applyApplicantOperation(
      applicant,
      { kind: 'task', id: task.id, label: task.label, dueDate: '2026-10-09', done: true },
      '김하나',
      '2026-10-08',
    ),
  ).toThrow('연락에서 만든 업무의 날짜는 연락 기록에서 바꿔 주세요.')
  const done = applyApplicantOperation(
    applicant,
    { kind: 'task', id: task.id, label: task.label, dueDate: task.dueDate, done: true },
    '김하나',
    '2026-10-10',
  )
  expect(done.contacts!.at(-1)).toMatchObject({ status: 'DONE', date: '2026-10-10' })
})
test('PR review final: an evaluation plan change does not reopen a cancelled interview round', () => {
  let applicant: Applicant = { ...source(), stage: 'INTERVIEW', evaluations: [], schedule: null }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-10',
        startTime: '10:00',
        endTime: '11:00',
        format: 'VIDEO',
        interviewer: '김하나',
        status: 'CANCELLED',
        round: 1,
      },
    },
    '김하나',
    '2026-10-07',
  )
  const round1 = applicant.evaluations!.find(({ round }) => round === 1)!
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'evaluation-plan',
      evaluationId: round1.id,
      reviewer: '박민지',
      dueDate: '2026-10-20',
      reassess: false,
      reason: '담당 변경',
    },
    '김하나',
    '2026-10-08',
  )
  expect(applicant.evaluations!.find(({ id }) => id === round1.id)?.active).toBe(false)
})
test('PR review R7: a contact form opened before another form completed the contact cannot overwrite it', () => {
  let applicant: Applicant = { ...source(), followUps: [] }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      channel: '전화',
      content: '안내',
      date: '2026-10-10',
      status: 'PLANNED',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-07',
  )
  const contact = applicant.contacts!.at(-1)!
  const base = contactVersion(contact)
  const task = applicant.followUps!.find(({ id }) => id === contact.id)!
  applicant = applyApplicantOperation(
    applicant,
    { kind: 'task', id: task.id, label: task.label, dueDate: task.dueDate, done: true },
    '김하나',
    '2026-10-10',
  )
  expect(() =>
    applyApplicantOperation(
      applicant,
      {
        kind: 'contact',
        id: contact.id,
        base,
        channel: '전화',
        content: '안내',
        date: '2026-10-10',
        status: 'PLANNED',
        reply: '회신',
        followUpDate: '',
      },
      '김하나',
      '2026-10-11',
    ),
  ).toThrow('다른 화면에서 이 연락이 바뀌었습니다.')
  const current = applicant.contacts!.at(-1)!
  expect(
    applyApplicantOperation(
      applicant,
      {
        kind: 'contact',
        id: contact.id,
        base: contactVersion(current),
        channel: '전화',
        content: '안내',
        date: '2026-10-10',
        status: 'DONE',
        reply: '회신',
        followUpDate: '',
      },
      '김하나',
      '2026-10-11',
    ).contacts!.at(-1),
  ).toMatchObject({ status: 'DONE', reply: '회신' })
})
test('PR review R8: the request baseline is not stored on the contact and a later task completion works', () => {
  let applicant: Applicant = { ...source(), followUps: [] }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      channel: '전화',
      content: '안내',
      date: '2026-10-10',
      status: 'PLANNED',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-07',
  )
  const contact = applicant.contacts!.at(-1)!
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      id: contact.id,
      base: contactVersion(contact),
      channel: '전화',
      content: '안내',
      date: '2026-10-12',
      status: 'PLANNED',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-08',
  )
  expect(applicant.contacts!.at(-1)).not.toHaveProperty('base')
  const task = applicant.followUps!.find(({ id }) => id === contact.id)!
  expect(
    applyApplicantOperation(
      applicant,
      { kind: 'task', id: task.id, label: task.label, dueDate: task.dueDate, done: true },
      '김하나',
      '2026-10-12',
    ).contacts!.at(-1),
  ).toMatchObject({ status: 'DONE' })
})
test('Form sync R3: a completed contact-linked task is reopened only from the contact form', () => {
  let applicant: Applicant = { ...source(), followUps: [] }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      channel: '전화',
      content: '안내',
      date: '2026-10-10',
      status: 'DONE',
      reply: '확인',
      followUpDate: '2026-10-15',
    },
    '김하나',
    '2026-10-10',
  )
  const contact = applicant.contacts!.at(-1)!
  const task = applicant.followUps!.find(({ id }) => id === contact.id)!
  applicant = applyApplicantOperation(
    applicant,
    { kind: 'task', id: task.id, label: task.label, dueDate: task.dueDate, done: true },
    '김하나',
    '2026-10-15',
  )
  expect(() =>
    applyApplicantOperation(
      applicant,
      { kind: 'task', id: task.id, label: task.label, dueDate: task.dueDate, done: false },
      '김하나',
      '2026-10-16',
    ),
  ).toThrow('연락에서 만든 업무의 재개는 연락 기록에서 해 주세요.')
})
test('Form sync R7: contact history uses business wording instead of status codes', () => {
  const applicant = applyApplicantOperation(
    { ...source(), followUps: [] },
    {
      kind: 'contact',
      channel: '전화',
      content: '안내',
      date: '2026-10-10',
      status: 'PLANNED',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-07',
  )
  expect(applicant.timeline?.at(-1)?.label).toBe('수동 연락 예정 · 전화 · 안내 · 응답: ')
})
test('Form sync R9: completing a contact-linked task is checked against the contact it was selected with', () => {
  let applicant: Applicant = { ...source(), followUps: [] }
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      channel: '전화',
      content: '안내',
      date: '2026-10-10',
      status: 'PLANNED',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-07',
  )
  const contact = applicant.contacts!.at(-1)!
  const base = contactVersion(contact)
  applicant = applyApplicantOperation(
    applicant,
    {
      kind: 'contact',
      id: contact.id,
      base,
      channel: '전화',
      content: '안내',
      date: '2026-10-10',
      status: 'DONE',
      reply: '확인',
      followUpDate: '2026-10-22',
    },
    '김하나',
    '2026-10-10',
  )
  const task = applicant.followUps!.find(({ id }) => id === contact.id)!
  expect(() =>
    applyApplicantOperation(
      applicant,
      { kind: 'task', id: task.id, base, label: task.label, dueDate: task.dueDate, done: true },
      '김하나',
      '2026-10-11',
    ),
  ).toThrow('다른 화면에서 이 연락이 바뀌었습니다.')
  expect(
    applyApplicantOperation(
      applicant,
      {
        kind: 'task',
        id: task.id,
        base: contactVersion(applicant.contacts!.at(-1)!),
        label: task.label,
        dueDate: task.dueDate,
        done: true,
      },
      '김하나',
      '2026-10-22',
    ).followUps!.find(({ id }) => id === task.id)?.done,
  ).toBe(true)
})
test('Form sync R11: completing a talent-pool re-contact moves the reconnect date to the next follow-up', () => {
  const archived = {
    ...source(),
    stage: 'REJECTED' as const,
    archivedAt: '2026-10-01T00:00:00.000Z',
    talentPool: true,
    reconnectDate: '2026-10-10',
    followUps: [],
  }
  const done = applyApplicantOperation(
    archived,
    {
      kind: 'contact',
      channel: '전화',
      content: '재접촉',
      date: '2026-10-15',
      status: 'DONE',
      reply: '다음에',
      followUpDate: '',
    },
    '김하나',
    '2026-10-15',
  )
  expect(done.reconnectDate).toBe('')
  const next = applyApplicantOperation(
    archived,
    {
      kind: 'contact',
      channel: '전화',
      content: '재접촉',
      date: '2026-10-15',
      status: 'DONE',
      reply: '11월 가능',
      followUpDate: '2026-11-01',
    },
    '김하나',
    '2026-10-15',
  )
  // The next date lives in the re-contact follow-up, so the reconnect date does not duplicate it.
  expect(next.reconnectDate).toBe('')
  expect(next.followUps?.some(({ dueDate, done }) => dueDate === '2026-11-01' && !done)).toBe(true)
  const early = applyApplicantOperation(
    archived,
    {
      kind: 'contact',
      channel: '전화',
      content: '사전 연락',
      date: '2026-10-05',
      status: 'DONE',
      reply: '',
      followUpDate: '',
    },
    '김하나',
    '2026-10-05',
  )
  expect(early.reconnectDate).toBe('2026-10-10')
})

const SEED_DAY = '2026-12-28'
const seeded = (name: string) =>
  createSeedApplicants(30, SEED_DAY).find((applicant) => applicant.name === name)!
const interviewOn = (date: string, status: NonNullable<Applicant['schedule']>['status']) => ({
  date,
  startTime: '15:00',
  endTime: '16:00',
  format: 'VIDEO' as const,
  interviewer: '박민지',
  status,
  round: 1,
})

test('issue #51 1-2: saving a new date for the work of the stage clears the work due date entered before it', () => {
  // 최현우: 처우협의, the offer to prepare was due two days before.
  const offerLate = seeded('최현우')
  expect(getWorkDueDates(offerLate)).toEqual(['2026-12-26'])
  const offer = {
    kind: 'offer' as const,
    conditions: '연봉 6,200만 원 · 사이닝 보너스 300만 원',
    proposedAt: SEED_DAY,
    responseDueDate: '2027-01-05',
    status: 'SENT' as const,
    reason: '',
  }
  const sent = applyApplicantOperation(offerLate, offer, '박민지', SEED_DAY)
  expect(sent.dueDate).toBeUndefined()
  expect(getWorkDueDates(sent)).toEqual(['2027-01-05'])

  // 김민지: 서류검토, the evaluation and the work were both due two days before.
  const screenLate = seeded('김민지')
  expect(getWorkDueDates(screenLate)).toEqual(['2026-12-26', '2026-12-26'])
  const plan = {
    kind: 'evaluation-plan' as const,
    evaluationId: screenLate.evaluations![0]!.id,
    reviewer: '김하나' as const,
    dueDate: '2027-01-04',
    reassess: false,
    reason: '지원자 요청으로 포트폴리오 보완 후 검토',
  }
  const replanned = applyApplicantOperation(screenLate, plan, '김하나', SEED_DAY)
  expect(replanned.dueDate).toBeUndefined()
  expect(getWorkDueDates(replanned)).toEqual(['2027-01-04'])

  // 윤도현: 면접 without an interview, the work due the next day.
  const unscheduled = { ...seeded('윤도현'), dueDate: '2026-12-24' }
  const schedule = { kind: 'schedule' as const, schedule: interviewOn('2027-01-06', 'PLANNED') }
  const scheduled = applyApplicantOperation(unscheduled, schedule, '박민지', SEED_DAY)
  expect(scheduled.dueDate).toBeUndefined()
  expect(getWorkDueDates(scheduled)).toEqual(['2027-01-06'])

  // A re-evaluation registered for the stage's evaluation is a new date for the stage's work too.
  const written = seeded('조상우')
  const reassessed = applyApplicantOperation(
    written,
    {
      ...plan,
      evaluationId: written.evaluations![0]!.id,
      reviewer: '이서준',
      reassess: true,
      reason: '경력 기술서 보완본 접수',
    },
    '이서준',
    SEED_DAY,
  )
  expect(reassessed.dueDate).toBeUndefined()
  expect(getWorkDueDates(reassessed)).toEqual(['2027-01-04'])

  // What is saved for another stage leaves the date of this stage's work alone.
  const interviewing = seeded('양혜진')
  expect(interviewing.dueDate).toBe('2026-12-30')
  expect(applyApplicantOperation(interviewing, offer, '박민지', SEED_DAY).dueDate).toBe(
    '2026-12-30',
  )
  expect(
    applyApplicantOperation(
      interviewing,
      {
        ...plan,
        evaluationId: interviewing.evaluations![0]!.id,
        reviewer: '박민지',
        reassess: true,
      },
      '박민지',
      SEED_DAY,
    ).dueDate,
  ).toBe('2026-12-30')
  expect(applyApplicantOperation(offerLate, schedule, '박민지', SEED_DAY).dueDate).toBe(
    '2026-12-26',
  )

  // A work due date entered afterwards counts as before.
  const reentered = applyApplicantOperation(
    sent,
    { kind: 'work', owner: '박민지', dueDate: '2026-12-27', nextAction: '', note: '' },
    '박민지',
    SEED_DAY,
  )
  expect(getWorkDueDates(reentered)).toEqual(['2026-12-27', '2027-01-05'])
})

test('issue #51 1-6: resuming in 면접 brings back an interview still planned for that day or later, and no other', () => {
  // 양혜진: 면접, a video interview planned two days ahead.
  const planned = seeded('양혜진')
  const leave = (applicant: Applicant) =>
    applyApplicantOperation(
      applicant,
      { kind: 'lifecycle', status: 'WITHDRAWN', reason: '다른 회사 입사 결정' },
      '박민지',
      SEED_DAY,
    )
  const resume = (applicant: Applicant, at = SEED_DAY) =>
    applyApplicantOperation(
      applicant,
      { kind: 'lifecycle', status: 'ACTIVE', reason: '지원 의사 재확인' },
      '박민지',
      at,
    )
  const calendar = (applicant: Applicant) =>
    getCalendarEvents([applicant]).map(({ date, label }) => `${date} ${label}`)
  const withdrawn = leave(planned)
  expect(withdrawn.schedule).toMatchObject({ date: '2026-12-30', active: false })
  expect(calendar(withdrawn)).toEqual(['2026-12-28 종료 확인 통보'])

  const resumed = resume(withdrawn)
  expect(resumed.schedule).toEqual({ ...planned.schedule, active: true })
  expect(calendar(resumed)).toEqual(['2026-12-30 평가 마감', '2026-12-30 화상 면접'])
  expect(getApplicantWork(resumed, SEED_DAY)).toMatchObject({
    label: '평가 작성',
    dueDate: '2026-12-30',
  })
  // On the interview day itself, and a confirmed interview as well.
  expect(resume(withdrawn, '2026-12-30').schedule?.active).toBe(true)
  const confirmed = applyApplicantOperation(
    planned,
    { kind: 'schedule', schedule: interviewOn('2026-12-30', 'CONFIRMED') },
    '박민지',
    SEED_DAY,
  )
  expect(resume(leave(confirmed)).schedule).toMatchObject({ status: 'CONFIRMED', active: true })

  // An interview already past is not brought back: a new one is to be registered, and its old date is not late work.
  const late = resume(withdrawn, '2026-12-31')
  expect(late.schedule?.active).toBe(false)
  expect(getApplicantWork(late, '2026-12-31')).toMatchObject({ label: '면접 일정 등록' })
  expect(getWorkDueDates(late)).toEqual([])
  expect(calendar(late)).toEqual([])

  // Cancelled, postponed, a no-show or held: closed before the withdrawal, closed after the resumption.
  for (const status of ['CANCELLED', 'POSTPONED', 'NO_SHOW', 'COMPLETED'] as const) {
    const closed = applyApplicantOperation(
      planned,
      { kind: 'schedule', schedule: interviewOn('2026-12-30', status) },
      '박민지',
      SEED_DAY,
    )
    const reopened = resume(leave(closed))
    expect([status, reopened.schedule?.active]).toEqual([status, false])
    expect(calendar(reopened).filter((line) => line.endsWith('면접'))).toEqual([])
    if (status !== 'COMPLETED')
      expect(getApplicantWork(reopened, SEED_DAY)).toMatchObject({ label: '면접 일정 등록' })
  }

  // On hold never closed the interview, so resuming changes nothing of it.
  const held = applyApplicantOperation(
    planned,
    { kind: 'lifecycle', status: 'ON_HOLD', reason: '지원자 요청으로 2주 보류' },
    '박민지',
    SEED_DAY,
  )
  expect(resume(held).schedule).toEqual(planned.schedule)
  // Another stage has no interview to bring back.
  const offered = { ...planned, stage: 'OFFER' as const }
  expect(resume(leave(offered)).schedule?.active).toBe(false)
})

test('issue #51 3-1: hiring from 처우협의 without a valid accepted offer warns, and nothing else does', () => {
  // 최현우: 처우협의 with the offer still a draft.
  const draft = seeded('최현우')
  const warned = (applicant: Applicant, target: ApplicantStage = 'HIRED') =>
    getTransitionIssues(applicant, target, SEED_POSITIONS).warnings.includes(
      '오퍼 수락 기록이 없습니다.',
    )
  expect(getTransitionIssues(draft, 'HIRED', SEED_POSITIONS)).toEqual({
    warnings: ['오퍼 수락 기록이 없습니다.'],
    blockers: [],
  })
  expect(warned({ ...draft, offer: undefined })).toBe(true)
  expect(warned({ ...draft, offer: { ...draft.offer!, status: 'SENT' } })).toBe(true)
  const accepted = applyApplicantOperation(
    draft,
    { ...draft.offer!, kind: 'offer', status: 'ACCEPTED' },
    '박민지',
    SEED_DAY,
  )
  expect(warned(accepted)).toBe(false)
  // An acceptance that a withdrawal ended does not count after the resumption.
  const resumed = applyApplicantOperation(
    applyApplicantOperation(
      accepted,
      { kind: 'lifecycle', status: 'WITHDRAWN', reason: '다른 회사 입사 결정' },
      '박민지',
      SEED_DAY,
    ),
    { kind: 'lifecycle', status: 'ACTIVE', reason: '지원 의사 재확인' },
    '박민지',
    SEED_DAY,
  )
  expect(resumed.offer).toMatchObject({ status: 'ACCEPTED', active: false })
  expect(warned(resumed)).toBe(true)
  // Only this move: a rejection from 처우협의 and a move out of another stage say nothing of the offer.
  expect(warned(draft, 'REJECTED')).toBe(false)
  expect(warned(seeded('양혜진'), 'OFFER')).toBe(false)
})

test('issue #51 5-2: a bulk import that is not a list of records is a format error, and what a record holds is not', () => {
  const format = '지원자 데이터의 JSON 형식을 확인해 주세요.'
  for (const text of [
    '',
    '이름,이메일',
    '[{"name":"한지민"}',
    '{}',
    '{"name":"한지민"}',
    '"한지민"',
    '3',
    'null',
    '[null]',
    '[1]',
    '["한지민"]',
    '[[]]',
    '[{"name":"한지민"},null]',
  ])
    expect(() => parseIntakeList(text), text).toThrow(format)
  // An empty list and a wrong value are for the checks that follow, with their own words.
  expect(parseIntakeList('[]')).toEqual([])
  expect(parseIntakeList('[{"name":1}]')).toEqual([{ name: 1 }])
  // The mock server is sent the list already parsed.
  for (const value of [undefined, null, {}, '한지민', 3, [null], [1], [[]]])
    expect(() => toIntakeList(value), JSON.stringify(value)).toThrow(format)
  expect(toIntakeList([{ name: '한지민' }])).toEqual([{ name: '한지민' }])
})

const SAVED_AT = '2026-12-28T09:00:00.000Z'
/** Saves 보관·복원 as its form would: every field it did not change carries the stored value. */
const archive = (
  applicant: Applicant,
  change: { archived?: boolean; talentPool?: boolean; reconnectDate?: string },
) =>
  applyApplicantOperation(
    applicant,
    {
      kind: 'archive',
      archived: Boolean(applicant.archivedAt),
      talentPool: Boolean(applicant.talentPool),
      reconnectDate: applicant.reconnectDate ?? '',
      reason: '채용 마감',
      ...change,
    },
    '김하나',
    SAVED_AT,
  )
const recorded = (before: Applicant, after: Applicant) =>
  after.timeline!.slice(before.timeline!.length).map(({ label }) => label)

test('issue #51 5-3: 보관·복원 records only what it changed, joined with ·', () => {
  // 신지훈: rejected and archived, outside the talent pool.
  const archived = seeded('신지훈')
  expect([archived.archivedAt !== undefined, Boolean(archived.talentPool)]).toEqual([true, false])
  const pooled = archive(archived, { talentPool: true })
  expect(recorded(archived, pooled)).toEqual(['인재풀 등록 · 채용 마감'])
  // Nothing was archived again: the day it was archived stays.
  expect(pooled.archivedAt).toBe(archived.archivedAt)
  expect(
    recorded(archived, archive(archived, { talentPool: true, reconnectDate: '2027-01-15' })),
  ).toEqual(['인재풀 등록·재연락 예정일 변경 · 채용 마감'])
  const restored = archive(archived, { archived: false })
  expect(recorded(archived, restored)).toEqual(['복원 · 채용 마감'])
  expect(restored.archivedAt).toBeUndefined()
  expect(
    recorded(
      archived,
      archive(archived, { archived: false, talentPool: true, reconnectDate: '2027-01-15' }),
    ),
  ).toEqual(['복원·인재풀 등록·재연락 예정일 변경 · 채용 마감'])
  const again = archive(restored, { archived: true })
  expect(recorded(restored, again)).toEqual(['보관 · 채용 마감'])
  expect(again.archivedAt).toBe(SAVED_AT)
  // Saved as it was: nothing happened, so nothing is recorded.
  expect(archive(archived, {})).toEqual({ ...archived, talentPool: false, reconnectDate: '' })

  // 강채원: archived, in the talent pool, to be contacted again on 12-27.
  const pool = seeded('강채원')
  expect([pool.talentPool, pool.reconnectDate]).toEqual([true, '2026-12-27'])
  const moved = archive(pool, { reconnectDate: '2027-01-15' })
  expect(recorded(pool, moved)).toEqual(['재연락 예정일 변경 · 채용 마감'])
  expect(moved.reconnectDate).toBe('2027-01-15')
  expect(recorded(pool, archive(pool, { reconnectDate: '' }))).toEqual([
    '재연락 예정일 변경 · 채용 마감',
  ])
  expect(recorded(pool, archive(pool, { archived: false, talentPool: false }))).toEqual([
    '복원·인재풀 해제 · 채용 마감',
  ])
})

test('issue #51 5-4: a day to contact again is set only in the talent pool, and leaving the pool drops the one it had', () => {
  const refused = '재연락 예정일은 인재풀에 등록해야 정할 수 있습니다.'
  const archived = seeded('신지훈')
  expect(() => archive(archived, { reconnectDate: '2027-01-15' })).toThrow(refused)
  const pool = seeded('강채원')
  // A new day while leaving the pool is refused too.
  expect(() => archive(pool, { talentPool: false, reconnectDate: '2027-01-15' })).toThrow(refused)
  // The day it already had, left in the form: the pool is left and the day goes with it.
  const left = archive(pool, { talentPool: false })
  expect(recorded(pool, left)).toEqual(['인재풀 해제 · 채용 마감'])
  expect([left.talentPool, left.reconnectDate]).toEqual([false, ''])
  // Registered with a day in one save.
  expect(archive(archived, { talentPool: true, reconnectDate: '2027-01-15' })).toMatchObject({
    talentPool: true,
    reconnectDate: '2027-01-15',
  })
  // A day kept from before this rule, outside the pool: saving the form as it is clears it.
  const stale = { ...archived, reconnectDate: '2026-12-20' }
  expect(archive(stale, {}).reconnectDate).toBe('')
  expect(recorded(stale, archive(stale, {}))).toEqual([])
})

test('issue #51 6-1: a position change and a re-application are recorded with position names, and a refusal names no application', () => {
  // 김민지 applied for 프론트엔드 개발자.
  const applicant = seeded('김민지')
  expect(applicant.positionId).toBe('position-frontend')
  const transfer = (from: Applicant) =>
    applyApplicantOperation(
      from,
      { kind: 'transfer', positionId: 'position-backend', reason: '직무 재배정' },
      '김하나',
      SAVED_AT,
      SEED_POSITIONS,
    )
  expect(recorded(applicant, transfer(applicant))).toEqual([
    '포지션 변경 프론트엔드 개발자 → 백엔드 개발자 · 직무 재배정',
  ])
  // No position before, or one that is not there any more: there is no name to give.
  for (const positionId of [undefined, 'position-removed'])
    expect(recorded(applicant, transfer({ ...applicant, positionId }))).toEqual([
      '포지션 변경 미지정 → 백엔드 개발자 · 직무 재배정',
    ])

  const apply = (input: { email?: string; linkedApplicationId?: string }) =>
    createApplication(
      {
        name: '김민지',
        email: applicant.email,
        phone: '010-2345-6789',
        source: '직접 지원',
        positionId: 'position-backend',
        ...input,
      },
      [applicant],
      SEED_POSITIONS,
      '김하나',
      'application-2',
      SAVED_AT,
    )
  // Linked to the earlier application: the record names the position that one was for.
  expect(apply({ linkedApplicationId: applicant.id }).timeline![0]!.label).toBe(
    '지원 · 직접 지원 · 이전 지원 프론트엔드 개발자',
  )
  expect(apply({ email: 'minji.kim2@example.com' }).timeline![0]!.label).toBe('지원 · 직접 지원')
  // The same email without the link is refused in words that hold no ID.
  expect(() => apply({})).toThrow(/^같은 이메일의 지원 내역을 확인하고 연결해 주세요\.$/)
})

test('issue #51 6-2: a missing value is asked for with 을 or 를 by the final consonant of its name', () => {
  const asked = (label: string) => {
    try {
      requiredText(' ', label)
    } catch (error) {
      return (error as Error).message
    }
  }
  // Every name the forms ask with.
  const closed = [
    '이름',
    '이메일',
    '연락 채널',
    '연락 내용',
    '오퍼 조건',
    '면접관',
    '포지션명',
    '팀',
  ]
  const open = [
    '연락처',
    '접수 경로',
    '평가 계획 변경 사유',
    '거절 사유',
    '상태 변경 사유',
    '후속 업무',
    '보관·복원 사유',
    '삭제 사유',
    '배정 변경 사유',
  ]
  expect(closed.map(asked)).toEqual(closed.map((label) => `${label}을 입력해 주세요.`))
  expect(open.map(asked)).toEqual(open.map((label) => `${label}를 입력해 주세요.`))
  // As a form meets it.
  expect(() =>
    applyApplicantOperation(
      seeded('김민지'),
      { kind: 'lifecycle', status: 'ON_HOLD', reason: '' },
      '김하나',
      SAVED_AT,
    ),
  ).toThrow('상태 변경 사유를 입력해 주세요.')
})
