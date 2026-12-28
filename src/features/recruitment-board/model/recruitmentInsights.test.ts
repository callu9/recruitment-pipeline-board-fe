import { describe, expect, test } from 'vitest'
import { createSeedApplicants, createSeedPositions } from '../../../mocks/seedApplicants'
import type { Applicant, ApplicantStage, Position } from './applicant.types'
import { applyApplicantOperation } from './operations'
import {
  countReasons,
  getPositionInsights,
  getPositionRows,
  getStageInsights,
  LATE_STAGE_DAYS,
  MAX_SEATS,
} from './recruitmentInsights'
import { applyStageTransition, type StageTransitionOptions } from './stages'

const TODAY = '2026-12-24'
const day = (date: number) => `2026-12-${String(date).padStart(2, '0')}`
// Applied on December 1st and still in 서류검토.
const base: Applicant = {
  ...createSeedApplicants(1, TODAY)[0]!,
  appliedAt: '2026-12-01T09:00:00.000Z',
  timeline: [{ id: 'intake', at: day(1), toStage: 'DOCUMENT_REVIEW', label: '지원 · 직접 지원' }],
}
const move = (
  applicant: Applicant,
  stage: ApplicantStage,
  date: number,
  options?: StageTransitionOptions,
) => applyStageTransition(applicant, stage, day(date), options)
const correct = (applicant: Applicant, stage: ApplicantStage, date: number) =>
  move(applicant, stage, date, { correction: true, rejectionReason: '정정 사유' })
const reject = (applicant: Applicant, date: number, rejectionReason = '직무 적합도 부족') =>
  move(applicant, 'REJECTED', date, { rejectionReason })
const setLifecycle = (
  applicant: Applicant,
  status: NonNullable<Applicant['lifecycle']>,
  reason: string,
  date = 20,
) =>
  applyApplicantOperation(
    applicant,
    { kind: 'lifecycle', status, reason },
    '김하나',
    `${day(date)}T09:00:00.000Z`,
  )
/** [통과, 진행, 종료] of 서류검토, 면접, 처우협의. */
const counts = (applicants: Applicant[]) =>
  getStageInsights(applicants).stages.map(({ passed, active, ended }) => [passed, active, ended])
const position: Position = createSeedPositions(TODAY)[0]!
/** [인원, 가장 오래 머문 일수, 지연] of 서류검토, 면접, 처우협의 for the one position. */
const cells = (applicants: Applicant[], today = TODAY) =>
  getPositionInsights([position], applicants, today)[0]!.stages.map(
    ({ count, longestDays, late }) => [count, longestDays, late],
  )

describe('stage table', () => {
  test('gives the 30 seed applicants the numbers of the approved mock, whatever day the seed is made', () => {
    const expected = {
      hiringDays: 21,
      stages: [
        ['서류검토', 18, 9, 3, 86, 12, [{ reason: '직무 적합도 부족', count: 3 }]],
        ['면접', 8, 7, 3, 73, 9, [{ reason: '면접 평가 미흡', count: 3 }]],
        ['처우협의', 3, 4, 1, 75, 6, [{ reason: '처우 조건 불일치', count: 1 }]],
      ],
      shares: [1, 18 / 30, 8 / 30],
    }
    // Month ends, a year end and a leap day: the seed counts back from the day it is made.
    for (const today of [TODAY, '2027-01-01', '2026-03-01', '2028-02-29', '2026-07-15']) {
      const insights = getStageInsights(createSeedApplicants(30, today))
      expect({
        hiringDays: insights.hiringDays,
        stages: insights.stages.map((row) => [
          row.label,
          row.passed,
          row.active,
          row.ended,
          row.passRate,
          row.averageDays,
          row.reasons,
        ]),
        shares: insights.stages.map(({ share }) => share),
      }).toEqual(expected)
    }
  })

  test('counts an applicant in the current stage as in progress, on hold included, and the stages before as passed', () => {
    const interview = move(base, 'INTERVIEW', 5)
    expect(counts([base])).toEqual([
      [0, 1, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
    expect(counts([setLifecycle(interview, 'ON_HOLD', '내부 일정 조정')])).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ])
    expect(counts([move(move(interview, 'OFFER', 9), 'HIRED', 12)])).toEqual([
      [1, 0, 0],
      [1, 0, 0],
      [1, 0, 0],
    ])
  })

  test('ends a withdrawn applicant and a declined offer in the stage they are in, with the reason given', () => {
    const interview = move(base, 'INTERVIEW', 5)
    const withdrawn = setLifecycle(interview, 'WITHDRAWN', '타사 합류')
    const declined = setLifecycle(move(interview, 'OFFER', 9), 'OFFER_DECLINED', '처우 조건 불일치')
    const insights = getStageInsights([withdrawn, { ...declined, id: 'declined' }])
    expect(insights.stages.map(({ passed, active, ended }) => [passed, active, ended])).toEqual([
      [2, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ])
    expect(insights.stages.map(({ reasons }) => reasons)).toEqual([
      [],
      [{ reason: '타사 합류', count: 1 }],
      [{ reason: '처우 조건 불일치', count: 1 }],
    ])
    // Pass rate is of those with an outcome: 1 of 2 in 면접, 0 of 1 in 처우협의.
    expect(insights.stages.map(({ passRate }) => passRate)).toEqual([100, 50, 0])
  })

  test('ends a rejected applicant in the stage the rejection came from and passes the stages before', () => {
    const rejected = reject(move(base, 'INTERVIEW', 5), 9, '면접 평가 미흡')
    const insights = getStageInsights([rejected])
    expect(insights.stages.map(({ passed, active, ended }) => [passed, active, ended])).toEqual([
      [1, 0, 0],
      [0, 0, 1],
      [0, 0, 0],
    ])
    expect(insights.stages[1]!.reasons).toEqual([{ reason: '면접 평가 미흡', count: 1 }])
  })

  test('leaves a rejected applicant with no rejection in the history out of every stage', () => {
    const noHistory: Applicant = { ...base, stage: 'REJECTED', rejectionReason: '직무 적합도 부족' }
    expect(counts([noHistory, { ...noHistory, id: 'empty', timeline: [] }])).toEqual([
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
  })

  test('reads the stage of a rejection from the last one that was not a correction', () => {
    const interview = move(base, 'INTERVIEW', 5)
    // Only ever rejected by a correction: no stage.
    expect(counts([correct(interview, 'REJECTED', 9)])).toEqual([
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
    // Rejected in 면접, corrected to 처우협의 and corrected back to 불합격: still ended in 면접.
    const rejected = reject(interview, 9)
    expect(counts([correct(correct(rejected, 'OFFER', 10), 'REJECTED', 11)])).toEqual([
      [1, 0, 0],
      [0, 0, 1],
      [0, 0, 0],
    ])
    // A rejection corrected back to 면접 is in progress there again.
    expect(counts([correct(rejected, 'INTERVIEW', 10)])).toEqual([
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ])
  })

  test('passes a skipped stage and forgets a stage the applicant was moved back from', () => {
    // 서류검토 straight to 처우협의.
    expect(counts([correct(base, 'OFFER', 5)])).toEqual([
      [1, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ])
    // 면접 and back to 서류검토.
    expect(counts([correct(move(base, 'INTERVIEW', 5), 'DOCUMENT_REVIEW', 6)])).toEqual([
      [0, 1, 0],
      [0, 0, 0],
      [0, 0, 0],
    ])
  })

  test('counts an applicant once in a stage entered twice, and an archived applicant like any other', () => {
    const again = move(correct(move(base, 'INTERVIEW', 5), 'DOCUMENT_REVIEW', 6), 'INTERVIEW', 8)
    const archived = {
      ...setLifecycle(base, 'WITHDRAWN', '개인 사정'),
      id: 'archived',
      archivedAt: `${day(21)}T09:00:00.000Z`,
    }
    expect(counts([again, archived])).toEqual([
      [1, 0, 1],
      [0, 1, 0],
      [0, 0, 0],
    ])
  })

  test('counts the reasons of those ended now, most frequent first, and not a reason from before a reactivation', () => {
    const resumed = setLifecycle(
      setLifecycle(base, 'WITHDRAWN', '타사 합류', 10),
      'ACTIVE',
      '재지원',
      12,
    )
    const insights = getStageInsights([
      { ...resumed, id: 'resumed' },
      { ...reject(base, 9, '경력 부족'), id: 'a' },
      { ...reject(base, 9, '직무 적합도 부족'), id: 'b' },
      { ...reject(base, 9, '직무 적합도 부족'), id: 'c' },
      { ...setLifecycle(base, 'WITHDRAWN', '경력 부족'), id: 'd' },
      { ...setLifecycle(base, 'WITHDRAWN', '개인 사정'), id: 'e' },
    ])
    const [screen] = insights.stages
    expect([screen!.passed, screen!.active, screen!.ended]).toEqual([0, 1, 5])
    expect(screen!.reasons).toEqual([
      { reason: '경력 부족', count: 2 },
      { reason: '직무 적합도 부족', count: 2 },
      { reason: '개인 사정', count: 1 },
    ])
    expect(screen!.reasons.reduce((sum, { count }) => sum + count, 0)).toBe(screen!.ended)
  })

  test('averages the measured stays and the days to 최종합격 in whole days, without the corrections', () => {
    const offer = move(move(base, 'INTERVIEW', 4), 'OFFER', 9)
    const hired = move(offer, 'HIRED', 12)
    // A second applicant stayed 6 days in 서류검토; the corrected move back to 면접 is not a stay.
    const second = correct(move({ ...base, id: 'second' }, 'INTERVIEW', 7), 'DOCUMENT_REVIEW', 8)
    const insights = getStageInsights([hired, second])
    // 서류검토 3 and 6 days: 4.5 rounds to 5. 면접 5 days, 처우협의 3 days.
    expect(insights.stages.map(({ averageDays }) => averageDays)).toEqual([5, 5, 3])
    // December 1st 09:00 UTC to the 12th: 10.6 days.
    expect(insights.hiringDays).toBe(11)
    expect(getStageInsights([offer]).hiringDays).toBeUndefined()
  })

  test('counts the days to 최종합격 of those hired now, to their last move there that was not a correction', () => {
    const offer = move(move(base, 'INTERVIEW', 4), 'OFFER', 9)
    // Hired on the 12th and corrected back to 처우협의: nobody is hired, so there is no average.
    const takenBack = correct(move(offer, 'HIRED', 12), 'OFFER', 14)
    expect(getStageInsights([takenBack]).hiringDays).toBeUndefined()
    // With someone else hired on the 21st only theirs counts: 19.6 days, not the 15 of both.
    const other = move({ ...offer, id: 'other' }, 'HIRED', 21)
    expect(getStageInsights([takenBack, other]).hiringDays).toBe(20)
    // Hired again on the 18th: once, to the 18th (16.6 days), not to the 12th and not both.
    expect(getStageInsights([move(takenBack, 'HIRED', 18)]).hiringDays).toBe(17)
    // In 최종합격 by a correction alone: no move to count to.
    expect(getStageInsights([correct(offer, 'HIRED', 12)]).hiringDays).toBeUndefined()
  })

  test('leaves out of the hired those who withdrew or declined, from the average days and the seats, and brings them back when resumed', () => {
    const offer = move(move(base, 'INTERVIEW', 4), 'OFFER', 9)
    const hired = move(offer, 'HIRED', 12)
    // Hired on the 21st: 19.6 days, so the average of both is 15 and of the first alone 11.
    const late = move({ ...offer, id: 'late' }, 'HIRED', 21)
    const declined = setLifecycle(late, 'OFFER_DECLINED', '처우 조건 불일치', 22)
    const withdrawn = setLifecycle(late, 'WITHDRAWN', '타사 합류', 22)
    expect(getStageInsights([hired, late]).hiringDays).toBe(15)
    expect(getStageInsights([hired, declined]).hiringDays).toBe(11)
    expect(getStageInsights([hired, withdrawn]).hiringDays).toBe(11)
    expect(getStageInsights([declined]).hiringDays).toBeUndefined()
    // On hold is still hired; resumed brings the days back.
    expect(
      getStageInsights([hired, setLifecycle(late, 'ON_HOLD', '입사일 조정', 22)]).hiringDays,
    ).toBe(15)
    expect(
      getStageInsights([hired, setLifecycle(declined, 'ACTIVE', '다시 진행', 23)]).hiringDays,
    ).toBe(15)

    // The stages passed are the same hired or not: the applicant still passed all three.
    for (const applicants of [
      [hired, late],
      [hired, declined],
      [hired, withdrawn],
    ])
      expect(counts(applicants)).toEqual([
        [2, 0, 0],
        [2, 0, 0],
        [2, 0, 0],
      ])

    // The seats and the count of the position follow: one of three seats filled, not two.
    const seats = (applicants: Applicant[]) => {
      const row = getPositionInsights(
        [position],
        applicants.map((applicant) => ({ ...applicant, positionId: position.id })),
        TODAY,
      )[0]!
      return [row.hiredCount, row.seats]
    }
    expect(seats([hired, late])).toEqual([2, [true, true, false]])
    expect(seats([hired, declined])).toEqual([1, [true, false, false]])
    expect(seats([hired, setLifecycle(declined, 'ACTIVE', '다시 진행', 23)])).toEqual([
      2,
      [true, true, false],
    ])
  })

  test('does not count the days to a record of 최종합격 that names no stage it came from', () => {
    const offer = move(move(base, 'INTERVIEW', 4), 'OFFER', 9)
    // Damaged stored data, dated the 20th: the app writes both stages of every move.
    const damaged = (applicant: Applicant): Applicant => ({
      ...applicant,
      stage: 'HIRED',
      timeline: [
        ...applicant.timeline!,
        { id: 'damaged', at: day(20), toStage: 'HIRED', label: '최종합격' },
      ],
    })
    // That record alone is no move to count to: counted, it would be 19 days.
    expect(getStageInsights([damaged(offer)]).hiringDays).toBeUndefined()
    // After a real hire on the 12th it is passed over: 10.6 days, not the 18.6 to the 20th.
    expect(getStageInsights([damaged(move(offer, 'HIRED', 12))]).hiringDays).toBe(11)
  })

  test('has no rate, no average and no bar with nobody in it', () => {
    expect(getStageInsights([])).toEqual({
      hiringDays: undefined,
      stages: ['서류검토', '면접', '처우협의'].map((label, index) => ({
        stage: ['DOCUMENT_REVIEW', 'INTERVIEW', 'OFFER'][index],
        label,
        passed: 0,
        active: 0,
        ended: 0,
        share: 0,
        passRate: undefined,
        averageDays: undefined,
        reasons: [],
      })),
    })
    // In progress only: a bar, but nobody with an outcome yet.
    expect(getStageInsights([base]).stages[0]).toMatchObject({ share: 1, passRate: undefined })
  })
})

describe('position table', () => {
  test('gives the seed positions the numbers of the approved mock, whatever day the seed is made', () => {
    for (const today of [TODAY, '2027-01-01', '2026-03-01', '2028-02-29', '2026-07-15']) {
      const rows = getPositionInsights(
        createSeedPositions(today),
        createSeedApplicants(30, today),
        today,
      )
      expect(
        rows.map((row) => [
          row.title,
          row.status,
          `${row.hiredCount} / ${row.requiredCount}`,
          ...row.stages.map(({ count, longestDays, late }) => [count, longestDays, late]),
        ]),
      ).toEqual([
        [
          'QA 엔지니어',
          'CLOSED',
          '0 / 1',
          [4, 42, true],
          [0, undefined, false],
          [0, undefined, false],
        ],
        ['데이터 분석가', 'OPEN', '0 / 1', [1, 53, true], [1, 6, false], [1, 9, false]],
        ['프로덕트 디자이너', 'OPEN', '0 / 1', [3, 55, true], [1, 20, false], [1, 7, false]],
        ['백엔드 개발자', 'OPEN', '0 / 2', [0, undefined, false], [2, 24, false], [2, 14, false]],
        [
          '프론트엔드 개발자',
          'OPEN',
          '0 / 3',
          [1, 7, false],
          [2, 25, false],
          [0, undefined, false],
        ],
        [
          '프로덕트 매니저',
          'PAUSED',
          '3 / 2',
          [0, undefined, false],
          [1, 10, false],
          [0, undefined, false],
        ],
      ])
    }
  })

  test('orders positions by deadline, then by title, and keeps every status', () => {
    const positions: Position[] = [
      { ...position, id: 'c', title: '다', deadline: '2027-01-10', status: 'PAUSED' },
      { ...position, id: 'b', title: '나', deadline: '2027-01-05', status: 'CLOSED' },
      { ...position, id: 'a', title: '가', deadline: '2027-01-10', status: 'OPEN' },
    ]
    expect(getPositionInsights(positions, [], TODAY).map(({ id }) => id)).toEqual(['b', 'a', 'c'])
  })

  test('positions tab rows: hiring first, then paused, then closed, and in one status by deadline, then title', () => {
    const positions: Position[] = [
      { ...position, id: 'closed', title: '가', deadline: '2026-12-01', status: 'CLOSED' },
      { ...position, id: 'paused', title: '나', deadline: '2026-12-02', status: 'PAUSED' },
      { ...position, id: 'open-later', title: '가', deadline: '2027-01-10', status: 'OPEN' },
      { ...position, id: 'open-b', title: '라', deadline: '2027-01-05', status: 'OPEN' },
      { ...position, id: 'open-a', title: '다', deadline: '2027-01-05', status: 'OPEN' },
      { ...position, id: 'paused-first', title: '하', deadline: '2026-11-30', status: 'PAUSED' },
    ]
    expect(getPositionRows(positions, [], TODAY).map(({ id }) => id)).toEqual([
      'open-a',
      'open-b',
      'open-later',
      'paused-first',
      'paused',
      'closed',
    ])
    // The order given is left as it was.
    expect(positions[0]!.id).toBe('closed')
  })

  test('positions tab rows: only a hiring position past its deadline is late, and the seats are those of the report', () => {
    const late = (status: Position['status'], deadline: string) =>
      getPositionRows([{ ...position, status, deadline }], [], TODAY)[0]!.late
    expect([
      late('OPEN', day(23)),
      late('OPEN', TODAY),
      late('PAUSED', day(23)),
      late('CLOSED', day(23)),
    ]).toEqual([true, false, false, false])
    const hired: Applicant = { ...base, stage: 'HIRED' }
    const positions = [
      { ...position, requiredCount: 2 },
      { ...position, id: 'large', requiredCount: MAX_SEATS + 1 },
    ]
    expect(
      getPositionRows(positions, [hired], TODAY).map(({ id, hiredCount, seats }) => [
        id,
        hiredCount,
        seats,
      ]),
    ).toEqual(
      getPositionInsights(positions, [hired], TODAY).map(({ id, hiredCount, seats }) => [
        id,
        hiredCount,
        seats,
      ]),
    )
    expect(getPositionRows(positions, [hired], TODAY)[0]!.seats).toEqual([true, false])
  })

  test('positions tab rows of the seed read the same whatever the seed day is', () => {
    for (const today of [TODAY, '2027-02-28', '2028-02-29'])
      expect(
        getPositionRows(createSeedPositions(today), createSeedApplicants(30, today), today).map(
          ({ title, status, late, activeCount, hiredCount, requiredCount, startedCount }) =>
            [title, status, late, activeCount, `${hiredCount}/${requiredCount}`, startedCount].join(
              ' ',
            ),
        ),
      ).toEqual([
        '데이터 분석가 OPEN false 3 0/1 0',
        '프로덕트 디자이너 OPEN false 5 0/1 0',
        '백엔드 개발자 OPEN false 4 0/2 0',
        '프론트엔드 개발자 OPEN false 3 0/3 0',
        '프로덕트 매니저 PAUSED false 1 3/2 0',
        'QA 엔지니어 CLOSED false 4 0/1 0',
      ])
  })

  test('issue #51 2: 진행 중 of the positions tab is the sum of the stage cells of the report, on hold counted and withdrawn or declined left out', () => {
    const today = '2026-12-28'
    const positions = createSeedPositions(today)
    const seed = createSeedApplicants(30, today)
    const change = (
      name: string,
      status: 'ON_HOLD' | 'WITHDRAWN' | 'OFFER_DECLINED',
      reason: string,
    ) =>
      applyApplicantOperation(
        seed.find((applicant) => applicant.name === name)!,
        { kind: 'lifecycle', status, reason },
        '김하나',
        today,
      )
    const numbers = (applicants: Applicant[]) => {
      const report = getPositionInsights(positions, applicants, today)
      return getPositionRows(positions, applicants, today).map(({ id, title, activeCount }) => {
        const cells = report.find((row) => row.id === id)!.stages.map(({ count }) => count)
        expect([title, activeCount]).toEqual([title, cells[0]! + cells[1]! + cells[2]!])
        return `${title} ${activeCount}`
      })
    }
    expect(numbers(seed)).toEqual([
      '데이터 분석가 3',
      '프로덕트 디자이너 5',
      '백엔드 개발자 4',
      '프론트엔드 개발자 3',
      '프로덕트 매니저 1',
      'QA 엔지니어 4',
    ])
    // 임우진 (프로덕트 디자이너) on hold stays; 고민재 (프로덕트 디자이너) withdrawn and 홍나연 (백엔드 개발자) declining the offer leave.
    const changed = seed.map((applicant) =>
      applicant.name === '임우진'
        ? change('임우진', 'ON_HOLD', '지원자 요청으로 2주 보류')
        : applicant.name === '고민재'
          ? change('고민재', 'WITHDRAWN', '다른 회사 입사 결정')
          : applicant.name === '홍나연'
            ? change('홍나연', 'OFFER_DECLINED', '처우 조건 불일치')
            : applicant,
    )
    expect(numbers(changed)).toEqual([
      '데이터 분석가 3',
      '프로덕트 디자이너 4',
      '백엔드 개발자 3',
      '프론트엔드 개발자 3',
      '프로덕트 매니저 1',
      'QA 엔지니어 4',
    ])
    // Archived and then resumed is in neither count.
    const archived = seed.map((applicant) =>
      applicant.name === '임우진' ? { ...applicant, archivedAt: today } : applicant,
    )
    expect(numbers(archived)[1]).toBe('프로덕트 디자이너 4')
  })

  test('fills a seat for each one hired, and every seat when more are hired than the goal', () => {
    const hired = (id: string): Applicant => ({ ...base, id, stage: 'HIRED' })
    const seats = (applicants: Applicant[]) => {
      const [row] = getPositionInsights([{ ...position, requiredCount: 2 }], applicants, TODAY)
      return [row!.hiredCount, row!.requiredCount, row!.seats]
    }
    expect(seats([])).toEqual([0, 2, [false, false]])
    expect(seats([hired('a')])).toEqual([1, 2, [true, false]])
    expect(seats([hired('a'), hired('b'), hired('c')])).toEqual([3, 2, [true, true]])
  })

  test(`draws no seats for a goal of more than ${MAX_SEATS}, however large, and keeps its number`, () => {
    const row = (requiredCount: number) =>
      getPositionInsights([{ ...position, requiredCount }], [], TODAY)[0]!
    expect(MAX_SEATS).toBe(8)
    expect(row(8).seats).toEqual(Array(8).fill(false))
    expect(row(9).seats).toEqual([])
    // 2 ** 32 is one more than an array can hold: a seat each would throw.
    expect(row(4294967296)).toMatchObject({ seats: [], requiredCount: 4294967296 })
  })

  test('counts the days since the last move into the stage and shows the longest', () => {
    const interview = move(base, 'INTERVIEW', 14)
    expect(cells([interview])).toEqual([
      [0, undefined, false],
      [1, 10, false],
      [0, undefined, false],
    ])
    // Moved back to 서류검토 on the 20th: the stay there starts again.
    expect(cells([correct(interview, 'DOCUMENT_REVIEW', 20)])[0]).toEqual([1, 4, false])
    expect(cells([interview, { ...move(base, 'INTERVIEW', 4), id: 'older' }])[1]).toEqual([
      2,
      20,
      false,
    ])
    // A move dated after today, as when the clock was set back, has no number rather than a negative one.
    expect(cells([interview], day(10))[1]).toEqual([1, undefined, false])
  })

  test('without a move in the history counts 서류검토 from the application and gives the other stages no days', () => {
    // A date alone is the same day in every time zone the tests run in.
    const blank: Applicant = { ...base, appliedAt: day(1), timeline: [] }
    expect(cells([blank])[0]).toEqual([1, 23, false])
    expect(cells([{ ...blank, stage: 'INTERVIEW' }])[1]).toEqual([1, undefined, false])
    // One of two has no days: the other's are the longest known.
    expect(
      cells([
        { ...blank, stage: 'INTERVIEW' },
        { ...move(base, 'INTERVIEW', 14), id: 'known' },
      ])[1],
    ).toEqual([2, 10, false])
  })

  test(`marks a stay late after more than ${LATE_STAGE_DAYS} days: not on day 30, on day 31`, () => {
    const interview = applyStageTransition(base, 'INTERVIEW', '2026-11-24')
    expect(LATE_STAGE_DAYS).toBe(30)
    expect(cells([interview], '2026-12-24')[1]).toEqual([1, 30, false])
    expect(cells([interview], '2026-12-25')[1]).toEqual([1, 31, true])
  })

  test('counts those waiting in a stage: on hold stays, withdrawn and declined leave', () => {
    const interview = move(base, 'INTERVIEW', 14)
    expect(
      cells([
        setLifecycle(interview, 'ON_HOLD', '내부 일정 조정'),
        { ...setLifecycle(interview, 'WITHDRAWN', '타사 합류'), id: 'withdrawn' },
        { ...setLifecycle(move(interview, 'OFFER', 16), 'OFFER_DECLINED', '처우'), id: 'declined' },
      ]),
    ).toEqual([
      [0, undefined, false],
      [1, 10, false],
      [0, undefined, false],
    ])
  })

  test('shows a position with no applicants as empty seats and empty stages', () => {
    expect(getPositionInsights([position], [], TODAY)[0]).toMatchObject({
      hiredCount: 0,
      seats: [false, false, false],
      stages: [
        { count: 0, longestDays: undefined, late: false },
        { count: 0, longestDays: undefined, late: false },
        { count: 0, longestDays: undefined, late: false },
      ],
    })
    expect(getPositionInsights([], createSeedApplicants(30, TODAY), TODAY)).toEqual([])
  })
})

test('countReasons groups equal reasons, most frequent first, ties in 가나다 order', () => {
  expect(
    countReasons(['타사 합류', '복지', '타사 합류', '가족 사정', '복지', '타사 합류']),
  ).toEqual([
    { reason: '타사 합류', count: 3 },
    { reason: '복지', count: 2 },
    { reason: '가족 사정', count: 1 },
  ])
  expect(countReasons(['나', '가'])).toEqual([
    { reason: '가', count: 1 },
    { reason: '나', count: 1 },
  ])
  expect(countReasons([])).toEqual([])
})
