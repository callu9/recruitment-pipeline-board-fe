import { describe, expect, test } from 'vitest'
import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  type Applicant,
} from '../features/recruitment-board/model/applicant.types'
import {
  isTerminalStage,
  STAGE_EVALUATION_TYPES,
  STAGES,
} from '../features/recruitment-board/model/stages'
import { getApplicantWork } from '../features/recruitment-board/model/applicantWork'
import { getWorkDueDates } from '../features/recruitment-board/model/workspaceSelectors'
import { createSeedApplicants, createSeedPositions, SEED_REQUIREMENTS } from './seedApplicants'

describe('createSeedApplicants', () => {
  test('uses Korean applicant names and Korean role names shared with the positions', () => {
    const names = createSeedApplicants(1000).map(({ name }) => name)

    expect(names[0]).toBe('김민지')
    expect(names.every((name) => /^[가-힣]{3}$/.test(name))).toBe(true)
    expect(names.filter((name) => APPLICANT_OWNERS.some((owner) => owner === name))).toEqual([])
    expect(APPLICANT_ROLES).toEqual([
      '프론트엔드 개발자',
      '백엔드 개발자',
      '프로덕트 디자이너',
      '프로덕트 매니저',
      '데이터 분석가',
      'QA 엔지니어',
    ])
    expect(createSeedPositions().map(({ title, role }) => [title, role])).toEqual(
      APPLICANT_ROLES.map((role) => [role, role]),
    )
  })

  test('spreads the default 30 unevenly over the stages and keeps that ratio at 1,000', () => {
    const count = (applicants: Applicant[]) =>
      Object.fromEntries(
        STAGES.map(({ code }) => [code, applicants.filter(({ stage }) => stage === code).length]),
      )
    const base = count(createSeedApplicants())
    const large = count(createSeedApplicants(1000))

    expect(base).toEqual({ DOCUMENT_REVIEW: 9, INTERVIEW: 7, OFFER: 4, HIRED: 3, REJECTED: 7 })
    for (const { code } of STAGES)
      expect(Math.abs(large[code] / 1000 - base[code] / 30)).toBeLessThan(0.01)
  })

  test.each([30, 1000])(
    'keeps evaluations, schedules and remaining work consistent with the stage of %i applicants',
    (size) => {
      const today = '2026-12-22'
      const order = STAGES.map(({ code }) => code)
      for (const applicant of createSeedApplicants(size, today)) {
        const { stage, evaluations = [], schedule, timeline = [] } = applicant
        // A rejected applicant has evaluations up to the stage they were rejected from, others up to the current stage.
        const reached = stage === 'REJECTED' ? timeline.at(-1)!.fromStage! : stage
        expect(evaluations.map(({ type }) => type)).toEqual(
          order
            .slice(0, order.indexOf(reached) + 1)
            .flatMap((code) => STAGE_EVALUATION_TYPES[code] ?? []),
        )
        for (const evaluation of evaluations) {
          if (evaluation.type === STAGE_EVALUATION_TYPES[stage]) continue
          expect(evaluation).toMatchObject({ status: 'SUBMITTED', active: false })
          expect(evaluation.result).toBeTruthy()
        }
        if (isTerminalStage(stage)) {
          // A closed applicant has no stage work left and no sentence that reads as still in progress; a hired one has the day they start.
          expect(applicant.nextAction).toBeUndefined()
          expect(applicant.dueDate).toBeUndefined()
          // The talent pool has the day to be contacted again.
          expect(getWorkDueDates(applicant)).toEqual(
            stage === 'HIRED'
              ? [applicant.employment!.plannedStartDate]
              : applicant.reconnectDate
                ? [applicant.reconnectDate]
                : [],
          )
          expect(
            [
              applicant.note,
              ...(applicant.notes ?? []).map(({ text }) => text),
              ...evaluations.flatMap(({ judgements = [] }) => judgements.map(({ note }) => note)),
            ].join(' '),
          ).not.toMatch(/다음|예정|필요/)
        }
        // No interview record before the interview stage; a past stage keeps it as a completed one.
        if (!timeline.some(({ toStage }) => toStage === 'INTERVIEW')) expect(schedule).toBeNull()
        else if (stage !== 'INTERVIEW')
          expect(schedule).toMatchObject({ status: 'COMPLETED', active: false })
        if (schedule) expect(schedule.date < today).toBe(schedule.status === 'COMPLETED')
        if (evaluations.find(({ type }) => type === 'INTERVIEW')?.status === 'SUBMITTED')
          expect(schedule?.status).toBe('COMPLETED')
      }
    },
  )

  test.each([30, 1000])(
    'judges every requirement of the position in each submitted evaluation of %i applicants',
    (size) => {
      const today = '2026-12-22'
      const positions = createSeedPositions(today)
      for (const { requirements } of positions) {
        expect(requirements?.must).toHaveLength(3)
        expect([1, 2]).toContain(requirements?.nice.length)
      }
      const results = new Set<string>()
      for (const applicant of createSeedApplicants(size, today)) {
        const { must, nice } = positions.find(
          ({ id }) => id === applicant.positionId,
        )!.requirements!
        const rejectedFrom =
          applicant.stage === 'REJECTED' ? applicant.timeline!.at(-1)!.fromStage : undefined
        for (const evaluation of applicant.evaluations ?? []) {
          expect(evaluation).not.toHaveProperty('score')
          expect(evaluation).not.toHaveProperty('comment')
          if (evaluation.status !== 'SUBMITTED') {
            expect(evaluation.judgements).toBeUndefined()
            expect(evaluation.result).toBeUndefined()
            continue
          }
          const { judgements = [], result } = evaluation
          expect(judgements.map(({ requirement }) => requirement)).toEqual([...must, ...nice])
          // A stage the applicant moved on from was passed; the one they were rejected from failed on a must.
          if (evaluation.active === false)
            expect(result).toBe(
              STAGE_EVALUATION_TYPES[rejectedFrom ?? applicant.stage] === evaluation.type
                ? 'FAIL'
                : 'PASS',
            )
          expect(result).toBe(
            judgements.slice(0, must.length).some(({ verdict }) => verdict === 'UNMET')
              ? 'FAIL'
              : 'PASS',
          )
          results.add(result!)
          // Every verdict follows the résumé: the applicant's years and skills against what the requirement asks.
          const { experienceYears: years, skills } = applicant
          const asked = [
            ...SEED_REQUIREMENTS[applicant.role].must,
            ...SEED_REQUIREMENTS[applicant.role].nice,
          ]
          judgements.forEach(({ verdict, note }, order) => {
            const [, needed, ...names] = asked[order]!
            const skill = names.find((name) => skills.includes(name))
            const seen = `${verdict} ${note ?? ''}`
            if (years < needed) expect(seen).toBe(`UNMET 경력 ${years}년`)
            else if (!names.length || skill)
              expect(seen).toBe(`MET ${needed ? `경력 ${years}년` : `이력서 · ${skill}`}`)
            // Not on the résumé: unknown at the document stage, and for a nice-to-have at any stage.
            else if (evaluation.type === 'SCREEN' || order >= must.length)
              expect(seen).toBe('UNKNOWN ')
            // The interview settles a must the résumé left open; only a failed one leaves it unmet.
            else
              expect(seen).toBe(
                verdict === 'UNMET' ? 'UNMET 실무 경험 확인 안 됨' : 'MET 면접 확인',
              )
          })
        }
      }
      expect([...results].sort()).toEqual(['FAIL', 'PASS'])
    },
  )

  test('keeps the interview pass of the applicant rejected at the offer, with the offer as the reason', () => {
    const kang = createSeedApplicants(30, '2026-12-22').find(({ name }) => name === '강동현')!
    expect(kang.timeline!.at(-1)).toMatchObject({
      fromStage: 'OFFER',
      toStage: 'REJECTED',
      rejectionReason: '처우 조건 불일치',
    })
    expect(kang.rejectionReason).toBe('처우 조건 불일치')
    expect(kang.evaluations!.at(-1)).toMatchObject({ type: 'INTERVIEW', result: 'PASS' })
  })

  test.each([30, 1000])(
    'gives each of %i applicants a résumé: company, skills of the role, source, links, salary and start date',
    (size) => {
      const today = '2026-12-22'
      const positions = createSeedPositions(today)
      expect(positions.map(({ department }) => department)).toEqual([
        '웹플랫폼팀',
        '플랫폼팀',
        '디자인팀',
        '제품팀',
        '데이터팀',
        '품질팀',
      ])
      const applicants = createSeedApplicants(size, today)
      for (const applicant of applicants) {
        expect(applicant.currentCompany).toMatch(/^[가-힣 ]{2,}$/)
        expect(applicant.skills.length).toBeGreaterThanOrEqual(2)
        expect(applicant.skills.length).toBeLessThanOrEqual(4)
        expect(new Set(applicant.skills).size).toBe(applicant.skills.length)
        expect(['직접 지원', '직원 추천', '채용 플랫폼', '헤드헌터']).toContain(applicant.source)
        if (applicant.source === '헤드헌터')
          expect(applicant.experienceYears).toBeGreaterThanOrEqual(5)
        expect(applicant.resumeUrl).toBe(`https://example.com/resumes/${applicant.id}.pdf`)
        expect(applicant.portfolioUrl).toBe(
          ['프론트엔드 개발자', '프로덕트 디자이너'].includes(applicant.role)
            ? `https://example.com/portfolios/${applicant.id}`
            : undefined,
        )
        expect(applicant.desiredSalary! % 100).toBe(0)
        expect(applicant.desiredSalary).toBeGreaterThanOrEqual(3400)
        expect(applicant.availableFrom! > today).toBe(true)
        // The old one-line note is now two dated memos with an author, and the history starts with how they applied.
        expect(applicant.note).toBe('')
        expect(applicant.notes).toHaveLength(2)
        for (const note of applicant.notes!)
          expect(note).toMatchObject({
            author: applicant.owner,
            createdAt: applicant.timeline!.at(-1)!.at,
          })
        expect(applicant.timeline![0]!.label).toBe(`지원 · ${applicant.source}`)
      }
      if (size === 30)
        expect(new Set(applicants.map(({ currentCompany }) => currentCompany)).size).toBe(30)
    },
  )

  test.each([30, 1000])(
    'gives offer-stage applicants an offer and hired ones a start date, in step with the card, for %i applicants',
    (size) => {
      const today = '2026-12-22'
      const statuses = new Set<string>()
      for (const applicant of createSeedApplicants(size, today)) {
        const { stage, offer, employment, schedule } = applicant
        const work = getApplicantWork(applicant, today)
        if (stage === 'OFFER') {
          statuses.add(offer!.status)
          expect(offer!.conditions).toMatch(/^연봉 [\d,]+만 원/)
          if (offer!.status === 'SENT') {
            // Sent: the card asks for the answer by the offer's own response date.
            expect(offer!.proposedAt < today).toBe(true)
            expect(work).toMatchObject({ label: '오퍼 응답 확인', dueDate: offer!.responseDueDate })
            expect(applicant.dueDate).toBe(offer!.responseDueDate)
          } else {
            // Still a draft: the card's date is the day it is to be proposed.
            expect(work).toMatchObject({ label: '오퍼 준비', dueDate: offer!.proposedAt })
            expect(offer!.responseDueDate > offer!.proposedAt).toBe(true)
          }
        } else if (stage === 'HIRED') {
          expect(offer).toMatchObject({ status: 'ACCEPTED' })
          expect(employment!.plannedStartDate >= applicant.availableFrom!).toBe(true)
          expect(employment!.actualStartDate).toBe('')
          expect(work).toMatchObject({ label: '입사 확인', dueDate: employment!.plannedStartDate })
        } else {
          expect(offer).toBeUndefined()
          expect(employment).toBeUndefined()
        }
        // An interview has a place: a link for a video one, a room otherwise.
        if (schedule)
          expect(schedule.location).toMatch(
            schedule.format === 'VIDEO' ? /^https:\/\/example\.com\/meet\// : /^본사 /,
          )
      }
      expect([...statuses].sort()).toEqual(['DRAFT', 'SENT'])
    },
  )

  test('keeps the default demo compact with distinct names and all roles and stages', () => {
    const applicants = createSeedApplicants(undefined, '2026-10-07')

    expect(applicants).toHaveLength(30)
    expect(new Set(applicants.map(({ name }) => name)).size).toBe(applicants.length)
    expect(new Set(applicants.map(({ role }) => role))).toEqual(new Set(APPLICANT_ROLES))
    expect(new Set(applicants.map(({ stage }) => stage))).toEqual(
      new Set(STAGES.map(({ code }) => code)),
    )
    expect(applicants.some(({ schedule }) => schedule?.date === '2026-10-07')).toBe(true)
    expect(applicants.some(({ stage, schedule }) => stage === 'INTERVIEW' && !schedule)).toBe(true)
  })

  test.each([30, 1000])(
    'archives the same five rejected applicants of %i, three of them in the talent pool, on the day they were rejected',
    (size) => {
      const kept = createSeedApplicants(size, '2026-12-24').filter(
        ({ archivedAt, talentPool, reconnectDate }) => archivedAt || talentPool || reconnectDate,
      )
      expect(
        kept.map(({ id, name, stage, archivedAt, talentPool = false, reconnectDate = '' }) =>
          [id, name, stage, archivedAt, talentPool, reconnectDate].join(' '),
        ),
      ).toEqual([
        // 재연락일: 어제, 22일 뒤, 39일 뒤.
        'applicant-005 강채원 REJECTED 2026-12-12 true 2026-12-23',
        'applicant-008 장예린 REJECTED 2026-12-05 true 2027-01-15',
        'applicant-013 신지훈 REJECTED 2026-12-03 false ',
        'applicant-022 문준영 REJECTED 2026-11-27 false ',
        'applicant-030 강동현 REJECTED 2026-12-21 true 2027-02-01',
      ])
      // Archiving added no line to the history: it still ends with the rejection, on the archive day.
      for (const { archivedAt, timeline = [] } of kept)
        expect(timeline.at(-1)).toMatchObject({ toStage: 'REJECTED', at: archivedAt })
    },
  )

  test('creates the same applicants for the same size', () => {
    expect(createSeedApplicants(240)).toEqual(createSeedApplicants(240))
  })

  test('accepts an injected local date for deterministic operational dates', () => {
    const applicants = createSeedApplicants(2, '2026-09-07')

    expect(applicants[1]?.schedule?.date).toBe('2026-09-07')
    expect(applicants[0]?.dueDate).toBe('2026-09-05')
  })

  test('preserves requested size, unique IDs, and role and stage cycles', () => {
    const applicants = createSeedApplicants(13, '2026-12-22')

    expect(applicants).toHaveLength(13)
    expect(new Set(applicants.map(({ id }) => id))).toHaveLength(13)
    expect(applicants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'applicant-001',
          role: APPLICANT_ROLES[0],
          appliedAt: '2026-12-15T09:00:00.000Z',
          stage: STAGES[0].code,
          email: 'applicant1@example.com',
          phone: '010-1000-1000',
        }),
        expect.objectContaining({
          id: 'applicant-007',
          role: APPLICANT_ROLES[0],
          appliedAt: '2026-11-03T09:00:00.000Z',
          stage: STAGES[1].code,
          email: 'applicant7@example.com',
          phone: '010-1006-1042',
        }),
      ]),
    )
  })

  test('creates 1,000 applicants with unique IDs', () => {
    const applicants = createSeedApplicants(1000)

    expect(applicants).toHaveLength(1000)
    expect(new Set(applicants.map(({ id }) => id))).toHaveLength(1000)
    expect(new Set(applicants.map(({ name }) => name)).size).toBe(1000)
    expect(applicants[0]).toMatchObject({ id: 'applicant-001', stage: STAGES[0].code })
    expect(applicants[999]).toMatchObject({ id: 'applicant-1000' })
  })

  test('builds every date relative to today with ordered stage transitions', () => {
    const today = '2026-12-22'
    const applicants = createSeedApplicants(undefined, today)

    for (const { appliedAt, timeline = [] } of applicants) {
      const appliedDay = appliedAt.slice(0, 10)
      expect(appliedDay < today).toBe(true)
      const dates = timeline.map(({ at }) => at)
      expect(dates).toEqual([...dates].sort())
      expect(dates.every((at) => at >= appliedDay && at <= today)).toBe(true)
      timeline.slice(1).forEach(({ fromStage }, index) => {
        expect(fromStage).toBe(timeline[index].toStage)
      })
    }
    expect(applicants.filter(({ stage }) => stage === 'REJECTED')).toSatisfy(
      (rejected: typeof applicants) =>
        new Set(rejected.map(({ timeline }) => timeline?.at(-1)?.fromStage)).size > 1,
    )
    expect(applicants.every(({ timeline = [], stage }) => timeline.at(-1)?.toStage === stage)).toBe(
      true,
    )
  })

  test('sets open position deadlines after today and closed ones before', () => {
    const today = '2026-12-22'
    for (const { status, deadline } of createSeedPositions(today)) {
      expect(status === 'CLOSED' ? deadline < today : deadline > today).toBe(true)
    }
  })
})
