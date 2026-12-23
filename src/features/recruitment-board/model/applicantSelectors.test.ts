import { expect, test } from 'vitest'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'
import type { Applicant } from './applicant.types'
import {
  filterApplicants,
  filterPipelineApplicants,
  getApplicantRoles,
  getApplicantStatus,
  getLatestJudgements,
  getListApplicants,
  getPositionStrip,
  getRecordRows,
  getRejection,
  getSelectedPositionId,
  groupApplicantsByStage,
  sortByUrgency,
} from './applicantSelectors'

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
