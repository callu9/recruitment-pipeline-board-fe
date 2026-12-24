import { expect, test } from 'vitest'
import type { Applicant } from './applicant.types'
import { getApplicantWork } from './applicantWork'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'
import {
  EMPTY_FILTERS,
  filterWorkspaceApplicants,
  paginateApplicants,
  sortWorkspaceApplicants,
  getCalendarEvents,
  getPositionSummaries,
  getStageCounts,
  getTodayActionableApplicants,
  getTodayInterviews,
  getUnscheduledApplicants,
  getWorkspaceWeekDays,
  getLocalDateString,
} from './workspaceSelectors'

test('builds the local workspace week through Sunday without UTC date drift', () => {
  expect(getWorkspaceWeekDays('2026-09-07')).toEqual([
    '2026-09-07',
    '2026-09-08',
    '2026-09-09',
    '2026-09-10',
    '2026-09-11',
    '2026-09-12',
    '2026-09-13',
  ])
})

test('filters workspace rows by owner, stage, schedule, and overdue status', () => {
  const applicants = createSeedApplicants(30, '2026-09-07')
  applicants.push({ ...applicants[0], id: 'reschedule-filter', stage: 'INTERVIEW', schedule: null })
  const filtered = filterWorkspaceApplicants(
    applicants,
    {
      ...EMPTY_FILTERS,
      name: '',
      role: 'ALL',
      owner: '김하나',
      stage: 'INTERVIEW',
      noSchedule: true,
      overdue: true,
      positionId: '',
    },
    '2026-09-07',
  )

  expect(filtered.map(({ id }) => id)).toEqual(['reschedule-filter'])
})

test('derives stage counts and today/unscheduled queues from applicant data', () => {
  const applicants = createSeedApplicants(30, '2026-09-07')
  const counts = getStageCounts(applicants)

  expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(applicants.length)
  expect(
    getTodayInterviews(applicants, '2026-09-07').every(
      (applicant) => applicant.schedule?.date === '2026-09-07',
    ),
  ).toBe(true)
  expect(
    getUnscheduledApplicants(applicants).every(
      (applicant) => applicant.stage === 'INTERVIEW' && !applicant.schedule,
    ),
  ).toBe(true)
})

test('uses the local current date by default while accepting a deterministic date in transforms', () => {
  expect(getLocalDateString(new Date(2026, 8, 8))).toBe('2026-09-08')
  expect(getWorkspaceWeekDays('2026-12-28')).toEqual([
    '2026-12-28',
    '2026-12-29',
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02',
    '2027-01-03',
  ])
})

test('removes terminal applicants from Today and future calendar events but preserves their history', () => {
  const applicant = {
    ...createSeedApplicants(1)[0],
    stage: 'HIRED' as const,
    schedule: { ...createSeedApplicants(1)[0].schedule!, date: '2026-09-09' },
    timeline: [{ id: 'history', at: '2026-09-01', label: '면접 → 최종합격' }],
  }
  expect(getTodayInterviews([applicant], '2026-09-09')).toEqual([])
  expect(getCalendarEvents([applicant])).toEqual([])
  expect(applicant.timeline).toHaveLength(1)
})

test('counts each actionable applicant once across Today queues', () => {
  const source = createSeedApplicants(2)[1]!
  const applicant = {
    ...source,
    stage: 'INTERVIEW' as const,
    schedule: { ...source.schedule!, date: '2026-09-07' },
    dueDate: '2026-09-07',
  }

  expect(getTodayActionableApplicants([applicant], '2026-09-07')).toEqual([applicant])
})

test('creates typed calendar events and position counts without mutating source data', () => {
  const applicants = createSeedApplicants(30, '2026-09-07')
  const events = getCalendarEvents(applicants)
  const summaries = getPositionSummaries(SEED_POSITIONS, applicants)

  // The seeded offers and planned start dates are on the calendar too.
  expect(new Set(events.map((event) => event.type))).toEqual(
    new Set(['INTERVIEW', 'EVALUATION', 'OFFER', 'START_DATE']),
  )
  expect(summaries.every((position) => position.applicantCount >= position.hiredCount)).toBe(true)
  expect(applicants[0]?.stage).toBe('DOCUMENT_REVIEW')
})

test('an offer is on the calendar once: by its response date once sent, by the stage due date before', () => {
  const offerStage = createSeedApplicants(30, '2026-09-07').filter(({ stage }) => stage === 'OFFER')
  const offers = (applicant: (typeof offerStage)[number]) =>
    getCalendarEvents([applicant]).filter(({ type }) => type === 'OFFER')
  const sent = offerStage.find(({ offer }) => offer?.status === 'SENT')!
  expect(offers(sent)).toEqual([
    expect.objectContaining({
      id: `offer-response-${sent.id}`,
      date: sent.offer!.responseDueDate,
    }),
  ])
  // Even when the stage due date is another day.
  expect(offers({ ...sent, dueDate: '2026-09-08' })).toHaveLength(1)
  const draft = offerStage.find(({ offer }) => offer?.status === 'DRAFT')!
  expect(offers(draft)).toEqual([
    expect.objectContaining({ id: `${draft.id}-offer`, date: draft.dueDate }),
  ])
})

test.each([0, 1, 20, 21, 240])(
  'paginates %i applicants with valid ranges and no source changes',
  (size) => {
    const applicants = createSeedApplicants(size)
    const original = structuredClone(applicants)
    const result = paginateApplicants(applicants, 1, 20)
    expect(result).toEqual({
      items: applicants.slice(0, 20),
      page: 1,
      totalPages: Math.ceil(size / 20),
      total: size,
      from: size ? 1 : 0,
      to: Math.min(20, size),
    })
    expect(applicants).toEqual(original)
    result.items.forEach((item, index) => expect(item).toBe(applicants[index]))
  },
)

test.each([20, 50, 100] as const)(
  'visits every ID once with page size %i and clamps page bounds',
  (pageSize) => {
    const applicants = createSeedApplicants(240)
    const totalPages = Math.ceil(applicants.length / pageSize)
    const visited = Array.from(
      { length: totalPages },
      (_, index) => paginateApplicants(applicants, index + 1, pageSize).items,
    ).flat()
    expect(visited.map(({ id }) => id)).toEqual(applicants.map(({ id }) => id))
    expect(new Set(visited.map(({ id }) => id)).size).toBe(240)
    expect(paginateApplicants(applicants, -2, pageSize).page).toBe(1)
    const last = paginateApplicants(applicants, 999, pageSize)
    expect(last.page).toBe(totalPages)
    expect(last.to).toBe(240)
    expect(last.from).toBe((totalPages - 1) * pageSize + 1)
    expect(last.items).toHaveLength(pageSize === 20 ? 20 : 40)
    expect(paginateApplicants([], 999, pageSize)).toEqual({
      items: [],
      page: 1,
      totalPages: 0,
      total: 0,
      from: 0,
      to: 0,
    })
  },
)

const sortIds = (
  items: ReturnType<typeof createSeedApplicants>,
  sort: 'APPLIED' | 'DUE' | 'OVERDUE',
) => sortWorkspaceApplicants(items, sort, '2026-10-07').map(({ id }) => id)

test('calendar events: only an interview has a time, and a day lists its deadlines first, then its interviews by time', () => {
  const base = createSeedApplicants(1, '2026-10-07')[0]!
  const person = (id: string, name: string, extra: Partial<Applicant>): Applicant => ({
    ...base,
    id,
    name,
    owner: '김하나',
    dueDate: undefined,
    schedule: null,
    evaluations: [],
    followUps: [],
    offer: undefined,
    employment: undefined,
    ...extra,
  })
  const interview = (startTime: string, format: 'VIDEO' | 'ONSITE') => ({
    date: '2026-10-08',
    startTime,
    endTime: '23:00',
    format,
    interviewer: '박민지',
  })
  const pending = (id: string, type: 'SCREEN' | 'INTERVIEW') => ({
    id,
    type,
    status: 'PENDING' as const,
    dueDate: '2026-10-08',
    // Planned for someone else: the deadline is still the owner's.
    reviewer: '이서준' as const,
  })
  const offer = {
    conditions: '연봉 5,800만 원',
    proposedAt: '2026-10-01',
    responseDueDate: '2026-10-08',
    status: 'SENT' as const,
    reason: '',
  }
  const events = getCalendarEvents([
    person('a', '오후 면접', {
      stage: 'INTERVIEW',
      schedule: interview('15:00', 'VIDEO'),
      evaluations: [pending('evaluation-a', 'INTERVIEW')],
    }),
    person('b', '오전 면접', { stage: 'INTERVIEW', schedule: interview('10:00', 'ONSITE') }),
    person('c', '서류 평가', {
      evaluations: [pending('evaluation-c', 'SCREEN')],
      followUps: [{ id: 'task-c', label: '서류 보완 요청', dueDate: '2026-10-08', done: false }],
    }),
    person('d', '오퍼 응답', { stage: 'OFFER', offer }),
    person('e', '입사 예정', {
      stage: 'HIRED',
      offer: { ...offer, status: 'ACCEPTED' },
      employment: { plannedStartDate: '2026-10-08', actualStartDate: '' },
    }),
    person('f', '인재풀', {
      stage: 'REJECTED',
      archivedAt: '2026-09-20T00:00:00.000Z',
      talentPool: true,
      reconnectDate: '2026-10-07',
    }),
  ])
  expect(
    events.map(({ date, time, applicantName, label }) => [date, time, applicantName, label]),
  ).toEqual([
    ['2026-10-07', undefined, '인재풀', '인재풀 재연락'],
    // The deadlines of the day in the order the applicants are listed, then the interviews by time.
    ['2026-10-08', undefined, '오후 면접', '평가 마감'],
    ['2026-10-08', undefined, '서류 평가', '서류 보완 요청'],
    ['2026-10-08', undefined, '서류 평가', '평가 마감'],
    ['2026-10-08', undefined, '오퍼 응답', '오퍼 응답 기한'],
    ['2026-10-08', undefined, '입사 예정', '입사 예정'],
    ['2026-10-08', '10:00', '오전 면접', '대면 면접'],
    ['2026-10-08', '15:00', '오후 면접', '화상 면접'],
  ])
  expect(events.filter(({ time }) => time).map(({ type }) => type)).toEqual([
    'INTERVIEW',
    'INTERVIEW',
  ])
  expect(new Set(events.map(({ owner }) => owner))).toEqual(new Set(['김하나']))
})

test('calendar events of the 30 seed: the week from the seed day reads the same whatever that day is', () => {
  const week = (today: string) => {
    const events = getCalendarEvents(createSeedApplicants(30, today))
    return getWorkspaceWeekDays(today).map((day) =>
      events
        .filter(({ date }) => date === day)
        .map(({ applicantName, time, label }) =>
          [applicantName, time, label].filter(Boolean).join(' '),
        ),
    )
  }
  expect(week('2026-12-24')).toEqual([
    ['이하은 평가 마감', '이하은 10:00 대면 면접'],
    ['윤도현 평가 마감', '이지우 평가 마감', '이지우 11:00 화상 면접'],
    ['양혜진 평가 마감', '김서연 오퍼 응답 기한', '양혜진 15:00 화상 면접'],
    ['황승민 평가 마감'],
    [],
    ['전지호 평가 마감', '정승우 평가 마감', '전지호 11:00 화상 면접'],
    [],
  ])
  expect(week('2027-03-02')).toEqual(week('2026-12-24'))
  // The tab counts the acting user's own events, on every date.
  const mine = (today: string) =>
    getCalendarEvents(createSeedApplicants(30, today)).filter(({ owner }) => owner === '김하나')
  expect(mine('2026-12-24').map(({ applicantName, label }) => `${applicantName} ${label}`)).toEqual(
    ['김민지 평가 마감', '정승우 평가 마감', '임우진 평가 마감', '고민재 평가 마감'],
  )
  expect(mine('2027-03-02')).toHaveLength(4)
})

test('sorts latest applications with deterministic ID ties without mutating source', () => {
  const items = createSeedApplicants(3).map((item, i) => ({
    ...item,
    id: ['b', 'a', 'c'][i],
    appliedAt: ['2026-10-01', '2026-10-01', '2026-10-03'][i],
  }))
  const before = structuredClone(items)
  expect(sortIds(items, 'APPLIED')).toEqual(['c', 'a', 'b'])
  expect(items).toEqual(before)
  expect(sortWorkspaceApplicants([], 'APPLIED')).toEqual([])
})

test('sorts active deadlines first, then no date and terminal applicants by application and ID', () => {
  const items = createSeedApplicants(5).map((item, i) => ({
    ...item,
    id: String(i),
    evaluations: [],
    stage: i === 3 ? ('HIRED' as const) : ('DOCUMENT_REVIEW' as const),
    appliedAt: ['2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-03'][i],
    dueDate: ['2026-10-09', '2026-10-08', undefined, '2026-10-01', '2026-10-08'][i],
  }))
  expect(sortIds(items, 'DUE')).toEqual(['1', '4', '0', '3', '2'])
})

test('overdue priority excludes today, missing dates and terminal stages', () => {
  const items = createSeedApplicants(5).map((item, i) => ({
    ...item,
    id: String(i),
    evaluations: [],
    stage: i === 3 ? ('REJECTED' as const) : ('INTERVIEW' as const),
    appliedAt: ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05'][i],
    dueDate: ['2026-10-06', '2026-10-01', '2026-10-07', '2026-10-01', undefined][i],
  }))
  expect(sortIds(items, 'OVERDUE')).toEqual(['1', '0', '4', '3', '2'])
})

test('formats deadline urgency by calendar days across DST and year boundaries', async () => {
  const workspace = await import('./workspaceSelectors')
  expect(workspace.formatWorkspaceDueDate).toBeTypeOf('function')
  expect(workspace.formatWorkspaceDueDate('2026-03-09', true, '2026-03-08')).toBe(
    '2026.03.09 · 내일 마감',
  )
  expect(workspace.formatWorkspaceDueDate('2026-11-01', true, '2026-11-03')).toBe(
    '2026.11.01 · 2일 지연',
  )
  expect(workspace.formatWorkspaceDueDate('2027-01-01', true, '2026-12-31')).toBe(
    '2027.01.01 · 내일 마감',
  )
  expect(workspace.formatWorkspaceDueDate('2026-10-08', true, '2026-10-08')).toBe(
    '2026.10.08 · 오늘 마감',
  )
  expect(workspace.formatWorkspaceDueDate('2026-10-08', false, '2026-10-10')).toBe('2026.10.08')
  expect(workspace.formatWorkspaceDueDate(undefined, true, '2026-10-08')).toBe('미정')
})

test('G18: counts actual starts separately from company final passes per position', () => {
  const [first, second] = createSeedApplicants(2, '2026-10-07')
  const position = SEED_POSITIONS.find(({ id }) => id === first!.positionId)!
  const summaries = getPositionSummaries(
    [position],
    [
      {
        ...first!,
        stage: 'HIRED',
        employment: { plannedStartDate: '2026-10-20', actualStartDate: '2026-10-20', active: true },
      },
      { ...second!, positionId: position.id, stage: 'HIRED' },
    ],
  )
  expect(summaries[0]).toMatchObject({ hiredCount: 2, startedCount: 1 })
})

test('counts as hired per position only those in 최종합격 who have not withdrawn or declined the offer', () => {
  const [first, second, third, fourth, fifth] = createSeedApplicants(5, '2026-10-07')
  const position = SEED_POSITIONS.find(({ id }) => id === first!.positionId)!
  const hired = (applicant: Applicant, lifecycle?: Applicant['lifecycle']): Applicant => ({
    ...applicant,
    positionId: position.id,
    stage: 'HIRED',
    lifecycle,
  })
  const summaries = getPositionSummaries(
    [position],
    [
      hired(first!),
      hired(second!, 'ON_HOLD'),
      hired(third!, 'WITHDRAWN'),
      hired(fourth!, 'OFFER_DECLINED'),
      // Resumed after a decline: hired again. Another stage never counts.
      hired(fifth!, 'ACTIVE'),
      { ...first!, id: 'interview', positionId: position.id, stage: 'INTERVIEW' },
    ],
  )
  expect(summaries[0]).toMatchObject({ applicantCount: 6, hiredCount: 3 })
})

test('Form sync R10: an archived talent-pool re-contact task stays in the work queues and calendar', () => {
  const base = createSeedApplicants(1, '2026-10-07')[0]!
  const contact = {
    id: `contact-${base.id}-1`,
    channel: '전화',
    content: '재접촉',
    date: '2026-10-15',
    status: 'DONE' as const,
    reply: '다음 달 가능',
    followUpDate: '2026-10-18',
    actor: '김하나' as const,
  }
  const applicant = {
    ...base,
    stage: 'REJECTED' as const,
    archivedAt: '2026-10-01T00:00:00.000Z',
    talentPool: true,
    reconnectDate: '2026-10-15',
    contacts: [contact],
    followUps: [{ id: contact.id, label: '재연락: 재접촉', dueDate: '2026-10-18', done: false }],
  }
  expect(
    getCalendarEvents([applicant]).some(
      ({ id, date }) => id === contact.id && date === '2026-10-18',
    ),
  ).toBe(true)
  expect(getApplicantWork({ ...applicant, reconnectDate: '' }, '2026-10-18')).toMatchObject({
    target: '후속 업무 관리',
    dueDate: '2026-10-18',
  })
  expect(
    getCalendarEvents([
      { ...applicant, followUps: [{ ...applicant.followUps[0]!, done: true }] },
    ]).some(({ id }) => id === contact.id),
  ).toBe(false)
})
