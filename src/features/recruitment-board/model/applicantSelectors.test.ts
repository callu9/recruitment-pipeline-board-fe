import { expect, test } from 'vitest'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'
import type { Applicant, SubmitApplicantFeedbackRequest } from './applicant.types'
import {
  filterApplicants,
  filterArchiveRows,
  filterPipelineApplicants,
  getApplicantRoles,
  getApplicantStatus,
  getArchiveRows,
  getBoardApplicants,
  getDueTag,
  getLatestJudgements,
  getListApplicants,
  getPositionStrip,
  getRecordRows,
  getRejection,
  getSelectedPositionId,
  getStageBlock,
  getTodayGroups,
  groupApplicantsByStage,
  sortByUrgency,
} from './applicantSelectors'
import { getApplicantWork } from './applicantWork'
import { applyApplicantOperation, type ApplicantOperation } from './operations'
import { applyStageTransition, submitApplicantEvaluation } from './stages'
import { getTodayActionableApplicants } from './workspaceSelectors'

const applicants: Applicant[] = [
  {
    id: 'applicant-1',
    name: '김민지',
    role: '프론트엔드 개발자',
    appliedAt: '2026-08-01',
    stage: 'DOCUMENT_REVIEW',
    email: 'minji@example.com',
    phone: '010-0000-0001',
    experienceYears: 3,
    skills: ['React'],
    note: '',
  },
  {
    id: 'applicant-2',
    name: '이준호',
    role: '프로덕트 매니저',
    appliedAt: '2026-08-02',
    stage: 'HIRED',
    email: 'junho@example.com',
    phone: '010-0000-0002',
    experienceYears: 5,
    skills: ['Planning'],
    note: '',
  },
]

test('groups every applicant once under its stage and keeps empty stages', () => {
  const grouped = groupApplicantsByStage(applicants)

  expect(grouped.DOCUMENT_REVIEW).toEqual([applicants[0]])
  expect(grouped.INTERVIEW).toEqual([])
  expect(grouped.OFFER).toEqual([])
  expect(grouped.HIRED).toEqual([applicants[1]])
  expect(grouped.REJECTED).toEqual([])
  expect(Object.values(grouped).flat()).toHaveLength(2)
  expect(applicants.map(({ stage }) => stage)).toEqual(['DOCUMENT_REVIEW', 'HIRED'])
})

test('filters by a trimmed case-insensitive name query without changing the source list', () => {
  const englishNameApplicant: Applicant = { ...applicants[0], id: 'applicant-3', name: 'Alex Kim' }
  const source = [...applicants, englishNameApplicant]
  const sourceBeforeFiltering = [...source]

  expect(filterApplicants(source, { nameQuery: '  aLeX  ', role: 'ALL' })).toEqual([
    englishNameApplicant,
  ])
  expect(source).toEqual(sourceBeforeFiltering)
  expect(applicants).toEqual([
    expect.objectContaining({ id: 'applicant-1', name: '김민지' }),
    expect.objectContaining({ id: 'applicant-2', name: '이준호' }),
  ])
})

test('combines name and role filters and returns each current role once', () => {
  const alexDesigner: Applicant = {
    ...applicants[0],
    id: 'applicant-3',
    name: 'Alex Kim',
    role: '프로덕트 디자이너',
  }
  const alexDeveloper: Applicant = { ...applicants[0], id: 'applicant-4', name: 'Alex Lee' }
  const source = [...applicants, alexDesigner, alexDeveloper]

  expect(filterApplicants(source, { nameQuery: 'alex', role: '프론트엔드 개발자' })).toEqual([
    alexDeveloper,
  ])
  expect(getApplicantRoles(source)).toEqual([
    '프론트엔드 개발자',
    '프로덕트 매니저',
    '프로덕트 디자이너',
  ])
})

test('filters and groups 1,000 applicants without losing or duplicating results', () => {
  const source = createSeedApplicants(1000)
  const filtered = filterApplicants(source, {
    nameQuery: '김',
    role: '백엔드 개발자',
  })
  const grouped = groupApplicantsByStage(filtered)

  expect(filtered.length).toBeGreaterThan(0)
  expect(filtered.every(({ name, role }) => name.includes('김') && role === '백엔드 개발자')).toBe(
    true,
  )
  expect(
    Object.values(grouped)
      .flat()
      .map(({ id }) => id)
      .sort(),
  ).toEqual(filtered.map(({ id }) => id).sort())
})

const TODAY = '2026-10-07'
const person = (id: string, extra: Partial<Applicant> = {}): Applicant => ({
  ...applicants[0],
  id,
  owner: '김하나',
  positionId: 'position-frontend',
  ...extra,
})
const late2 = person('late-2', { dueDate: '2026-10-05' })
const late5 = person('late-5', { dueDate: '2026-10-02' })
const dueToday = person('today', { dueDate: TODAY })
const interviewToday = person('interview', {
  stage: 'INTERVIEW',
  schedule: {
    date: TODAY,
    startTime: '14:00',
    endTime: '15:00',
    format: 'VIDEO',
    interviewer: '박민지',
  },
})
const later = person('later', { dueDate: '2026-10-12', appliedAt: '2026-09-01' })
const hired = person('hired', { stage: 'HIRED', dueDate: '2026-10-01' })

test('status band: days late in red, today in amber with the interview time, a date otherwise', () => {
  expect(getApplicantStatus(late2, TODAY)).toEqual({
    label: '전형 진행 검토',
    when: '2일 지연',
    tone: 'late',
    rank: 3,
  })
  expect(getApplicantStatus(dueToday, TODAY)).toMatchObject({
    when: '오늘',
    tone: 'today',
    rank: 1,
  })
  expect(getApplicantStatus(interviewToday, TODAY)).toEqual({
    label: '면접 일정 확인',
    when: '오늘 14:00',
    tone: 'today',
    rank: 1,
  })
  expect(getApplicantStatus(later, TODAY)).toMatchObject({ when: '10.12', tone: 'plain', rank: 0 })
  expect(getApplicantStatus(person('no-date'), TODAY)).toMatchObject({ when: '', tone: 'plain' })
  // An ended stage has nothing to do, whatever dates it still carries.
  expect(getApplicantStatus(hired, TODAY)).toBeNull()
})

const evaluation = (extra: Partial<NonNullable<Applicant['evaluations']>[number]> = {}) => ({
  id: 'evaluation',
  type: 'SCREEN' as const,
  status: 'PENDING' as const,
  dueDate: '2026-10-05',
  reviewer: '김하나' as const,
  ...extra,
})
const written = { status: 'SUBMITTED' as const, submittedAt: '2026-10-06T09:00:00.000Z' }

test('stage block, 서류: the evaluation to write, what a 보류 left to check, or the title alone', () => {
  const waiting = person('waiting', { evaluations: [evaluation()] })
  expect(getStageBlock(waiting, false, TODAY)).toEqual({
    // The title and the due date are the card's.
    status: getApplicantStatus(waiting, TODAY),
    rows: [],
    tasks: [],
    actions: ['평가 계획·재평가'],
  })
  expect(getStageBlock(waiting, false, TODAY).status).toMatchObject({
    label: '평가 작성',
    when: '2일 지연',
    tone: 'late',
  })
  // A position with an assignment adds its form.
  expect(getStageBlock(waiting, true, TODAY).actions).toEqual(['평가 계획·재평가', '과제 관리'])

  const held = person('held', {
    evaluations: [evaluation({ ...written, result: 'HOLD', nextCheck: '과제 결과 확인' })],
  })
  expect(getStageBlock(held, true, TODAY)).toMatchObject({
    status: { label: '전형 진행 검토' },
    rows: [{ label: '확인할 것', value: '과제 결과 확인' }],
    actions: ['다시 평가', '평가 계획·재평가', '과제 관리'],
  })
  // A re-evaluation waiting after the 보류 is what the block is about again.
  expect(
    getStageBlock(
      { ...held, evaluations: [...held.evaluations!, evaluation({ id: 'again' })] },
      false,
      TODAY,
    ),
  ).toMatchObject({ status: { label: '평가 작성' }, rows: [], actions: ['평가 계획·재평가'] })

  const passed = person('passed', { evaluations: [evaluation({ ...written, result: 'PASS' })] })
  expect(getStageBlock(passed, false, TODAY)).toMatchObject({
    rows: [],
    actions: ['평가 계획·재평가', '평가 수정'],
  })
})

test('stage block, 면접: the interview with its place or link, whatever the evaluation waits for', () => {
  const schedule = { ...interviewToday.schedule!, date: '2026-10-09' }
  const interview = (extra: Partial<Applicant> = {}) =>
    person('interview', { stage: 'INTERVIEW', schedule, ...extra })
  const rows = (location?: string, format: 'VIDEO' | 'ONSITE' = 'VIDEO') =>
    getStageBlock(interview({ schedule: { ...schedule, format, location } }), false, TODAY).rows
  expect(rows('https://example.com/meet/1')).toEqual([
    { label: '일시', value: '2026.10.09 14:00–15:00 · 예정' },
    { label: '방식', value: '화상', link: 'https://example.com/meet/1' },
    { label: '면접관', value: '박민지' },
  ])
  expect(rows('본사 3층 회의실 A', 'ONSITE')[1]).toEqual({
    label: '방식',
    value: '대면 · 본사 3층 회의실 A',
    link: undefined,
  })
  expect(rows()[1]).toEqual({ label: '방식', value: '화상', link: undefined })

  const pass = evaluation({ ...written, type: 'INTERVIEW', result: 'PASS' })
  expect(getStageBlock(interview({ evaluations: [pass] }), false, TODAY).actions).toEqual([
    '면접 일정 관리',
    '평가 계획·재평가',
    '평가 수정',
  ])
  // The interview stays in the block while its evaluation waits, and under what a 보류 left to check.
  const waiting = getStageBlock(
    interview({ evaluations: [evaluation({ type: 'INTERVIEW' })] }),
    false,
    TODAY,
  )
  expect(waiting.rows.map(({ label }) => label)).toEqual(['일시', '방식', '면접관'])
  expect(waiting.actions).toEqual(['면접 일정 관리', '평가 계획·재평가'])
  const held = getStageBlock(
    interview({
      schedule: { ...schedule, status: 'COMPLETED' },
      evaluations: [{ ...pass, result: 'HOLD', nextCheck: '2차 면접에서 설계 경험 확인' }],
    }),
    false,
    TODAY,
  )
  expect(held.rows.map(({ label }) => label)).toEqual(['확인할 것', '일시', '방식', '면접관'])
  expect(held.rows[1]!.value).toBe('2026.10.09 14:00–15:00 · 실시')
  expect(held.actions).toEqual(['다시 평가', '면접 일정 관리', '평가 계획·재평가'])
  // No interview registered, or one that ended with an earlier stay in the stage: only the button.
  for (const none of [null, { ...schedule, active: false }])
    expect(getStageBlock(interview({ schedule: none }), false, TODAY)).toMatchObject({
      status: { label: '면접 일정 등록' },
      rows: [],
      actions: ['면접 일정 관리', '평가 계획·재평가'],
    })
})

test('stage block, 처우협의 and 최종합격: the offer, then the start dates', () => {
  const offer = {
    conditions: '연봉 5,800만 원',
    proposedAt: '2026-10-05',
    responseDueDate: '2026-10-12',
    status: 'SENT' as const,
    reason: '',
  }
  const employment = { plannedStartDate: '2026-11-02', actualStartDate: '' }
  const offered = person('offered', { stage: 'OFFER', offer })
  expect(getStageBlock(offered, false, TODAY)).toEqual({
    status: { label: '오퍼 응답 확인', when: '10.12', tone: 'plain', rank: 0 },
    rows: [
      { label: '제안', value: '연봉 5,800만 원' },
      { label: '회신 기한', value: '2026.10.12' },
      { label: '응답', value: '제안 완료' },
    ],
    tasks: [],
    actions: ['오퍼 관리', '입사 관리'],
  })
  expect(getStageBlock({ ...offered, employment }, false, TODAY).rows.at(-1)).toEqual({
    label: '입사',
    value: '2026.11.02',
  })
  // Nothing recorded yet, or an offer that ended with an earlier stay in the stage: the buttons alone.
  for (const none of [undefined, { ...offer, active: false }])
    expect(getStageBlock({ ...offered, offer: none }, false, TODAY)).toMatchObject({
      status: { label: '오퍼 준비' },
      rows: [],
      actions: ['오퍼 관리', '입사 관리'],
    })

  const hiredNow = person('hired-now', {
    stage: 'HIRED',
    offer: { ...offer, status: 'ACCEPTED' },
    employment,
  })
  // The card of an ended stage has no band; the block still names its open work.
  expect(getApplicantStatus(hiredNow, TODAY)).toBeNull()
  expect(getStageBlock(hiredNow, false, TODAY)).toEqual({
    status: { label: '입사 확인', when: '11.02', tone: 'plain', rank: 0 },
    rows: [{ label: '입사 예정일', value: '2026.11.02' }],
    tasks: [],
    actions: ['입사 관리', '후속 업무 관리'],
  })
  expect(
    getStageBlock(
      { ...hiredNow, employment: { ...employment, actualStartDate: '2026-11-02' } },
      false,
      '2026-11-03',
    ),
  ).toMatchObject({
    status: null,
    rows: [
      { label: '입사 예정일', value: '2026.11.02' },
      { label: '실제 입사일', value: '2026.11.02' },
    ],
  })
})

test('stage block: open follow-up tasks are listed and the form of the work to do now comes first, whatever the stage', () => {
  const tasks = [
    { id: 'task-2', label: '입사 서류 안내', dueDate: '2026-10-09', done: false },
    { id: 'task-1', label: '결과 통보', dueDate: '2026-10-06', done: false },
    { id: 'task-0', label: '처우 확인', dueDate: '2026-10-01', done: true },
  ]
  // A rejected applicant has no block at all unless work is left.
  const rejected = person('rejected', { stage: 'REJECTED' })
  expect(getStageBlock(rejected, false, TODAY)).toEqual({
    status: null,
    rows: [],
    tasks: [],
    actions: [],
  })
  expect(getStageBlock({ ...rejected, followUps: tasks }, false, TODAY)).toEqual({
    status: { label: '후속 업무 처리', when: '1일 지연', tone: 'late', rank: 2 },
    rows: [],
    tasks: ['결과 통보 · 2026.10.06', '입사 서류 안내 · 2026.10.09'],
    actions: ['후속 업무 관리'],
  })
  // 서류 with its evaluation waiting: the task that is due is the work, so its form leads.
  expect(
    getStageBlock(person('busy', { evaluations: [evaluation()], followUps: tasks }), false, TODAY),
  ).toMatchObject({
    status: { label: '후속 업무 처리' },
    actions: ['후속 업무 관리', '평가 계획·재평가'],
  })
})

test('PR #40 R2: an open date of today makes the band urgent even when the shown work is dated later', () => {
  // The task is due today and the interview is in two days: 면접 일정 확인 is the work, today is how urgent it is.
  const taskToday = person('task-today', {
    stage: 'INTERVIEW',
    dueDate: TODAY,
    schedule: { ...interviewToday.schedule!, date: '2026-10-09' },
  })
  expect(getApplicantStatus(taskToday, TODAY)).toEqual({
    label: '면접 일정 확인',
    when: '오늘',
    tone: 'today',
    rank: 1,
  })
  expect(
    filterPipelineApplicants(
      [later, taskToday],
      { name: '', mine: false, urgent: true },
      '',
      '김하나',
      TODAY,
    ).map(({ id }) => id),
  ).toEqual(['task-today'])
  // Without an open date of today the interview's own day shows, as before.
  expect(getApplicantStatus({ ...taskToday, dueDate: undefined }, TODAY)).toEqual({
    label: '면접 일정 확인',
    when: '10.09',
    tone: 'plain',
    rank: 0,
  })
})

test('urgency order: the longest delay, then today, then the rest by newest application', () => {
  const newer = person('newer', { dueDate: '2026-10-20', appliedAt: '2026-09-20' })
  expect(
    sortByUrgency([later, dueToday, newer, late2, hired, late5], TODAY).map(({ id }) => id),
  ).toEqual(['late-5', 'late-2', 'today', 'newer', 'later', 'hired'])
})

test('due tag: days late, today, or MM.DD whatever the year', () => {
  expect(getDueTag('2026-10-05', TODAY)).toEqual({ label: '2일 지연', tone: 'late' })
  expect(getDueTag(TODAY, TODAY)).toEqual({ label: '오늘', tone: 'today' })
  expect(getDueTag('2026-10-12', TODAY)).toEqual({ label: '10.12', tone: 'plain' })
  // Over a year end the count goes on and the date stays MM.DD.
  expect(getDueTag('2026-12-30', '2027-01-02')).toEqual({ label: '3일 지연', tone: 'late' })
  expect(getDueTag('2027-01-03', '2026-12-24')).toEqual({ label: '01.03', tone: 'plain' })
})

const todayRows = (people: Applicant[], today = TODAY) =>
  getTodayGroups(people, today).map(({ label, rows }) => ({
    label,
    rows: rows.map(({ applicant, work, date, interview }) =>
      [applicant.id, work?.label, date ?? '–', interview].filter(Boolean).join(' / '),
    ),
  }))
const interviewAt = (date: string, startTime: string, format: 'VIDEO' | 'ONSITE') => ({
  date,
  startTime,
  endTime: '23:00',
  format,
  interviewer: '박민지',
})

test('today groups: one row for each applicant, under 지연, 오늘 or 예정 by its date, in date then name order', () => {
  const people = [
    person('no-date', { stage: 'INTERVIEW' }),
    person('later-b', { name: '나연', evaluations: [evaluation({ dueDate: '2026-10-09' })] }),
    person('later-a', { name: '가은', evaluations: [evaluation({ dueDate: '2026-10-09' })] }),
    person('sooner', { name: '하준', evaluations: [evaluation({ dueDate: '2026-10-08' })] }),
    person('evaluation', { evaluations: [evaluation({ dueDate: TODAY })] }),
    interviewToday,
    late2,
    late5,
    // Not listed: a date of today alone is nothing to do yet, and an ended stage has no work.
    dueToday,
    hired,
  ]
  expect(todayRows(people)).toEqual([
    {
      label: '지연',
      rows: ['late-5 / 전형 진행 검토 / 2026-10-02', 'late-2 / 전형 진행 검토 / 2026-10-05'],
    },
    {
      label: '오늘',
      rows: [
        'evaluation / 평가 작성 / 2026-10-07',
        'interview / 면접 일정 확인 / 2026-10-07 / 14:00 화상 면접',
      ],
    },
    {
      label: '예정',
      rows: [
        'sooner / 평가 작성 / 2026-10-08',
        'later-a / 평가 작성 / 2026-10-09',
        'later-b / 평가 작성 / 2026-10-09',
        // Without a date the row is 예정, after every dated one.
        'no-date / 면접 일정 등록 / –',
      ],
    },
  ])
  // An empty group is left out, and nobody to list is no group at all.
  expect(todayRows([people[1]!]).map(({ label }) => label)).toEqual(['예정'])
  expect(todayRows([dueToday, hired])).toEqual([])
})

test('today groups, the date of a row: the oldest missed date, else the earlier of the work date and an interview today', () => {
  const pending = { id: 'task-1', label: '결과 통보', done: false }
  const interview = (extra: Partial<Applicant>) => person('row', { stage: 'INTERVIEW', ...extra })
  const pendingInterview = evaluation({ type: 'INTERVIEW', dueDate: '2026-10-09' })
  // In three old queues at once (interview today, evaluation to write, late task): still one row, on the missed date.
  expect(
    todayRows([
      interview({
        schedule: interviewAt(TODAY, '10:00', 'ONSITE'),
        evaluations: [pendingInterview],
        followUps: [{ ...pending, dueDate: '2026-10-06' }],
      }),
    ]),
  ).toEqual([
    { label: '지연', rows: ['row / 후속 업무 처리 / 2026-10-06 / 10.07 10:00 대면 면접'] },
  ])
  // Nothing missed: the interview today comes before the evaluation due later, and needs no date of its own.
  expect(
    todayRows([
      interview({
        schedule: interviewAt(TODAY, '10:00', 'ONSITE'),
        evaluations: [pendingInterview],
      }),
    ]),
  ).toEqual([{ label: '오늘', rows: ['row / 평가 작성 / 2026-10-07 / 10:00 대면 면접'] }])
  // An interview on another day does not date the row; its own date leads its line.
  expect(
    todayRows([
      interview({
        schedule: interviewAt('2026-10-09', '15:00', 'VIDEO'),
        evaluations: [{ ...pendingInterview, dueDate: TODAY }],
      }),
    ]),
  ).toEqual([{ label: '오늘', rows: ['row / 평가 작성 / 2026-10-07 / 10.09 15:00 화상 면접'] }])
  // An interview that can no longer take place is not shown.
  expect(
    todayRows([
      interview({
        schedule: { ...interviewAt(TODAY, '10:00', 'ONSITE'), status: 'COMPLETED' },
        evaluations: [{ ...pendingInterview, dueDate: TODAY }],
      }),
    ]),
  ).toEqual([{ label: '오늘', rows: ['row / 평가 작성 / 2026-10-07'] }])
})

test('today groups keep everyone the old queues listed: talent-pool recontact, offer response, start confirmation and follow-up', () => {
  const offer = {
    conditions: '연봉 5,800만 원',
    proposedAt: '2026-10-01',
    responseDueDate: TODAY,
    status: 'SENT' as const,
    reason: '',
  }
  const people = [
    person('pool', {
      stage: 'REJECTED',
      archivedAt: '2026-09-20',
      talentPool: true,
      reconnectDate: '2026-10-06',
    }),
    person('offer', { stage: 'OFFER', offer }),
    person('start', {
      stage: 'HIRED',
      offer: { ...offer, status: 'ACCEPTED' },
      employment: { plannedStartDate: TODAY, actualStartDate: '' },
    }),
    person('follow-up', {
      followUps: [{ id: 'task-1', label: '서류 보완 요청', dueDate: '2026-10-09', done: false }],
    }),
  ]
  expect(todayRows(people)).toEqual([
    { label: '지연', rows: ['pool / 재연락 기록 / 2026-10-06'] },
    {
      label: '오늘',
      rows: ['offer / 오퍼 응답 확인 / 2026-10-07', 'start / 입사 확인 / 2026-10-07'],
    },
    { label: '예정', rows: ['follow-up / 후속 업무 처리 / 2026-10-09'] },
  ])
  // Whatever the mix, the rows are exactly the applicants with something to do, each once.
  for (const today of ['2026-12-24', '2027-03-02']) {
    const seed = createSeedApplicants(1000, today)
    expect(
      getTodayGroups(seed, today)
        .flatMap(({ rows }) => rows.map(({ applicant }) => applicant.id))
        .sort(),
    ).toEqual(
      getTodayActionableApplicants(seed, today)
        .map(({ id }) => id)
        .sort(),
    )
  }
})

test('today groups of the 30 seed: the same people and groups whatever the day it is opened', () => {
  for (const today of ['2026-12-24', '2026-12-31', '2027-03-02']) {
    const seed = createSeedApplicants(30, today)
    const count = (people: Applicant[]) =>
      getTodayGroups(people, today).map(({ label, rows }) => `${label} ${rows.length}`)
    expect(count(seed)).toEqual(['지연 5', '오늘 1', '예정 8'])
    // 김하나: 김민지 and the talent pool's 강채원 are late; 정승우, 고민재 and 임우진 are ahead.
    expect(count(seed.filter(({ owner }) => owner === '김하나'))).toEqual(['지연 2', '예정 3'])
    // 강채원 was to be contacted again yesterday.
    const row = getTodayGroups(seed, today)[0]!.rows.find(
      ({ applicant }) => applicant.name === '강채원',
    )!
    expect([row.work?.label, row.work?.target, getDueTag(row.date!, today).label]).toEqual([
      '재연락 기록',
      '연락 기록',
      '1일 지연',
    ])
  }
})

const rejectedAt = (id: string, fromStage: Applicant['stage'], extra: Partial<Applicant> = {}) =>
  person(id, {
    stage: 'REJECTED',
    archivedAt: '2026-10-01',
    rejectionReason: '면접 평가 미흡',
    timeline: [
      { id: `${id}-1`, at: '2026-09-20', label: '지원', toStage: 'DOCUMENT_REVIEW' },
      { id: `${id}-2`, at: '2026-10-01', label: '불합격', fromStage, toStage: 'REJECTED' },
    ],
    ...extra,
  })
const ending = (applicant: Applicant) => {
  const [{ stage, reason }] = getArchiveRows([applicant])
  return [stage, reason]
}

test('archive rows: a rejected applicant ended in the stage of the last rejection that is not a correction', () => {
  expect(ending(rejectedAt('interview', 'INTERVIEW'))).toEqual(['면접', '면접 평가 미흡'])
  // Rejected at the offer, put back by a correction, then rejected again from the interview: the last real rejection counts.
  const again = rejectedAt('again', 'OFFER')
  expect(
    ending({
      ...again,
      timeline: [
        ...again.timeline!,
        {
          id: 'c',
          at: '2026-10-02',
          label: '정정',
          fromStage: 'REJECTED',
          toStage: 'INTERVIEW',
          correction: true,
        },
        {
          id: 'r',
          at: '2026-10-03',
          label: '불합격',
          fromStage: 'INTERVIEW',
          toStage: 'REJECTED',
        },
      ],
    }),
  ).toEqual(['면접', '면접 평가 미흡'])
  // Moved into 불합격 by a correction after a real rejection: the correction's own stage is not where they were rejected.
  expect(
    ending({
      ...again,
      timeline: [
        ...again.timeline!,
        {
          id: 'c',
          at: '2026-10-02',
          label: '정정',
          fromStage: 'HIRED',
          toStage: 'REJECTED',
          correction: true,
        },
      ],
    }),
  ).toEqual(['처우협의', '면접 평가 미흡'])
  // The reason of the rejection itself when the applicant carries none.
  expect(
    ending({
      ...again,
      rejectionReason: undefined,
      timeline: [
        {
          id: 'r',
          at: '2026-10-01',
          label: '불합격',
          fromStage: 'DOCUMENT_REVIEW',
          toStage: 'REJECTED',
          rejectionReason: '직무 적합도 부족',
        },
      ],
    }),
  ).toEqual(['서류검토', '직무 적합도 부족'])
})

test('archive rows: without a record of the rejection it reads 불합격 and the reason', () => {
  expect(ending(rejectedAt('none', 'OFFER', { timeline: [] }))).toEqual([
    '불합격',
    '면접 평가 미흡',
  ])
  expect(ending(rejectedAt('unset', 'OFFER', { timeline: undefined }))).toEqual([
    '불합격',
    '면접 평가 미흡',
  ])
  // Only a correction leads into 불합격.
  expect(
    ending(
      rejectedAt('corrected', 'OFFER', {
        rejectionReason: undefined,
        timeline: [
          {
            id: 'c',
            at: '2026-10-01',
            label: '정정',
            fromStage: 'OFFER',
            toStage: 'REJECTED',
            correction: true,
          },
        ],
      }),
    ),
  ).toEqual(['불합격', ''])
})

test('archive rows: a withdrawal or a declined offer reads the current stage and why; anyone else whose process ended the current stage alone', () => {
  const at = (extra: Partial<Applicant>) =>
    ending(person('left', { archivedAt: '2026-10-01', ...extra }))
  expect(at({ stage: 'INTERVIEW', lifecycle: 'WITHDRAWN', lifecycleReason: '타사 입사' })).toEqual([
    '면접',
    '철회 · 타사 입사',
  ])
  expect(
    at({ stage: 'OFFER', lifecycle: 'OFFER_DECLINED', lifecycleReason: '처우 조건 불일치' }),
  ).toEqual(['처우협의', '오퍼 거절 · 처우 조건 불일치'])
  expect(at({ stage: 'INTERVIEW', lifecycle: 'WITHDRAWN' })).toEqual(['면접', '철회'])
  expect(at({ stage: 'HIRED' })).toEqual(['최종합격', ''])
})

test('issue #51 5-5: a talent-pool applicant still in progress has no stage it ended in', () => {
  const pool = (extra: Partial<Applicant>) => ending(person('pool', { talentPool: true, ...extra }))
  expect(pool({ stage: 'DOCUMENT_REVIEW' })).toEqual(['', ''])
  expect(pool({ stage: 'OFFER' })).toEqual(['', ''])
  // On hold is in progress too.
  expect(
    pool({ stage: 'INTERVIEW', lifecycle: 'ON_HOLD', lifecycleReason: '채용 일정 조정' }),
  ).toEqual(['', ''])
  // Ended without being archived: the stage it ended in.
  expect(pool({ stage: 'HIRED' })).toEqual(['최종합격', ''])
  expect(
    pool({ stage: 'INTERVIEW', lifecycle: 'WITHDRAWN', lifecycleReason: '타사 입사' }),
  ).toEqual(['면접', '철회 · 타사 입사'])
  expect(
    ending(rejectedAt('rejected', 'INTERVIEW', { archivedAt: undefined, talentPool: true })),
  ).toEqual(['면접', '면접 평가 미흡'])
})

test('archive rows: the talent pool and the archived-only add up to everyone, and those in recruiting are left out', () => {
  const rows = getArchiveRows([
    rejectedAt('pool', 'INTERVIEW', { talentPool: true, reconnectDate: '2026-10-20' }),
    // In the talent pool without being archived.
    person('pool-open', { talentPool: true }),
    rejectedAt('archived', 'INTERVIEW'),
    // talentPool switched off again.
    rejectedAt('archived-off', 'INTERVIEW', { talentPool: false, reconnectDate: '2026-10-20' }),
    person('open'),
    person('rejected', { stage: 'REJECTED' }),
  ])
  expect(
    rows.map(({ applicant, pool, reconnectDate }) => [applicant.id, pool, reconnectDate]),
  ).toEqual([
    ['pool', true, '2026-10-20'],
    // A day to be contacted again counts only in the talent pool.
    ['archived', false, undefined],
    ['archived-off', false, undefined],
    ['pool-open', true, undefined],
  ])
  const count = (kind: 'all' | 'pool' | 'archived') =>
    filterArchiveRows(rows, { kind, name: '', role: 'ALL', owner: 'ALL' }).length
  expect([count('all'), count('pool'), count('archived')]).toEqual([4, 2, 2])
})

test('archive rows: the earliest day to be contacted again first, then those without one, the most recently archived first', () => {
  const pool = (id: string, reconnectDate: string, extra: Partial<Applicant> = {}) =>
    rejectedAt(id, 'INTERVIEW', { talentPool: true, reconnectDate, ...extra })
  const order = (people: Applicant[]) => getArchiveRows(people).map(({ applicant }) => applicant.id)
  expect(
    order([
      rejectedAt('old', 'INTERVIEW', { archivedAt: '2026-09-01' }),
      pool('later', '2026-11-01'),
      rejectedAt('new', 'INTERVIEW', { archivedAt: '2026-10-05T09:00:00.000Z' }),
      pool('sooner', '2026-10-06'),
      // In the pool without a day: among those without one.
      rejectedAt('pool-undated', 'INTERVIEW', { talentPool: true, archivedAt: '2026-09-15' }),
      person('pool-open', { talentPool: true }),
    ]),
  ).toEqual(['sooner', 'later', 'new', 'pool-undated', 'old', 'pool-open'])
  // The same day and the same archive day: by name, then by ID.
  expect(
    order([
      pool('b', '2026-10-06', { name: '나연우' }),
      pool('a2', '2026-10-06', { name: '가은서' }),
      pool('a1', '2026-10-06', { name: '가은서' }),
    ]),
  ).toEqual(['a1', 'a2', 'b'])
})

test('PR #50 R1, archive rows: once a re-contact is recorded with a next date, the follow-up that contact left is the day to be contacted again', () => {
  const save = (applicant: Applicant, operation: ApplicantOperation) =>
    applyApplicantOperation(applicant, operation, '김하나', TODAY)
  const contact = (
    followUpDate: string,
    status: 'PLANNED' | 'DONE' = 'DONE',
    date = TODAY,
  ): ApplicantOperation => ({
    kind: 'contact',
    channel: '전화',
    content: '안부 확인',
    date,
    status,
    reply: '',
    followUpDate,
  })
  const day = (applicant: Applicant) => getArchiveRows([applicant])[0]!.reconnectDate
  const due = rejectedAt('due', 'INTERVIEW', { talentPool: true, reconnectDate: '2026-10-06' })
  expect(getApplicantWork(due, TODAY)?.target).toBe('연락 기록')
  // Recorded with the next date: the day set for the pool is cleared and the next one is a follow-up of that contact.
  const contacted = save(due, contact('2026-10-09'))
  expect(contacted.reconnectDate).toBe('')
  expect(day(contacted)).toBe('2026-10-09')
  // On that day the archive row opens what the today tab opens.
  expect(getApplicantWork(contacted, '2026-10-09')?.target).toBe('후속 업무 관리')
  // Without a next date nothing is waited for.
  expect(day(save(due, contact('')))).toBeUndefined()
  // The earliest of them, and one that is done no longer counts.
  const twice = save(contacted, contact('2026-10-08'))
  expect(day(twice)).toBe('2026-10-08')
  const sooner = twice.followUps!.find(({ dueDate }) => dueDate === '2026-10-08')!
  expect(day(save(twice, { kind: 'task', ...sooner, done: true }))).toBe('2026-10-09')
  // A follow-up no contact left is not a re-contact, archived or not.
  const filing: ApplicantOperation = {
    kind: 'task',
    label: '서류 보관',
    dueDate: '2026-10-08',
    done: false,
  }
  expect(day(save(save(due, contact('')), filing))).toBeUndefined()
  expect(day(save(person('pool-open', { talentPool: true }), filing))).toBeUndefined()
  // A contact that is only planned leaves the day set for the pool.
  expect(day(save(due, contact('', 'PLANNED', '2026-10-12')))).toBe('2026-10-06')
  // Outside the talent pool there is no such day.
  expect(day({ ...contacted, talentPool: false })).toBeUndefined()
  // It sorts where a day set for the pool would.
  const pool = (id: string, reconnectDate?: string) =>
    rejectedAt(id, 'INTERVIEW', { talentPool: true, reconnectDate })
  expect(
    getArchiveRows([
      pool('none'),
      pool('later', '2026-10-20'),
      contacted,
      pool('sooner', '2026-10-08'),
    ]).map(({ applicant }) => applicant.id),
  ).toEqual(['sooner', 'due', 'later', 'none'])
})

test('archive filter: the segment, a trimmed name whatever its case, the role and the owner narrow together', () => {
  const rows = getArchiveRows([
    rejectedAt('pool', 'INTERVIEW', { name: '강채원', talentPool: true }),
    rejectedAt('archived', 'INTERVIEW', { name: '강동현', owner: '이서준' }),
    rejectedAt('data', 'INTERVIEW', { name: 'Alex Kim', role: '데이터 분석가' }),
  ])
  const ids = (filters: Partial<Parameters<typeof filterArchiveRows>[1]>) =>
    filterArchiveRows(rows, { kind: 'all', name: '', role: 'ALL', owner: 'ALL', ...filters }).map(
      ({ applicant }) => applicant.id,
    )
  // Without a day to be contacted and archived the same day: by name.
  expect(ids({})).toEqual(['archived', 'pool', 'data'])
  expect(ids({ kind: 'pool' })).toEqual(['pool'])
  expect(ids({ kind: 'archived' })).toEqual(['archived', 'data'])
  expect(ids({ name: ' 강 ' })).toEqual(['archived', 'pool'])
  expect(ids({ name: 'aLeX' })).toEqual(['data'])
  expect(ids({ role: '데이터 분석가' })).toEqual(['data'])
  expect(ids({ owner: '이서준' })).toEqual(['archived'])
  expect(ids({ kind: 'pool', owner: '이서준' })).toEqual([])
  expect(ids({ name: '강', owner: '김하나', role: '프론트엔드 개발자', kind: 'pool' })).toEqual([
    'pool',
  ])
})

test('archive rows of the seed: three in the talent pool by the day to be contacted again, then two archived, whatever the seed day is', () => {
  const lines = (today: string) =>
    getArchiveRows(createSeedApplicants(30, today)).map(
      ({ applicant, pool, stage, reason, reconnectDate }) =>
        [
          applicant.name,
          SEED_POSITIONS.find(({ id }) => id === applicant.positionId)!.title,
          stage,
          reason,
          applicant.owner,
          pool ? '인재풀' : '보관',
          reconnectDate ? getDueTag(reconnectDate, today).label : '–',
        ].join(' / '),
    )
  expect(lines('2026-12-24')).toEqual([
    '강채원 / 데이터 분석가 / 면접 / 면접 평가 미흡 / 김하나 / 인재풀 / 1일 지연',
    '장예린 / 백엔드 개발자 / 면접 / 면접 평가 미흡 / 최유진 / 인재풀 / 01.15',
    '강동현 / QA 엔지니어 / 처우협의 / 처우 조건 불일치 / 이서준 / 인재풀 / 02.01',
    '신지훈 / 프론트엔드 개발자 / 서류검토 / 직무 적합도 부족 / 김하나 / 보관 / –',
    '문준영 / 프로덕트 매니저 / 서류검토 / 직무 적합도 부족 / 이서준 / 보관 / –',
  ])
  // Another day moves the dates along: the same people in the same order, 강채원 still a day late.
  const dated = (rows: string[]) => rows.map((row) => row.replace(/\d\d\.\d\d$/, 'MM.DD'))
  for (const today of ['2026-12-31', '2027-03-02'])
    expect(dated(lines(today))).toEqual(dated(lines('2026-12-24')))
})

test('applicants tab filter: my own, urgent, position and name narrow the list together', () => {
  const others = person('others', { owner: '이서준', dueDate: '2026-10-01', name: '박서준' })
  const backend = person('backend', { positionId: 'position-backend' })
  const source = [later, late2, others, backend, dueToday]
  const ids = (filters: Parameters<typeof filterPipelineApplicants>[1], positionId = '') =>
    filterPipelineApplicants(source, filters, positionId, '김하나', TODAY).map(({ id }) => id)

  expect(ids({ name: '', mine: true, urgent: false })).toEqual([
    'late-2',
    'today',
    'later',
    'backend',
  ])
  expect(ids({ name: '', mine: false, urgent: true })).toEqual(['others', 'late-2', 'today'])
  expect(ids({ name: '', mine: true, urgent: false }, 'position-backend')).toEqual(['backend'])
  expect(ids({ name: ' 서준 ', mine: false, urgent: false })).toEqual(['others'])
})

test('list rows: ended applicants appear only when asked for or searched by name', () => {
  const source = [late2, hired]
  expect(getListApplicants(source, { name: '', closed: false })).toEqual([late2])
  expect(getListApplicants(source, { name: '', closed: true })).toEqual(source)
  expect(getListApplicants(source, { name: '민지', closed: false })).toEqual(source)
})

test('issue #51 2: the list and the board show an applicant on hold, and one who withdrew or declined only when asked for or searched by name', () => {
  const held = person('held', { stage: 'INTERVIEW', lifecycle: 'ON_HOLD' })
  const withdrawn = person('withdrawn', { lifecycle: 'WITHDRAWN' })
  const declined = person('declined', { stage: 'OFFER', lifecycle: 'OFFER_DECLINED' })
  // 최종합격 and 불합격 keep everyone on the board, whatever happened since.
  const hiredThenDeclined = person('hired-declined', {
    stage: 'HIRED',
    lifecycle: 'OFFER_DECLINED',
  })
  const rejected = person('rejected', { stage: 'REJECTED' })
  const source = [late2, held, withdrawn, declined, hired, hiredThenDeclined, rejected]
  const ids = (people: Applicant[]) => people.map(({ id }) => id)
  const quiet = { name: '', closed: false }
  expect(ids(getListApplicants(source, quiet))).toEqual(['late-2', 'held'])
  expect(ids(getBoardApplicants(source, quiet))).toEqual([
    'late-2',
    'held',
    'hired',
    'hired-declined',
    'rejected',
  ])
  for (const asked of [
    { name: '', closed: true },
    { name: ' 민지 ', closed: false },
  ]) {
    expect(getListApplicants(source, asked)).toEqual(source)
    expect(getBoardApplicants(source, asked)).toEqual(source)
  }
})

test('an old role link opens the position of that role only when there is exactly one', () => {
  const frontend = SEED_POSITIONS.find(({ role }) => role === '프론트엔드 개발자')!
  expect(getSelectedPositionId({ positionId: '', role: '프론트엔드 개발자' }, SEED_POSITIONS)).toBe(
    frontend.id,
  )
  expect(getSelectedPositionId({ positionId: '', role: 'ALL' }, SEED_POSITIONS)).toBe('')
  expect(
    getSelectedPositionId(
      { positionId: 'position-backend', role: '프론트엔드 개발자' },
      SEED_POSITIONS,
    ),
  ).toBe('position-backend')
  // Two positions of one role: the link cannot choose between them.
  expect(
    getSelectedPositionId({ positionId: '', role: '프론트엔드 개발자' }, [
      ...SEED_POSITIONS,
      { ...frontend, id: 'position-frontend-2' },
    ]),
  ).toBe('')
  expect(getSelectedPositionId({ positionId: '', role: '프론트엔드 개발자' }, [])).toBe('')
})

test('position strip: positions still hiring with their hired count, plus the selected one', () => {
  const open = SEED_POSITIONS.filter(({ status }) => status === 'OPEN')
  const closed = SEED_POSITIONS.find(({ status }) => status !== 'OPEN')!
  const source = [hired, person('hired-2', { stage: 'HIRED' }), late2]

  const strip = getPositionStrip(SEED_POSITIONS, source)
  expect(strip.map(({ id }) => id)).toEqual(open.map(({ id }) => id))
  expect(strip.find(({ id }) => id === 'position-frontend')).toMatchObject({
    hiredCount: 2,
    requiredCount: SEED_POSITIONS.find(({ id }) => id === 'position-frontend')!.requiredCount,
  })
  expect(getPositionStrip(SEED_POSITIONS, source, closed.id).map(({ id }) => id)).toContain(
    closed.id,
  )
})

test('rejection line: the stage the applicant was in, the date and the reason', () => {
  const rejected = person('rejected', {
    stage: 'REJECTED',
    rejectionReason: '자동화 경험 없음',
    timeline: [
      { id: 't1', at: '2026-10-01T09:00:00.000Z', label: '지원 접수', toStage: 'DOCUMENT_REVIEW' },
      {
        id: 't2',
        at: '2026-10-03T09:00:00.000Z',
        label: '서류검토 → 면접',
        fromStage: 'DOCUMENT_REVIEW',
        toStage: 'INTERVIEW',
      },
      {
        id: 't3',
        at: '2026-10-05T09:00:00.000Z',
        label: '면접 → 불합격',
        fromStage: 'INTERVIEW',
        toStage: 'REJECTED',
      },
    ],
  })
  expect(getRejection(rejected)).toEqual({
    stage: 'INTERVIEW',
    at: '2026-10-05T09:00:00.000Z',
    reason: '자동화 경험 없음',
  })
  expect(getRejection(person('no-history', { stage: 'REJECTED' }))).toEqual({
    stage: undefined,
    at: undefined,
    reason: undefined,
  })
})

test('record rows: history, memos and contacts in one list, newest first, the later-written first on a tie', () => {
  const rows = getRecordRows(
    person('records', {
      stage: 'REJECTED',
      timeline: [
        { id: 't1', at: '2026-10-01', label: '지원 · 직접 지원', actor: '김하나' },
        {
          id: 't2',
          at: '2026-10-05T09:00:00.000Z',
          label: '서류검토 → 불합격',
          actor: '이서준',
          rejectionReason: '직무 적합도 부족',
          rejectionMemo: '경력 2년',
          reason: '평가 없이 진행',
        },
      ],
      notes: [
        { id: 'n1', author: '김하나', createdAt: '2026-10-01', text: '이력서 확인 완료' },
        { id: 'n2', author: '박민지', createdAt: '2026-10-05T09:00:00.000Z', text: '결과 안내함' },
      ],
      contacts: [
        {
          id: 'c1',
          channel: '전화',
          content: '일정 안내',
          date: '2026-10-03',
          status: 'DONE',
          reply: '',
          actor: '최유진',
        },
        {
          id: 'c2',
          channel: '이메일',
          content: '결과 통보',
          date: '2026-10-07',
          status: 'PLANNED',
          reply: '확인',
          actor: '김하나',
        },
      ],
    }),
  )
  expect(rows.map(({ id, text, author }) => [id, text, author])).toEqual([
    ['c2', '이메일 · 예정 · 결과 통보 · 응답 확인', '김하나'],
    ['n2', '메모 · 결과 안내함', '박민지'],
    ['t2', '서류검토 → 불합격 · 직무 적합도 부족 · 경력 2년 · 평가 없이 진행', '이서준'],
    ['c1', '전화 · 실행 완료 · 일정 안내 · 응답 대기', '최유진'],
    ['n1', '메모 · 이력서 확인 완료', '김하나'],
    ['t1', '지원 · 직접 지원', '김하나'],
  ])
  expect(getRecordRows(person('empty', { timeline: undefined, notes: undefined }))).toEqual([])
})

test('review 1, record rows: every submitted evaluation is one row that carries it, in place of the history lines of its saves', () => {
  const evaluation = {
    reviewer: '김하나' as const,
    dueDate: '2026-10-01',
    status: 'SUBMITTED' as const,
  }
  const applicant = person('evaluated', {
    stage: 'INTERVIEW',
    timeline: [
      { id: 't1', at: '2026-10-01', label: '지원 · 직접 지원', actor: '김하나' },
      { id: 't2', at: '2026-10-03', label: '서류검토 → 면접', actor: '김하나' },
      { id: 't3', at: '2026-10-05', label: '면접 피드백 작성 · 보류 · 과제 확인', actor: '이서준' },
      {
        id: 't4',
        at: '2026-10-06',
        label: '면접 피드백 수정 · 합격',
        actor: '박민지',
        reason: '과제 통과',
      },
      { id: 't5', at: '2026-10-06', label: '면접 피드백 작성 · 합격', actor: '최유진' },
    ],
    evaluations: [
      // Seeded: no history line was written for it. It was passed on the day of the move, so it sits under the move.
      { ...evaluation, id: 'screen', type: 'SCREEN', submittedAt: '2026-10-03', result: 'PASS' },
      // Written, then corrected: the line of the correction is this row, and the line of the first save is no row of its own.
      {
        ...evaluation,
        id: 'first',
        type: 'INTERVIEW',
        reviewer: '박민지',
        submittedAt: '2026-10-06',
        result: 'PASS',
        revisions: [
          {
            reviewer: '이서준',
            result: 'HOLD',
            nextCheck: '과제 확인',
            submittedAt: '2026-10-05',
            reason: '과제 통과',
          },
        ],
      },
      // A second round written the same day with the same result: each evaluation takes one line.
      {
        ...evaluation,
        id: 'second',
        type: 'INTERVIEW',
        round: 2,
        reviewer: '최유진',
        submittedAt: '2026-10-06',
        result: 'PASS',
      },
      { ...evaluation, id: 'pending', type: 'INTERVIEW', round: 3, status: 'PENDING' },
    ],
  })
  const rows = getRecordRows(applicant)
  expect(
    rows.map(({ id, text, author, evaluation }) => [id, text, author, evaluation?.id]),
  ).toEqual([
    ['second', '면접 2회차 · 합격', '최유진', 'second'],
    ['first', '면접 1회차 · 합격', '박민지', 'first'],
    ['t2', '서류검토 → 면접', '김하나', undefined],
    ['screen', '서류검토 · 합격', '김하나', 'screen'],
    ['t1', '지원 · 직접 지원', '김하나', undefined],
  ])
  expect(rows.map(({ at }) => at)).toEqual([
    '2026-10-06',
    '2026-10-06',
    '2026-10-03',
    '2026-10-03',
    '2026-10-01',
  ])
})

test('review 2, record rows: an evaluation stays one row however often it is corrected, and no save of it is a row of its own', () => {
  const pending = { status: 'PENDING' as const, reviewer: '김하나' as const, dueDate: '2026-10-08' }
  const applied = { id: 't1', at: '2026-10-01', label: '지원 · 직접 지원', actor: '김하나' as const }
  const save = (
    applicant: Applicant,
    id: string,
    at: string,
    values: Pick<SubmitApplicantFeedbackRequest, 'result' | 'nextCheck' | 'correctionReason'>,
  ) =>
    submitApplicantEvaluation(applicant, id, { reviewer: '김하나', judgements: [], ...values }, at)
  const rows = (applicant: Applicant) =>
    getRecordRows(applicant).map(({ at, text, evaluation }) => [
      at,
      text,
      evaluation?.revisions?.length,
    ])

  // One evaluation, written and then corrected twice: the list is as long after each save.
  let one = person('corrected', {
    timeline: [applied],
    evaluations: [{ ...pending, id: 'screen', type: 'SCREEN' }],
  })
  one = save(one, 'screen', '2026-10-05', { result: 'HOLD', nextCheck: '과제 확인' })
  expect(rows(one)).toEqual([
    ['2026-10-05', '서류검토 · 보류', undefined],
    ['2026-10-01', '지원 · 직접 지원', undefined],
  ])
  one = save(one, 'screen', '2026-10-06', { result: 'PASS', correctionReason: '과제 통과' })
  expect(rows(one)).toEqual([
    ['2026-10-06', '서류검토 · 합격', 1],
    ['2026-10-01', '지원 · 직접 지원', undefined],
  ])
  // The second correction says the same as the first, the same day.
  one = save(one, 'screen', '2026-10-06', { result: 'PASS', correctionReason: '과제 통과' })
  expect(rows(one)).toEqual([
    ['2026-10-06', '서류검토 · 합격', 2],
    ['2026-10-01', '지원 · 직접 지원', undefined],
  ])
  // What it said before each correction is read inside the row.
  expect(
    getRecordRows(one)[0]!.evaluation!.revisions!.map(({ result, nextCheck, reason }) => [
      result,
      nextCheck,
      reason,
    ]),
  ).toEqual([
    ['HOLD', '과제 확인', '과제 통과'],
    ['PASS', undefined, '과제 통과'],
  ])

  // Two interview rounds written the same day with the same result, each corrected once: two rows, and the line of a memo between the saves stays.
  const rounds = (firstReason: string, secondReason: string) => {
    let two = person('rounds', {
      stage: 'INTERVIEW',
      timeline: [applied],
      evaluations: [
        { ...pending, id: 'first', type: 'INTERVIEW', round: 1 },
        { ...pending, id: 'second', type: 'INTERVIEW', round: 2 },
      ],
    })
    two = save(two, 'first', '2026-10-06', { result: 'PASS' })
    two = save(two, 'second', '2026-10-06', { result: 'PASS' })
    two = {
      ...two,
      timeline: [...two.timeline!, { id: 'work', at: '2026-10-06', label: '담당자·업무 변경' }],
    }
    // The second round is corrected before the first.
    two = save(two, 'second', '2026-10-06', { result: 'PASS', correctionReason: secondReason })
    return save(two, 'first', '2026-10-06', { result: 'PASS', correctionReason: firstReason })
  }
  expect(rows(rounds('1회차 근거 보완', '2회차 근거 보완'))).toEqual([
    // Corrected last, so first.
    ['2026-10-06', '면접 1회차 · 합격', 1],
    ['2026-10-06', '면접 2회차 · 합격', 1],
    ['2026-10-06', '담당자·업무 변경', undefined],
    ['2026-10-01', '지원 · 직접 지원', undefined],
  ])
  // Corrected with the same words the same day: each line names the evaluation it saved, so the rows are in the same order.
  expect(rows(rounds('근거 보완', '근거 보완'))).toEqual([
    ['2026-10-06', '면접 1회차 · 합격', 1],
    ['2026-10-06', '면접 2회차 · 합격', 1],
    ['2026-10-06', '담당자·업무 변경', undefined],
    ['2026-10-01', '지원 · 직접 지원', undefined],
  ])
})

test('review 3, record rows: an evaluation takes the lines its own saves wrote, so its row is where its last save is, whatever another round saved the same day', () => {
  const day = '2026-10-06'
  const pending = { status: 'PENDING' as const, reviewer: '김하나' as const, dueDate: '2026-10-08' }
  const applied = { id: 't1', at: '2026-10-01', label: '지원 · 직접 지원', actor: '김하나' as const }
  const save = (
    applicant: Applicant,
    id: string,
    values: Pick<SubmitApplicantFeedbackRequest, 'result' | 'nextCheck' | 'correctionReason'>,
  ) =>
    submitApplicantEvaluation(applicant, id, { reviewer: '김하나', judgements: [], ...values }, day)
  // A line of something else, written between two saves.
  const noted = (applicant: Applicant): Applicant => ({
    ...applicant,
    timeline: [
      ...applicant.timeline!,
      { id: `work-${applicant.timeline!.length}`, at: day, label: '담당자·업무 변경' },
    ],
  })
  const rows = (applicant: Applicant) =>
    getRecordRows(applicant).map(({ text, evaluation }) => [text, evaluation?.revisions?.length])
  const written = () => {
    const two = person('rounds', {
      stage: 'INTERVIEW',
      timeline: [applied],
      evaluations: [
        { ...pending, id: 'first', type: 'INTERVIEW', round: 1 },
        { ...pending, id: 'second', type: 'INTERVIEW', round: 2 },
      ],
    })
    return save(save(two, 'first', { result: 'PASS' }), 'second', {
      result: 'HOLD',
      nextCheck: '과제 확인',
    })
  }

  // The second round's earlier correction says what the first round's last one will say, for the same reason, the same day; the work changed between the two rounds' last saves.
  let crossed = save(written(), 'second', { result: 'PASS', correctionReason: '근거 보완' })
  crossed = save(crossed, 'second', { result: 'FAIL', correctionReason: '재검토' })
  crossed = save(noted(crossed), 'first', { result: 'PASS', correctionReason: '근거 보완' })
  expect(rows(crossed)).toEqual([
    ['면접 1회차 · 합격', 1],
    ['담당자·업무 변경', undefined],
    ['면접 2회차 · 불합격', 2],
    ['지원 · 직접 지원', undefined],
  ])

  // Both rounds corrected the same day to the same result and thing to check, for the same reason.
  const alike = { result: 'HOLD', nextCheck: '레퍼런스 확인', correctionReason: '근거 보완' } as const
  const same = save(noted(save(written(), 'second', alike)), 'first', alike)
  expect(rows(same)).toEqual([
    ['면접 1회차 · 보류', 1],
    ['담당자·업무 변경', undefined],
    ['면접 2회차 · 보류', 1],
    ['지원 · 직접 지원', undefined],
  ])

  // In the app every line carries the moment it was written, a save's too (its evaluation keeps the day): the rows of one day are in the order things happened, whatever is between them.
  const moment = (time: string) => `${day}T${time}:00`
  const saveAt = (
    applicant: Applicant,
    time: string,
    id: string,
    values: Parameters<typeof save>[2],
  ) =>
    submitApplicantEvaluation(
      applicant,
      id,
      { reviewer: '김하나', judgements: [], ...values },
      moment(time),
    )
  let live = person('rounds', {
    stage: 'INTERVIEW',
    timeline: [applied, { id: 'plan', at: moment('09:00'), label: '면접 준비 요청' }],
    notes: [{ id: 'note', author: '김하나', createdAt: moment('09:20'), text: '과제 확인함' }],
    evaluations: [
      { ...pending, id: 'first', type: 'INTERVIEW', round: 1 },
      { ...pending, id: 'second', type: 'INTERVIEW', round: 2 },
    ],
  })
  live = saveAt(live, '09:10', 'second', { result: 'HOLD', nextCheck: '과제 확인' })
  live = saveAt(live, '09:30', 'second', { result: 'PASS', correctionReason: '근거 보완' })
  live = {
    ...live,
    timeline: [...live.timeline!, { id: 'work', at: moment('09:40'), label: '담당자·업무 변경' }],
  }
  live = saveAt(live, '09:50', 'first', { result: 'PASS' })
  expect(getRecordRows(live).map(({ at, text }) => [at, text])).toEqual([
    [moment('09:50'), '면접 1회차 · 합격'],
    [moment('09:40'), '담당자·업무 변경'],
    [moment('09:30'), '면접 2회차 · 합격'],
    [moment('09:20'), '메모 · 과제 확인함'],
    [moment('09:00'), '면접 준비 요청'],
    ['2026-10-01', '지원 · 직접 지원'],
  ])
  expect(live.evaluations!.map(({ submittedAt }) => submittedAt)).toEqual([day, day])

  // That is known from the line itself: a save names its evaluation on the line it writes.
  expect(crossed.timeline!.map(({ evaluationId }) => evaluationId)).toEqual([
    undefined,
    'first',
    'second',
    'second',
    'second',
    undefined,
    'first',
  ])

  // Lines that name no evaluation (written before a save did) are still told by what they say: every evaluation is one row and no save or other record is lost, and only where two such lines say the same is the place of the two rows not known.
  const unnamed = (applicant: Applicant): Applicant => ({
    ...applicant,
    timeline: applicant.timeline!.map(({ id, at, label, actor, reason }) => ({
      id,
      at,
      label,
      actor,
      reason,
    })),
  })
  for (const [applicant, expected] of [
    [crossed, rows(crossed)],
    [same, rows(same)],
  ] as const)
    expect(rows(unnamed(applicant)).map(String).sort()).toEqual(expected.map(String).sort())
  // Lines of both kinds that say the same of the same day, one round corrected before the lines named their evaluation and the other after: the named line is its evaluation's alone, the save that has it takes no other, and the unnamed line of that evaluation's first save is still no row.
  const pass = { result: 'PASS', correctionReason: '근거 보완' } as const
  const mixed = (before: string, after: string) =>
    rows(save(noted(unnamed(save(noted(written()), before, pass))), after, pass))
  expect(mixed('second', 'first')).toEqual([
    ['면접 1회차 · 합격', 1],
    ['담당자·업무 변경', undefined],
    ['면접 2회차 · 합격', 1],
    ['담당자·업무 변경', undefined],
    ['지원 · 직접 지원', undefined],
  ])
  expect(mixed('first', 'second')).toEqual([
    ['면접 2회차 · 합격', 1],
    ['담당자·업무 변경', undefined],
    ['면접 1회차 · 합격', 1],
    ['담당자·업무 변경', undefined],
    ['지원 · 직접 지원', undefined],
  ])
})

const record = (applicant: Applicant) =>
  getRecordRows(applicant).map(({ at, text, author }) => [at, text, author])

test('review 1, record rows: an interview, an offer, a start plan or a follow-up the block does not show is one row, in the words its list had', () => {
  // Seeded: none of these was written in the history.
  const schedule = {
    date: '2026-10-05',
    startTime: '10:00',
    endTime: '11:00',
    format: 'VIDEO' as const,
    location: 'https://example.com/meet/1',
    interviewer: '이서준',
  }
  const held = { ...schedule, status: 'COMPLETED' as const, active: false }
  const offer = {
    conditions: '연봉 6,000만 원',
    proposedAt: '2026-10-06',
    responseDueDate: '2026-10-13',
    status: 'ACCEPTED' as const,
    reason: '',
  }
  const employment = { plannedStartDate: '2026-11-02', actualStartDate: '' }
  const interviewRow = [
    '2026-10-05',
    '이전 면접 일정: 1회차 · 2026.10.05 10:00–11:00 · 화상 면접 · 이서준 · 실시',
    undefined,
  ]
  const shown = (applicant: Applicant) =>
    getStageBlock(applicant, false, TODAY).rows.map(({ label }) => label)

  // 면접: the block has the interview.
  const interviewing = person('seed-interview', { stage: 'INTERVIEW', schedule })
  expect(shown(interviewing)).toEqual(['일시', '방식', '면접관'])
  expect(record(interviewing)).toEqual([])
  // 처우협의: the block has the offer, so the interview is a row.
  const offered = person('seed-offer', {
    stage: 'OFFER',
    schedule: held,
    offer: { ...offer, status: 'SENT' },
  })
  expect(shown(offered)).toEqual(['제안', '회신 기한', '응답'])
  expect(record(offered)).toEqual([interviewRow])
  // 최종합격: the block has the start dates, so the offer is a row too.
  const hired = person('seed-hired', { stage: 'HIRED', schedule: held, offer, employment })
  expect(shown(hired)).toEqual(['입사 예정일'])
  expect(record(hired)).toEqual([
    ['2026-10-06', '오퍼: 연봉 6,000만 원 · 지원자 수락 · 응답 기한 2026.10.13', undefined],
    interviewRow,
  ])
  // Ended: the block has none of them. Each one, and each earlier one it replaced, is a row; so is a follow-up that is over.
  const ended = person('seed-ended', {
    stage: 'REJECTED',
    schedule: {
      ...schedule,
      date: '2026-10-08',
      round: 2,
      format: 'ONSITE',
      location: '본사 3층',
      interviewer: '박민지',
      status: 'NO_SHOW',
      active: false,
      history: [held],
    },
    offer: {
      ...offer,
      status: 'DECLINED',
      reason: '연봉 불일치',
      active: false,
      history: [
        {
          ...offer,
          conditions: '연봉 5,500만 원',
          proposedAt: '2026-10-04',
          responseDueDate: '2026-10-10',
          status: 'SENT',
        },
      ],
    },
    employment: {
      plannedStartDate: '2026-11-09',
      actualStartDate: '',
      active: false,
      history: [{ ...employment, actualStartDate: '2026-11-03' }],
    },
    followUps: [
      { id: 'task-1', label: '서류 보관', dueDate: '2026-10-09', done: true },
      { id: 'result-1', label: '결과 통보', dueDate: '2026-10-10', done: false, active: false },
      { id: 'task-2', label: '안내 메일', dueDate: '2026-10-12', done: false },
    ],
  })
  const block = getStageBlock(ended, false, TODAY)
  expect(block.rows).toEqual([])
  // A follow-up still open stays in the block.
  expect(block.tasks).toEqual(['안내 메일 · 2026.10.12'])
  expect(record(ended)).toEqual([
    ['2026-11-09', '종료된 입사 계획 2026.11.09 · 실제 미입사', undefined],
    ['2026-11-02', '이전 입사 계획 2026.11.02 · 실제 2026.11.03', undefined],
    ['2026-10-10', '결과 통보 · 2026.10.10 · 종료된 업무 이력', undefined],
    ['2026-10-09', '서류 보관 · 2026.10.09 · 완료', undefined],
    [
      '2026-10-08',
      '이전 면접 일정: 2회차 · 2026.10.08 10:00–11:00 · 대면 면접 · 박민지 · 노쇼',
      undefined,
    ],
    [
      '2026-10-06',
      '종료된 오퍼 이력: 연봉 6,000만 원 · 지원자 거절 · 응답 기한 2026.10.13 · 연봉 불일치',
      undefined,
    ],
    [
      '2026-10-05',
      '일정 이력: 1회차 · 2026.10.05 10:00–11:00 · 화상 면접 · 이서준 · 실시',
      undefined,
    ],
    ['2026-10-04', '이전 오퍼: 연봉 5,500만 원 · 제안 완료 · 응답 기한 2026.10.10', undefined],
  ])
  // Row keys are the id and the date.
  const keys = getRecordRows(ended).map(({ id, at }) => `${id}:${at}`)
  expect(new Set(keys).size).toBe(keys.length)
})

test('review 1, record rows: what was saved in the app is read on the history line of that save, which also carries what the line left out', () => {
  const positions = [{ ...SEED_POSITIONS[0]!, id: 'position-frontend', assignment: '과제 A' }]
  const save = (applicant: Applicant, operation: ApplicantOperation, at: string) =>
    applyApplicantOperation(applicant, operation, '김하나', at, positions)
  // Seeded at 면접 with an interview nobody wrote in the history, then worked on in the app up to 최종합격.
  let applicant = person('edited', {
    stage: 'INTERVIEW',
    timeline: [{ id: 't1', at: '2026-10-01', label: '지원 · 직접 지원', actor: '김하나' }],
    schedule: {
      date: '2026-10-05',
      startTime: '10:00',
      endTime: '11:00',
      format: 'VIDEO',
      interviewer: '이서준',
    },
  })
  applicant = save(
    applicant,
    { kind: 'assignment', assignment: '과제 A', dueDate: '2026-10-04', submitted: false },
    '2026-10-02',
  )
  applicant = save(
    applicant,
    { kind: 'assignment', assignment: '과제 A', dueDate: '2026-10-04', submitted: true },
    '2026-10-04',
  )
  applicant = save(
    applicant,
    {
      kind: 'schedule',
      schedule: {
        date: '2026-10-08',
        startTime: '14:00',
        endTime: '15:00',
        format: 'ONSITE',
        location: '본사 3층',
        interviewer: '박민지',
        status: 'CONFIRMED',
      },
    },
    '2026-10-06',
  )
  applicant = save(
    applicant,
    { kind: 'schedule', schedule: { ...applicant.schedule!, status: 'COMPLETED' } },
    '2026-10-08',
  )
  applicant = applyStageTransition(applicant, 'OFFER', '2026-10-09', { actor: '김하나' })
  const terms = { proposedAt: '2026-10-09', responseDueDate: '2026-10-16' }
  applicant = save(
    applicant,
    { kind: 'offer', ...terms, conditions: ' 연봉 6,000만 원 ', status: 'SENT', reason: '' },
    '2026-10-09',
  )
  applicant = save(
    applicant,
    {
      kind: 'offer',
      ...terms,
      conditions: '연봉 6,200만 원',
      status: 'ACCEPTED',
      reason: '사이닝 보너스 합의',
    },
    '2026-10-12',
  )
  applicant = applyStageTransition(applicant, 'HIRED', '2026-10-12', { actor: '김하나' })
  applicant = save(
    applicant,
    { kind: 'employment', plannedStartDate: '2026-11-02', actualStartDate: '' },
    '2026-10-13',
  )
  applicant = save(
    applicant,
    { kind: 'employment', plannedStartDate: '2026-11-09', actualStartDate: '' },
    '2026-10-14',
  )
  const task = (label: string) => applicant.followUps!.find((item) => item.label === label)!
  applicant = save(applicant, { kind: 'task', ...task('결과 통보'), done: true }, '2026-10-14')
  applicant = save(
    applicant,
    { kind: 'task', label: '서류 보관', dueDate: '2026-10-20', done: false },
    '2026-10-14',
  )
  applicant = save(applicant, { kind: 'task', ...task('서류 보관'), done: true }, '2026-10-15')

  expect(getStageBlock(applicant, true, '2026-10-15')).toMatchObject({
    rows: [{ label: '입사 예정일', value: '2026.11.09' }],
    tasks: ['입사 인계 · 2026.10.12'],
  })
  const rows = record(applicant)
  expect(rows).toEqual([
    ['2026-10-15', '후속 업무 완료 · 서류 보관 · 2026.10.20', '김하나'],
    ['2026-10-14', '후속 업무 등록 · 서류 보관', '김하나'],
    ['2026-10-14', '후속 업무 완료 · 결과 통보 · 2026.10.12', '김하나'],
    ['2026-10-14', '입사 예정 2026.11.09 · 실제 미입사', '김하나'],
    ['2026-10-13', '입사 예정 2026.11.02 · 실제 미입사', '김하나'],
    ['2026-10-12', '처우협의 → 최종합격', '김하나'],
    [
      '2026-10-12',
      '오퍼 지원자 수락 · 연봉 6,200만 원 · 응답 기한 2026.10.16 · 사이닝 보너스 합의',
      '김하나',
    ],
    ['2026-10-09', '오퍼 제안 완료 · 연봉 6,000만 원 · 응답 기한 2026.10.16', '김하나'],
    ['2026-10-09', '면접 → 처우협의', '김하나'],
    ['2026-10-08', '면접 1회차 일정 실시 · 2026.10.08 14:00–15:00 · 대면 면접 · 박민지', '김하나'],
    ['2026-10-06', '면접 1회차 일정 확정 · 2026.10.08 14:00–15:00 · 대면 면접 · 박민지', '김하나'],
    // The seeded interview the first save replaced: no line was written for it.
    [
      '2026-10-05',
      '일정 이력: 1회차 · 2026.10.05 10:00–11:00 · 화상 면접 · 이서준 · 예정',
      undefined,
    ],
    // The line of the submitted assignment has its name, its due date and that it is done.
    ['2026-10-04', '과제 제출 확인 · 과제 A · 기한 2026.10.04', '김하나'],
    ['2026-10-02', '과제 안내·기한 등록 · 과제 A · 기한 2026.10.04', '김하나'],
    ['2026-10-01', '지원 · 직접 지원', '김하나'],
  ])

  // Ended from there: the lines of the plan and the offer the end closed say so in the words their lists had, and the follow-up it closed is a row.
  const ended = save(
    applicant,
    { kind: 'lifecycle', status: 'WITHDRAWN', reason: '개인 사정' },
    '2026-10-16',
  )
  expect(getStageBlock(ended, true, '2026-10-16')).toMatchObject({
    rows: [],
    tasks: ['종료 확인 통보 · 2026.10.16'],
  })
  expect(record(ended)).toEqual([
    ['2026-10-16', expect.stringMatching(/^지원 상태 철회/), '김하나'],
    ...rows.slice(0, 3),
    ['2026-10-14', '종료된 입사 계획 2026.11.09 · 실제 미입사', '김하나'],
    ...rows.slice(4, 6),
    [
      '2026-10-12',
      '종료된 오퍼 이력: 연봉 6,200만 원 · 지원자 수락 · 응답 기한 2026.10.16 · 사이닝 보너스 합의',
      '김하나',
    ],
    // Without a line of its own it sits under the history of its day.
    ['2026-10-12', '입사 인계 · 2026.10.12 · 종료된 업무 이력', undefined],
    ...rows.slice(7),
  ])

  // An offer the applicant declined reads the same either way: by the offer form on the line of that save, with the reason once; by 지원 상태 관리, which writes no offer line, as a row.
  const sent = save(
    person('declined', { stage: 'OFFER', timeline: [] }),
    { kind: 'offer', ...terms, conditions: '연봉 5,000만 원', status: 'SENT', reason: '' },
    '2026-10-09',
  )
  expect(
    record(
      save(
        sent,
        { kind: 'offer', ...sent.offer!, status: 'DECLINED', reason: '연봉 불일치' },
        '2026-10-11',
      ),
    ).map(([, text]) => text),
  ).toEqual([
    '종료된 오퍼 이력: 연봉 5,000만 원 · 지원자 거절 · 응답 기한 2026.10.16 · 연봉 불일치',
    '오퍼 제안 완료 · 연봉 5,000만 원 · 응답 기한 2026.10.16',
  ])
  expect(
    record(
      save(
        sent,
        { kind: 'lifecycle', status: 'OFFER_DECLINED', reason: '타사 합격' },
        '2026-10-11',
      ),
    ).map(([, text]) => text),
  ).toEqual([
    expect.stringMatching(/^지원 상태 오퍼 거절/),
    '오퍼 제안 완료 · 연봉 5,000만 원 · 응답 기한 2026.10.16',
    '종료된 오퍼 이력: 연봉 5,000만 원 · 지원자 거절 · 응답 기한 2026.10.16 · 타사 합격',
  ])
})

test('review 2, record rows: the line of a save keeps its own words while the block shows that interview or offer, and says the rest once the block no longer does', () => {
  const save = (applicant: Applicant, operation: ApplicantOperation, at: string) =>
    applyApplicantOperation(applicant, operation, '김하나', at, SEED_POSITIONS)
  const block = (applicant: Applicant) =>
    getStageBlock(applicant, false, TODAY).rows.map(({ label, value }) => `${label} ${value}`)
  const interview = {
    date: '2026-10-08',
    startTime: '14:00',
    endTime: '15:00',
    format: 'ONSITE' as const,
    location: '본사 3층',
    interviewer: '박민지',
    status: 'CONFIRMED' as const,
  }
  let applicant = person('shown', { stage: 'INTERVIEW', timeline: [] })
  applicant = save(applicant, { kind: 'schedule', schedule: interview }, '2026-10-06')
  // The block has how and with whom, so the line is what the save wrote.
  expect(block(applicant)).toEqual([
    '일시 2026.10.08 14:00–15:00 · 확정',
    '방식 대면 · 본사 3층',
    '면접관 박민지',
  ])
  expect(record(applicant)).toEqual([
    ['2026-10-06', '면접 1회차 일정 확정 · 2026.10.08 14:00–15:00', '김하나'],
  ])
  // Changed: the block shows the new one, and only the line of the one it replaced says the rest.
  applicant = save(
    applicant,
    {
      kind: 'schedule',
      schedule: { ...interview, date: '2026-10-09', format: 'VIDEO', interviewer: '이서준' },
    },
    '2026-10-07',
  )
  expect(block(applicant)).toContain('면접관 이서준')
  expect(record(applicant)).toEqual([
    ['2026-10-07', '면접 1회차 일정 확정 · 2026.10.09 14:00–15:00', '김하나'],
    ['2026-10-06', '면접 1회차 일정 확정 · 2026.10.08 14:00–15:00 · 대면 면접 · 박민지', '김하나'],
  ])
  // Moved on: the block shows the offer, so the line of the last interview says the rest too.
  applicant = applyStageTransition(applicant, 'OFFER', '2026-10-09', { actor: '김하나' })
  const terms = { proposedAt: '2026-10-09', responseDueDate: '2026-10-16' }
  applicant = save(
    applicant,
    { kind: 'offer', ...terms, conditions: '연봉 6,000만 원', status: 'SENT', reason: '' },
    '2026-10-09',
  )
  expect(block(applicant)).toEqual(['제안 연봉 6,000만 원', '회신 기한 2026.10.16', '응답 제안 완료'])
  const offered = record(applicant)
  expect(offered.slice(0, 3)).toEqual([
    // The block has the reply deadline: the line is what the save wrote.
    ['2026-10-09', '오퍼 제안 완료 · 연봉 6,000만 원 · ', '김하나'],
    ['2026-10-09', '면접 → 처우협의', '김하나'],
    ['2026-10-07', '면접 1회차 일정 확정 · 2026.10.09 14:00–15:00 · 화상 면접 · 이서준', '김하나'],
  ])
  // Replaced: the same for the offer.
  applicant = save(
    applicant,
    { kind: 'offer', ...terms, conditions: '연봉 6,200만 원', status: 'ACCEPTED', reason: '합의' },
    '2026-10-12',
  )
  expect(block(applicant)).toContain('제안 연봉 6,200만 원')
  expect(record(applicant).slice(0, 2)).toEqual([
    ['2026-10-12', '오퍼 지원자 수락 · 연봉 6,200만 원 · 합의', '김하나'],
    ['2026-10-09', '오퍼 제안 완료 · 연봉 6,000만 원 · 응답 기한 2026.10.16', '김하나'],
  ])
  // 최종합격: the block shows the start date, and the line of the last offer says its deadline.
  applicant = applyStageTransition(applicant, 'HIRED', '2026-10-12', { actor: '김하나' })
  expect(record(applicant)[1]).toEqual([
    '2026-10-12',
    '오퍼 지원자 수락 · 연봉 6,200만 원 · 응답 기한 2026.10.16 · 합의',
    '김하나',
  ])
  // No line was added or lost on the way.
  expect(record(applicant)).toHaveLength(offered.length + 2)
})

test('issue #51 6-4: a contact is one row, where its last save is; one no line was written for is a row too', () => {
  const save = (applicant: Applicant, operation: ApplicantOperation, at: string) =>
    applyApplicantOperation(applicant, operation, '김하나', at, SEED_POSITIONS)
  const applied = {
    id: 't1',
    at: '2026-10-01',
    label: '지원 · 직접 지원',
    actor: '김하나' as const,
  }
  const call = {
    kind: 'contact' as const,
    channel: '전화',
    content: '면접 일정 안내',
    date: '2026-10-05',
    status: 'DONE' as const,
    reply: '10일 오후 가능',
    followUpDate: '',
  }
  const said = '전화 · 실행 완료 · 면접 일정 안내 · 응답 10일 오후 가능'
  // Saved once: the line the save wrote and the contact say the same thing, so they are one row.
  let applicant = save(person('contact', { timeline: [applied] }), call, '2026-10-05T02:00:00.000Z')
  expect(record(applicant)).toEqual([
    ['2026-10-05T02:00:00.000Z', said, '김하나'],
    ['2026-10-01', '지원 · 직접 지원', '김하나'],
  ])
  // Saved again with nothing new to say (a day to call again): still one row, where the last save is.
  const { id } = applicant.contacts![0]!
  applicant = save(
    applicant,
    { ...call, id, followUpDate: '2026-10-12' },
    '2026-10-06T02:00:00.000Z',
  )
  expect(applicant.timeline).toHaveLength(3)
  expect(record(applicant)).toEqual([
    ['2026-10-06T02:00:00.000Z', said, '김하나'],
    ['2026-10-01', '지원 · 직접 지원', '김하나'],
  ])
  // The row is the contact's own.
  expect(getRecordRows(applicant)[0]!.id).toBe(id)

  // Planned, then done: the contact is the row of its last save, and what the earlier save said stays as it was written.
  let planned = save(
    person('planned', { timeline: [applied] }),
    { ...call, status: 'PLANNED', date: '2026-10-08', reply: '' },
    '2026-10-05T02:00:00.000Z',
  )
  expect(record(planned)[0]).toEqual([
    '2026-10-05T02:00:00.000Z',
    '전화 · 예정 · 면접 일정 안내 · 응답 대기',
    '김하나',
  ])
  planned = save(
    planned,
    { ...call, id: planned.contacts![0]!.id, date: '2026-10-08' },
    '2026-10-08T05:00:00.000Z',
  )
  expect(record(planned)).toEqual([
    ['2026-10-08T05:00:00.000Z', said, '김하나'],
    ['2026-10-05T02:00:00.000Z', '수동 연락 예정 · 전화 · 면접 일정 안내 · 응답: ', '김하나'],
    ['2026-10-01', '지원 · 직접 지원', '김하나'],
  ])

  // Two contacts that say the same are two rows, each on its own save.
  const missed = { ...call, reply: '부재중' }
  let twice = save(person('twice', { timeline: [applied] }), missed, '2026-10-05T02:00:00.000Z')
  twice = save(twice, { ...missed, date: '2026-10-06' }, '2026-10-06T02:00:00.000Z')
  expect(record(twice).map(([at, text]) => [at, text])).toEqual([
    ['2026-10-06T02:00:00.000Z', '전화 · 실행 완료 · 면접 일정 안내 · 응답 부재중'],
    ['2026-10-05T02:00:00.000Z', '전화 · 실행 완료 · 면접 일정 안내 · 응답 부재중'],
    ['2026-10-01', '지원 · 직접 지원'],
  ])
  expect(new Set(getRecordRows(twice).map(({ id, at }) => `${id}:${at}`)).size).toBe(3)

  // Stored without a line (seeded): one row, on the day of the contact.
  expect(
    record(
      person('seeded', {
        timeline: [applied],
        contacts: [
          {
            id: 'c1',
            channel: '이메일',
            content: '서류 접수 안내',
            date: '2026-10-02',
            status: 'DONE',
            reply: '',
            actor: '최유진',
          },
        ],
      }),
    ),
  ).toEqual([
    ['2026-10-02', '이메일 · 실행 완료 · 서류 접수 안내 · 응답 대기', '최유진'],
    ['2026-10-01', '지원 · 직접 지원', '김하나'],
  ])
})

test('issue #51 6-5: the days a save wrote on its line read YYYY.MM.DD in 기록, what someone typed stays as typed, and the stored line is not changed', () => {
  const positions = [{ ...SEED_POSITIONS[0]!, id: 'position-frontend', assignment: '과제 A' }]
  const save = (applicant: Applicant, operation: ApplicantOperation, at: string) =>
    applyApplicantOperation(applicant, operation, '김하나', at, positions)
  const interview = {
    date: '2026-10-08',
    startTime: '14:00',
    endTime: '15:00',
    format: 'ONSITE' as const,
    interviewer: '박민지',
    status: 'CONFIRMED' as const,
  }
  let applicant = person('days', { stage: 'INTERVIEW', timeline: [] })
  applicant = save(
    applicant,
    { kind: 'assignment', assignment: '과제 A', dueDate: '2026-10-04', submitted: false },
    '2026-10-02',
  )
  applicant = save(applicant, { kind: 'schedule', schedule: interview }, '2026-10-03')
  applicant = save(
    applicant,
    { kind: 'schedule', schedule: { ...interview, date: '2026-10-09' } },
    '2026-10-04',
  )
  applicant = applyStageTransition(applicant, 'OFFER', '2026-10-09', { actor: '김하나' })
  const terms = { proposedAt: '2026-10-09', responseDueDate: '2026-10-16' }
  applicant = save(
    applicant,
    { kind: 'offer', ...terms, conditions: '연봉 6,000만 원', status: 'SENT', reason: '' },
    '2026-10-09',
  )
  applicant = save(
    applicant,
    {
      kind: 'offer',
      ...terms,
      conditions: '연봉 6,000만 원',
      status: 'ACCEPTED',
      reason: '2026-10-12 통화로 수락',
    },
    '2026-10-12',
  )
  applicant = applyStageTransition(applicant, 'HIRED', '2026-10-12', { actor: '김하나' })
  applicant = save(
    applicant,
    { kind: 'employment', plannedStartDate: '2026-11-02', actualStartDate: '' },
    '2026-10-13',
  )
  applicant = save(
    applicant,
    { kind: 'employment', plannedStartDate: '2026-11-09', actualStartDate: '' },
    '2026-10-14',
  )
  applicant = save(
    applicant,
    {
      kind: 'work',
      owner: '김하나',
      dueDate: '',
      nextAction: '',
      note: '2026-11-09 입사 확인 예정',
    },
    '2026-10-15',
  )
  // What is stored keeps the days as the saves wrote them.
  const stored = applicant.timeline!.map(({ label }) => label)
  expect(stored).toEqual([
    '과제 안내·기한 등록 · 과제 A · 기한 2026-10-04',
    '면접 1회차 일정 확정 · 2026-10-08 14:00–15:00',
    '면접 1회차 일정 확정 · 2026-10-09 14:00–15:00',
    '면접 → 처우협의',
    '오퍼 제안 완료 · 연봉 6,000만 원 · ',
    '오퍼 지원자 수락 · 연봉 6,000만 원 · 2026-10-12 통화로 수락',
    '처우협의 → 최종합격',
    '입사 예정 2026-11-02 · 실제 미입사',
    '입사 예정 2026-11-09 · 실제 미입사',
  ])
  const texts = getRecordRows(applicant, '2026-10-15').map(({ text }) => text)
  expect(texts).toEqual([
    // A memo is what was typed.
    '메모 · 2026-11-09 입사 확인 예정',
    '입사 예정 2026.11.09 · 실제 미입사',
    '입사 예정 2026.11.02 · 실제 미입사',
    '처우협의 → 최종합격',
    // So is the reason typed for the offer; its deadline is the save's.
    '오퍼 지원자 수락 · 연봉 6,000만 원 · 응답 기한 2026.10.16 · 2026-10-12 통화로 수락',
    '오퍼 제안 완료 · 연봉 6,000만 원 · 응답 기한 2026.10.16',
    '면접 → 처우협의',
    '면접 1회차 일정 확정 · 2026.10.09 14:00–15:00 · 대면 면접 · 박민지',
    // The check of the assignment that the hire closed: no line was written for it.
    '과제 제출 확인 · 과제 A · 2026.10.04 · 종료된 업무 이력',
    '면접 1회차 일정 확정 · 2026.10.08 14:00–15:00 · 대면 면접 · 박민지',
    '과제 안내·기한 등록 · 과제 A · 기한 2026.10.04',
  ])
  // Every line is still the row of the record it was written for: none is lost and none is doubled.
  expect(texts).toHaveLength(stored.length + 2)
  expect(applicant.timeline!.map(({ label }) => label)).toEqual(stored)

  // While the block shows the interview, its line reads the same way.
  const shown = save(
    person('shown-days', { stage: 'INTERVIEW', timeline: [] }),
    { kind: 'schedule', schedule: interview },
    '2026-10-03',
  )
  expect(getRecordRows(shown, '2026-10-03').map(({ text }) => text)).toEqual([
    '면접 1회차 일정 확정 · 2026.10.08 14:00–15:00',
  ])
  // A line that is not the save's own words keeps a day typed into it.
  const typed = person('typed', {
    timeline: [
      { id: 't1', at: '2026-10-01', label: '지원 상태 보류 · 2026-10-20 이후 재논의' },
      { id: 't2', at: '2026-10-02', label: '후속 업무 등록 · 2026-10-25 서류 회수' },
    ],
  })
  expect(getRecordRows(typed, TODAY).map(({ text }) => text)).toEqual([
    '후속 업무 등록 · 2026-10-25 서류 회수',
    '지원 상태 보류 · 2026-10-20 이후 재논의',
  ])
})

test('issue #51 6-6: a record sits where it was saved: a replaced plan no line was written for goes under the save that replaced it, and none of a day to come is above today', () => {
  const save = (applicant: Applicant, operation: ApplicantOperation, at: string) =>
    applyApplicantOperation(applicant, operation, '김하나', at, SEED_POSITIONS)
  const placed = (applicant: Applicant, today: string) =>
    getRecordRows(applicant, today).map(({ at, text }) => [at, text])
  const applied = {
    id: 't1',
    at: '2026-10-01T03:00:00.000Z',
    label: '지원 · 직접 지원',
    actor: '김하나' as const,
  }
  // Seeded at 최종합격 with a start date nobody wrote in the history, then given a new one in the app.
  const hired = person('start', {
    stage: 'HIRED',
    timeline: [
      applied,
      { id: 't2', at: '2026-10-05T03:00:00.000Z', label: '처우협의 → 최종합격', actor: '김하나' },
    ],
    offer: {
      conditions: '연봉 6,000만 원',
      proposedAt: '2026-10-02',
      responseDueDate: '2026-10-09',
      status: 'ACCEPTED',
      reason: '',
      active: true,
    },
    employment: { plannedStartDate: '2026-11-02', actualStartDate: '' },
  })
  const changed = save(
    hired,
    { kind: 'employment', plannedStartDate: '2026-11-16', actualStartDate: '' },
    '2026-10-07T03:00:00.000Z',
  )
  const rows = [
    ['2026-10-07T03:00:00.000Z', '입사 예정 2026.11.16 · 실제 미입사'],
    // When the plan it replaced was saved is not known, only that it was before this save: it is not at 11.02, above everything.
    ['2026-10-07T03:00:00.000Z', '이전 입사 계획 2026.11.02 · 실제 미입사'],
    ['2026-10-05T03:00:00.000Z', '처우협의 → 최종합격'],
    ['2026-10-02', '오퍼: 연봉 6,000만 원 · 지원자 수락 · 응답 기한 2026.10.09'],
    ['2026-10-01T03:00:00.000Z', '지원 · 직접 지원'],
  ]
  // The same on the day of the save, the days after and once the old start date has passed.
  for (const today of ['2026-10-07', '2026-10-08', '2026-11-20'])
    expect(placed(changed, today), today).toEqual(rows)
  // Replaced again: each replaced plan is under the save that replaced it.
  const again = save(
    changed,
    { kind: 'employment', plannedStartDate: '2026-11-23', actualStartDate: '' },
    '2026-10-08T03:00:00.000Z',
  )
  expect(placed(again, '2026-10-08')).toEqual([
    ['2026-10-08T03:00:00.000Z', '입사 예정 2026.11.23 · 실제 미입사'],
    ...rows,
  ])

  // Records of a day to come that no save is known for (a closed follow-up, a planned contact): under what was saved today, above the days before.
  const waiting = person('waiting', {
    stage: 'REJECTED',
    timeline: [
      applied,
      { id: 't2', at: '2026-10-07T12:00:00.000Z', label: '서류검토 → 불합격', actor: '김하나' },
    ],
    followUps: [
      { id: 'result-1', label: '결과 통보', dueDate: '2026-10-20', done: false, active: false },
    ],
    contacts: [
      {
        id: 'c1',
        channel: '전화',
        content: '결과 안내',
        date: '2026-10-21',
        status: 'PLANNED',
        reply: '',
        actor: '김하나',
      },
    ],
  })
  expect(placed(waiting, '2026-10-07')).toEqual([
    ['2026-10-07T12:00:00.000Z', '서류검토 → 불합격'],
    ['2026-10-21', '전화 · 예정 · 결과 안내 · 응답 대기'],
    ['2026-10-20', '결과 통보 · 2026.10.20 · 종료된 업무 이력'],
    ['2026-10-01T03:00:00.000Z', '지원 · 직접 지원'],
  ])
  // Once its day has come, each sits on its own day.
  expect(placed(waiting, '2026-10-25').map(([, text]) => text)).toEqual([
    '전화 · 예정 · 결과 안내 · 응답 대기',
    '결과 통보 · 2026.10.20 · 종료된 업무 이력',
    '서류검토 → 불합격',
    '지원 · 직접 지원',
  ])
})

test('latest judgements: the newest submitted verdict on each requirement, whichever stage gave it', () => {
  const evaluation = { reviewer: '김하나' as const, dueDate: '2026-12-01' }
  const applicant: Applicant = {
    ...applicants[0]!,
    evaluations: [
      {
        ...evaluation,
        id: 'screen',
        type: 'SCREEN',
        status: 'SUBMITTED',
        submittedAt: '2026-12-10',
        result: 'PASS',
        judgements: [
          { requirement: 'React 3년 이상', verdict: 'MET', note: '경력 3년' },
          { requirement: 'TypeScript', verdict: 'UNKNOWN' },
          { requirement: '웹 접근성', verdict: 'UNKNOWN' },
        ],
      },
      {
        ...evaluation,
        id: 'interview',
        type: 'INTERVIEW',
        status: 'SUBMITTED',
        submittedAt: '2026-12-15T09:00:00.000Z',
        result: 'HOLD',
        nextCheck: '과제 결과 확인',
        judgements: [{ requirement: 'TypeScript', verdict: 'UNMET', note: '타입 설계 답변 부족' }],
      },
      {
        ...evaluation,
        id: 'screen-again',
        type: 'SCREEN',
        status: 'SUBMITTED',
        submittedAt: '2026-12-12',
        result: 'PASS',
        judgements: [
          { requirement: 'TypeScript', verdict: 'MET', note: '이력서 · TypeScript' },
          { requirement: '웹 접근성', verdict: 'MET', note: '포트폴리오' },
        ],
      },
      {
        ...evaluation,
        id: 'pending',
        type: 'INTERVIEW',
        status: 'PENDING',
        judgements: [{ requirement: 'React 3년 이상', verdict: 'UNMET' }],
      },
    ],
  }
  expect(getLatestJudgements(applicant)).toEqual({
    'React 3년 이상': { requirement: 'React 3년 이상', verdict: 'MET', note: '경력 3년', type: 'SCREEN' },
    TypeScript: {
      requirement: 'TypeScript',
      verdict: 'UNMET',
      note: '타입 설계 답변 부족',
      type: 'INTERVIEW',
    },
    '웹 접근성': { requirement: '웹 접근성', verdict: 'MET', note: '포트폴리오', type: 'SCREEN' },
  })
  expect(getLatestJudgements(applicants[0]!)).toEqual({})
})

test('issue #51 1-5: the today tab reads the date the card, the list row and the detail read', () => {
  // Every row of the today tab against the status band of the same applicant.
  const agree = (people: Applicant[], today: string) =>
    getTodayGroups(people, today).flatMap(({ label, rows }) =>
      rows.map(({ applicant, work, date }) => {
        const status = getApplicantStatus(applicant, today, true)
        const tag = date ? getDueTag(date, today) : { label: '', tone: 'plain' }
        // The band adds the time of an interview held today; the today tab has it in a column of its own.
        expect([
          applicant.id,
          status?.label,
          status?.when.replace(/ \d\d:\d\d$/, ''),
          status?.tone,
        ]).toEqual([applicant.id, work?.label, tag.label, tag.tone])
        expect([applicant.id, label]).toEqual([
          applicant.id,
          tag.tone === 'late' ? '지연' : tag.tone === 'today' ? '오늘' : '예정',
        ])
        return `${applicant.name} ${work?.label} ${tag.label || '–'}`
      }),
    )
  // The whole seed, whatever the day it is opened.
  for (const today of ['2026-12-24', '2026-12-28', '2027-03-02']) {
    expect(agree(createSeedApplicants(30, today), today)).toHaveLength(14)
    expect(agree(createSeedApplicants(1000, today), today).length).toBeGreaterThan(400)
  }

  const today = '2026-12-28'
  const seeded = (name: string) =>
    createSeedApplicants(30, today).find((applicant) => applicant.name === name)!
  const operate = (applicant: Applicant, operation: ApplicantOperation, at = today) =>
    applyApplicantOperation(applicant, operation, '김하나', at)
  const interview = (date: string) => ({
    date,
    startTime: '15:00',
    endTime: '16:00',
    format: 'VIDEO' as const,
    interviewer: '박민지',
    status: 'PLANNED' as const,
    round: 1,
  })
  const recontacted = operate(seeded('강채원'), {
    kind: 'contact',
    channel: '전화',
    content: '데이터 분석가 포지션 재오픈 안내',
    date: today,
    status: 'DONE',
    reply: '1월 중순 이후 다시 통화하기로 함',
    followUpDate: '2027-01-11',
  })
  const withdrawn = operate(seeded('양혜진'), {
    kind: 'lifecycle',
    status: 'WITHDRAWN',
    reason: '다른 회사 입사 결정',
  })
  const resume = { kind: 'lifecycle', status: 'ACTIVE', reason: '지원 의사 재확인' } as const
  const sent = operate(seeded('최현우'), {
    kind: 'offer',
    conditions: '연봉 6,200만 원 · 사이닝 보너스 300만 원',
    proposedAt: today,
    responseDueDate: '2027-01-05',
    status: 'SENT',
    reason: '',
  })
  const resumedLate = operate(withdrawn, resume, '2026-12-31')
  const cases = [
    // 1-1: re-contacted for a later day. 1-2: the offer sent after its preparation was missed. 1-3: an offer still to prepare.
    recontacted,
    sent,
    seeded('홍나연'),
    // 1-2: the evaluation re-planned and the interview set after a missed work date.
    operate(seeded('김민지'), {
      kind: 'evaluation-plan',
      evaluationId: seeded('김민지').evaluations![0]!.id,
      reviewer: '김하나',
      dueDate: '2027-01-04',
      reassess: false,
      reason: '지원자 요청으로 포트폴리오 보완 후 검토',
    }),
    operate(
      { ...seeded('윤도현'), dueDate: '2026-12-24' },
      { kind: 'schedule', schedule: interview('2027-01-06') },
    ),
    // 1-4: moved to 면접 with no interview set.
    applyStageTransition(seeded('조상우'), 'INTERVIEW', today, { actor: '이서준' }),
    // 1-6: resumed with the interview still ahead.
    operate(withdrawn, resume),
    // Today by another open date than the shown work's own, and by an interview held today.
    {
      ...seeded('전지호'),
      id: 'work-date-today',
      dueDate: today,
    },
    operate(
      { ...seeded('이하은'), id: 'interview-today' },
      {
        kind: 'evaluation-plan',
        evaluationId: seeded('이하은').evaluations![1]!.id,
        reviewer: '이서준',
        dueDate: '2026-12-30',
        reassess: false,
        reason: '면접관 일정으로 평가 작성 기한 조정',
      },
    ),
    // The work has no date of its own: on hold with an assignment check still open.
    {
      ...seeded('고민재'),
      lifecycle: 'ON_HOLD' as const,
      lifecycleReason: '지원자 요청으로 2주 보류',
      followUps: [
        {
          id: 'assignment-applicant-021-position-design',
          label: '과제 제출 확인 · 포트폴리오 리뷰 과제',
          dueDate: '2027-01-08',
          done: false,
        },
      ],
    },
  ]
  expect(agree(cases, today)).toEqual([
    '이하은 평가 작성 오늘',
    '전지호 평가 작성 오늘',
    '양혜진 평가 작성 12.30',
    '김민지 평가 작성 01.04',
    '윤도현 평가 작성 01.06',
    '고민재 지원 상태 확인 01.08',
    '조상우 면접 일정 등록 –',
  ])
  // Nothing of the other three is due yet, so the today tab leaves them out. The band reads their dates the same way.
  const band = (applicant: Applicant, day = today) => {
    const status = getApplicantStatus(applicant, day, true)
    return `${status?.label} ${status?.when}`
  }
  expect([sent, seeded('홍나연'), recontacted].map((applicant) => band(applicant))).toEqual([
    '오퍼 응답 확인 01.05',
    '오퍼 준비 01.05',
    '보관 기록 확인 01.11',
  ])
  // On the day of the re-contact the archived applicant is back in both, and so is the offer on its response date.
  expect(agree([recontacted, sent], '2027-01-05')).toEqual(['최현우 오퍼 응답 확인 오늘'])
  expect(agree([recontacted, sent], '2027-01-11')).toEqual([
    '최현우 오퍼 응답 확인 6일 지연',
    '강채원 후속 업무 처리 오늘',
  ])
  // 1-6: resumed after the interview day, the interview is to be registered anew and its old date is not late.
  expect(agree([resumedLate], '2026-12-31')).toEqual(['양혜진 면접 일정 등록 –'])
  // An interview whose day has passed without its result recorded is late in both, the evaluation already written.
  const unconfirmed = {
    ...seeded('권수아'),
    schedule: { ...seeded('권수아').schedule!, status: 'PLANNED' as const },
    followUps: [{ id: 'task-1', label: '레퍼런스 체크 요청', dueDate: '2027-01-04', done: false }],
  }
  expect(agree([unconfirmed], today)).toEqual(['권수아 면접 일정 확인 2일 지연'])
})
