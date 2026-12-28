import type { Applicant, Position } from './applicant.types'
import { dayNumber } from './applicantSelectors'
import {
  getLocalDateString,
  hasLeft,
  isHired,
  isInProgress,
  isTerminalStage,
  STAGES,
} from './stages'
import { getPositionSummaries } from './workspaceSelectors'

/** A stay in a stage longer than this many days shows as late. */
export const LATE_STAGE_DAYS = 30

/** A goal of more people than this shows its number only. A goal has no upper limit, and a seat each can be more than a page or an array holds. Eight fit on one line at 1280px. */
export const MAX_SEATS = 8

/** The stages an applicant goes through before a result: 서류검토, 면접, 처우협의. */
export const REPORT_STAGES = STAGES.filter(({ code }) => !isTerminalStage(code))

export function countReasons(reasons: string[]) {
  const counts = new Map<string, number>()
  for (const reason of reasons) counts.set(reason, (counts.get(reason) ?? 0) + 1)
  return [...counts]
    .map(([reason, count]) => ({ reason, count }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason, 'ko'))
}

/** Days since the last move into the current stage. Without that record 서류검토 counts from the application and the other stages have no number. */
function getDaysInStage(applicant: Applicant, today: string) {
  const since =
    applicant.timeline?.findLast((event) => event.toStage === applicant.stage)?.at ??
    (applicant.stage === 'DOCUMENT_REVIEW' ? applicant.appliedAt : undefined)
  // No record, or one dated after today, is no number: NaN fails the comparison too.
  const days = since === undefined ? NaN : dayNumber(today) - dayNumber(since)
  return days >= 0 ? days : undefined
}

/** One seat per person of the goal, filled for each one hired. More hired than the goal fills them all. No seats above MAX_SEATS. */
const getSeats = ({ requiredCount, hiredCount }: { requiredCount: number; hiredCount: number }) =>
  requiredCount > MAX_SEATS
    ? []
    : Array.from({ length: requiredCount }, (_, seat) => seat < hiredCount)

const STATUS_ORDER: Position['status'][] = ['OPEN', 'PAUSED', 'CLOSED']

/** Rows of the positions tab: hiring first, then paused, then closed, and in one status the earliest deadline first, then by title. Only a position that is hiring can be late. The seats are the report's. */
export function getPositionRows(
  positions: Position[],
  applicants: Applicant[],
  today = getLocalDateString(),
) {
  return getPositionSummaries(positions, applicants)
    .sort(
      (a, b) =>
        STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) ||
        a.deadline.localeCompare(b.deadline) ||
        a.title.localeCompare(b.title, 'ko'),
    )
    .map((position) => ({
      ...position,
      seats: getSeats(position),
      late: position.status === 'OPEN' && position.deadline < today,
    }))
}

/** Rows of the position table, earliest deadline first: how many are hired of the goal, and how many wait in each stage and for how long. */
export function getPositionInsights(
  positions: Position[],
  applicants: Applicant[],
  today = getLocalDateString(),
) {
  return getPositionSummaries(positions, applicants)
    .sort((a, b) => a.deadline.localeCompare(b.deadline) || a.title.localeCompare(b.title, 'ko'))
    .map((position) => ({
      ...position,
      seats: getSeats(position),
      stages: REPORT_STAGES.map(({ code }) => {
        const days = applicants
          .filter(
            (applicant) =>
              applicant.positionId === position.id &&
              applicant.stage === code &&
              isInProgress(applicant),
          )
          .map((applicant) => getDaysInStage(applicant, today))
        const known = days.filter((value) => value !== undefined)
        const longestDays = known.length ? Math.max(...known) : undefined
        return {
          count: days.length,
          longestDays,
          late: longestDays !== undefined && longestDays > LATE_STAGE_DAYS,
        }
      }),
    }))
}

/** Rows of the stage table: of the applicants who entered a stage, how many passed it, are in it or ended there, and why. Each applicant counts once in a stage. */
export function getStageInsights(applicants: Applicant[]) {
  const rows = REPORT_STAGES.map(({ code, label }) => ({
    stage: code,
    label,
    passed: 0,
    active: 0,
    ended: 0,
    reasons: [] as string[],
    dwellDays: [] as number[],
  }))
  const hiringDays: number[] = []
  const daysBetween = (start: string, end: string) =>
    (Date.parse(end) - Date.parse(start)) / 86400000
  for (const applicant of applicants) {
    const rejected = applicant.stage === 'REJECTED'
    // A rejected applicant ended in the stage the last real rejection came from. Without that record they are in no stage: the current stage does not say where they were.
    const reached = rejected
      ? applicant.timeline?.findLast((event) => event.toStage === 'REJECTED' && !event.correction)
          ?.fromStage
      : applicant.stage
    // The stages before the one reached were passed, a skipped one included.
    const order = STAGES.findIndex(({ code }) => code === reached)
    rows.forEach((row, index) => {
      if (index < order) row.passed += 1
      else if (index === order && (rejected || hasLeft(applicant))) {
        row.ended += 1
        const reason = rejected ? applicant.rejectionReason : applicant.lifecycleReason
        if (reason) row.reasons.push(reason)
      } else if (index === order) row.active += 1
    })

    // Days to 최종합격 are of those hired now, up to their last real move there: a record that names the stage it left and is not a correction. A hire that a correction took back leaves no number.
    const hiredAt =
      isHired(applicant) &&
      applicant.timeline?.findLast(
        (event) => event.fromStage && event.toStage === 'HIRED' && !event.correction,
      )?.at
    if (hiredAt) {
      const days = daysBetween(applicant.appliedAt, hiredAt)
      if (Number.isFinite(days) && days >= 0) hiringDays.push(days)
    }

    // Stays measured from the history: a stay ends with the move out of the stage, and a correction is not a stay.
    let previous = applicant.timeline?.find(
      (event) => !event.fromStage && event.toStage === 'DOCUMENT_REVIEW',
    )
    for (const event of applicant.timeline ?? []) {
      if (!event.fromStage || !event.toStage) continue
      if (!event.correction && previous?.toStage === event.fromStage && !previous.correction) {
        const days = daysBetween(previous.at, event.at)
        if (Number.isFinite(days) && days >= 0)
          rows.find(({ stage }) => stage === event.fromStage)?.dwellDays.push(days)
      }
      previous = event
    }
  }
  const average = (values: number[]) =>
    values.length
      ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
      : undefined
  const longest = Math.max(...rows.map((row) => row.passed + row.active + row.ended))
  return {
    /** Average days from the application to 최종합격 of those hired now; undefined when nobody is. */
    hiringDays: average(hiringDays),
    stages: rows.map(({ reasons, dwellDays, ...row }) => {
      const decided = row.passed + row.ended
      return {
        ...row,
        /** Bar length: the stage the most applicants entered is 1. */
        share: longest ? (row.passed + row.active + row.ended) / longest : 0,
        /** Passed of those with an outcome, in whole percent; undefined when nobody has one. */
        passRate: decided ? Math.round((row.passed / decided) * 100) : undefined,
        averageDays: average(dwellDays),
        reasons: countReasons(reasons),
      }
    }),
  }
}
