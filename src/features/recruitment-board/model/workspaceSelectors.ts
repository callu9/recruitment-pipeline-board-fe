import type { Applicant, ApplicantRole, Position } from './applicant.types'
import {
  canRecordEmployment,
  hasActiveOffer,
  isHired,
  getLocalDateString,
  STAGE_EVALUATION_TYPES,
  isTerminalStage,
} from './stages'

function localDateValue(value: Date) {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

export { getLocalDateString }

export function getWorkspaceWeekDays(today = getLocalDateString()) {
  const [year, month, date] = today.split('-').map(Number)
  const start = new Date(year, month - 1, date)
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return localDateValue(day)
  })
}

export interface WorkspaceFilters {
  name: string
  /** Only an old ?role= link sets it: it stands for that role's position (getSelectedPositionId). */
  role: ApplicantRole | 'ALL'
  positionId: string
  /** The applicants tab only: applicants owned by the acting user. On by default. */
  mine: boolean
  /** The applicants tab only: late or due today. */
  urgent: boolean
  /** The applicants tab only: the list also shows ended applicants and the board opens the ended columns. */
  closed: boolean
}

export const EMPTY_FILTERS: WorkspaceFilters = {
  name: '',
  role: 'ALL',
  positionId: '',
  mine: true,
  urgent: false,
  closed: false,
}

export type ApplicantPageSize = 20 | 50 | 100

/** One page of rows: of applicants in the applicants list, of archive rows in the archive. */
export function paginateApplicants<T>(applicants: T[], page: number, pageSize: ApplicantPageSize) {
  const total = applicants.length
  const totalPages = Math.ceil(total / pageSize)
  const validPage = Math.min(Math.max(page, 1), Math.max(totalPages, 1))
  const start = (validPage - 1) * pageSize
  return {
    items: applicants.slice(start, start + pageSize),
    page: validPage,
    totalPages,
    total,
    from: total ? start + 1 : 0,
    to: Math.min(start + pageSize, total),
  }
}

export interface CalendarEvent {
  id: string
  applicantId: string
  applicantName: string
  role: ApplicantRole
  owner: string
  date: string
  /** The start of an interview. A deadline has a day but no time. */
  time?: string
  type: 'INTERVIEW' | 'EVALUATION' | 'OFFER' | 'START_DATE' | 'FOLLOW_UP'
  label: string
}

export function isArchiveOrTalentPool(applicant: Applicant) {
  return Boolean(applicant.archivedAt || applicant.talentPool)
}

export function isRecruiting(applicant: Applicant) {
  return (
    !applicant.archivedAt &&
    !isTerminalStage(applicant.stage) &&
    (!applicant.lifecycle || applicant.lifecycle === 'ACTIVE')
  )
}

export function isActiveEvaluation(
  applicant: Applicant,
  evaluation: NonNullable<Applicant['evaluations']>[number],
) {
  return (
    isRecruiting(applicant) &&
    evaluation.active !== false &&
    evaluation.type === STAGE_EVALUATION_TYPES[applicant.stage]
  )
}

export function hasActiveSchedule(applicant: Applicant) {
  return (
    isRecruiting(applicant) &&
    applicant.stage === 'INTERVIEW' &&
    applicant.schedule &&
    applicant.schedule.active !== false &&
    !['COMPLETED', 'CANCELLED', 'NO_SHOW', 'POSTPONED'].includes(
      applicant.schedule.status ?? 'PLANNED',
    )
  )
}

/** The earliest active evaluation still to be written; the evaluation shortcut and queue date both use it. */
export function getCurrentPendingEvaluation(applicant: Applicant) {
  return applicant.evaluations
    ?.filter(
      (evaluation) => isActiveEvaluation(applicant, evaluation) && evaluation.status === 'PENDING',
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
}

export function isPendingOfferResponse(applicant: Applicant) {
  return hasActiveOffer(applicant) && applicant.offer?.status === 'SENT'
}
export function isPendingStart(applicant: Applicant) {
  return (
    canRecordEmployment(applicant) &&
    applicant.employment?.active !== false &&
    Boolean(applicant.employment?.plannedStartDate) &&
    !applicant.employment?.actualStartDate
  )
}
export function isPendingFollowUp(
  applicant: Applicant,
  task: NonNullable<Applicant['followUps']>[number],
) {
  // An archived talent-pool record can still be re-contacted; the follow-ups its contacts create stay in the queues.
  return (
    (!applicant.archivedAt ||
      (applicant.talentPool && applicant.contacts?.some(({ id }) => id === task.id))) &&
    task.active !== false &&
    !task.done &&
    (!task.id.startsWith('handoff-') || (applicant.stage === 'HIRED' && hasActiveOffer(applicant)))
  )
}

/** The evaluations to write whose date is a deadline. An interview evaluation is due on the interview day, so it has none while the interview is still to be scheduled. */
function getDueEvaluations(applicant: Applicant) {
  return needsInterviewSchedule(applicant)
    ? []
    : (applicant.evaluations ?? []).filter(
        (evaluation) =>
          isActiveEvaluation(applicant, evaluation) && evaluation.status === 'PENDING',
      )
}

export function getWorkDueDates(applicant: Applicant) {
  return [
    ...(isRecruiting(applicant) && applicant.dueDate ? [applicant.dueDate] : []),
    ...getDueEvaluations(applicant).map((evaluation) => evaluation.dueDate),
    ...(applicant.followUps ?? [])
      .filter((task) => isPendingFollowUp(applicant, task))
      .map((task) => task.dueDate),
    ...(isPendingOfferResponse(applicant) ? [applicant.offer!.responseDueDate] : []),
    ...(isPendingStart(applicant) ? [applicant.employment!.plannedStartDate] : []),
    ...(applicant.talentPool && applicant.reconnectDate ? [applicant.reconnectDate] : []),
  ]
    .filter(Boolean)
    .sort()
}

export function isOverdue(applicant: Applicant, today = getLocalDateString()) {
  return getWorkDueDates(applicant).some((date) => date < today)
}

export function hasPendingEvaluation(applicant: Applicant) {
  return (applicant.evaluations ?? []).some(
    (evaluation) => isActiveEvaluation(applicant, evaluation) && evaluation.status === 'PENDING',
  )
}

export function getTodayInterviews(applicants: Applicant[], today = getLocalDateString()) {
  return applicants.filter(
    (applicant) => hasActiveSchedule(applicant) && applicant.schedule?.date === today,
  )
}

export function getMissingEvaluations(applicants: Applicant[]) {
  return applicants.filter(
    (applicant) => !isTerminalStage(applicant.stage) && hasPendingEvaluation(applicant),
  )
}

export function needsInterviewSchedule(applicant: Applicant) {
  return (
    isRecruiting(applicant) &&
    applicant.stage === 'INTERVIEW' &&
    applicant.schedule?.status !== 'COMPLETED' &&
    !hasActiveSchedule(applicant)
  )
}
export function getUnscheduledApplicants(applicants: Applicant[]) {
  return applicants.filter(needsInterviewSchedule)
}
export function getDueOfferResponses(applicants: Applicant[], today = getLocalDateString()) {
  return applicants.filter(
    (applicant) => isPendingOfferResponse(applicant) && applicant.offer!.responseDueDate <= today,
  )
}
export function getDueStartConfirmations(applicants: Applicant[], today = getLocalDateString()) {
  return applicants.filter(
    (applicant) => isPendingStart(applicant) && applicant.employment!.plannedStartDate <= today,
  )
}

export function getTodayActionableApplicants(
  applicants: Applicant[],
  today = getLocalDateString(),
) {
  const queued = [
    ...getTodayInterviews(applicants, today),
    ...getMissingEvaluations(applicants),
    ...applicants.filter((applicant) => isOverdue(applicant, today)),
    ...getUnscheduledApplicants(applicants),
    ...getDueOfferResponses(applicants, today),
    ...getDueStartConfirmations(applicants, today),
    // An archived applicant is worked on again only once a follow-up has come due, as with the day to be contacted again.
    ...applicants.filter((applicant) =>
      applicant.followUps?.some(
        (task) =>
          isPendingFollowUp(applicant, task) && (!applicant.archivedAt || task.dueDate <= today),
      ),
    ),
    ...applicants.filter(
      (applicant) =>
        applicant.talentPool && applicant.reconnectDate && applicant.reconnectDate <= today,
    ),
  ]
  return [...new Map(queued.map((applicant) => [applicant.id, applicant])).values()]
}

export function getCalendarEvents(applicants: Applicant[]): CalendarEvent[] {
  const events: CalendarEvent[] = []
  for (const applicant of applicants) {
    if (applicant.talentPool && applicant.reconnectDate)
      events.push({
        id: `reconnect-${applicant.id}`,
        applicantId: applicant.id,
        applicantName: applicant.name,
        role: applicant.role,
        owner: applicant.owner ?? '미지정',
        date: applicant.reconnectDate,
        type: 'FOLLOW_UP',
        label: '인재풀 재연락',
      })
    for (const task of applicant.archivedAt ? (applicant.followUps ?? []) : []) {
      if (isPendingFollowUp(applicant, task))
        events.push({
          id: task.id,
          applicantId: applicant.id,
          applicantName: applicant.name,
          role: applicant.role,
          owner: applicant.owner ?? '미지정',
          date: task.dueDate,
          type: 'FOLLOW_UP',
          label: task.label,
        })
    }
    if (applicant.archivedAt) continue
    if (isPendingOfferResponse(applicant))
      events.push({
        id: `offer-response-${applicant.id}`,
        applicantId: applicant.id,
        applicantName: applicant.name,
        role: applicant.role,
        owner: applicant.owner ?? '미지정',
        date: applicant.offer!.responseDueDate,
        type: 'OFFER',
        label: '오퍼 응답 기한',
      })
    if (isPendingStart(applicant))
      events.push({
        id: `start-${applicant.id}`,
        applicantId: applicant.id,
        applicantName: applicant.name,
        role: applicant.role,
        owner: applicant.owner ?? '미지정',
        date: applicant.employment!.plannedStartDate,
        type: 'START_DATE',
        label: '입사 예정',
      })
    for (const task of applicant.followUps ?? []) {
      if (isPendingFollowUp(applicant, task))
        events.push({
          id: task.id,
          applicantId: applicant.id,
          applicantName: applicant.name,
          role: applicant.role,
          owner: applicant.owner ?? '미지정',
          date: task.dueDate,
          type: 'FOLLOW_UP',
          label: task.label,
        })
    }
    if (!isRecruiting(applicant)) continue
    const owner = applicant.owner ?? '미지정'
    if (hasActiveSchedule(applicant) && applicant.schedule) {
      events.push({
        id: `${applicant.id}-interview`,
        applicantId: applicant.id,
        applicantName: applicant.name,
        role: applicant.role,
        owner,
        date: applicant.schedule.date,
        time: applicant.schedule.startTime,
        type: 'INTERVIEW',
        label: `${applicant.schedule.format === 'VIDEO' ? '화상' : '대면'} 면접`,
      })
    }
    for (const evaluation of getDueEvaluations(applicant)) {
      events.push({
        id: evaluation.id,
        applicantId: applicant.id,
        applicantName: applicant.name,
        role: applicant.role,
        // The recruiter who owns the applicant writes the evaluation, whoever it was planned for.
        owner,
        date: evaluation.dueDate,
        type: 'EVALUATION',
        label: '평가 마감',
      })
    }
    // Until the offer is sent, the stage's due date is when to prepare it. A sent offer is already on the calendar by its own response date, and an accepted one has nothing left.
    if (
      applicant.stage === 'OFFER' &&
      applicant.dueDate &&
      !isPendingOfferResponse(applicant) &&
      applicant.offer?.status !== 'ACCEPTED'
    ) {
      events.push({
        id: `${applicant.id}-offer`,
        applicantId: applicant.id,
        applicantName: applicant.name,
        role: applicant.role,
        owner,
        date: applicant.dueDate,
        type: 'OFFER',
        label: '오퍼 준비',
      })
    }
  }
  // A day lists its deadlines first, in the order they were found, then its interviews by time.
  return events.sort(
    (a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''),
  )
}

export function getPositionSummaries(positions: Position[], applicants: Applicant[]) {
  return positions.map((position) => {
    const matching = applicants.filter((applicant) => applicant.positionId === position.id)
    return {
      ...position,
      applicantCount: matching.length,
      hiredCount: matching.filter(isHired).length,
      startedCount: matching.filter(
        (applicant) =>
          applicant.employment?.active !== false && applicant.employment?.actualStartDate,
      ).length,
      activeCount: matching.filter((applicant) => isRecruiting(applicant)).length,
    }
  })
}

export function formatWorkspaceDate(value?: string) {
  return value ? getLocalDateString(value).replaceAll('-', '.') : '미정'
}
