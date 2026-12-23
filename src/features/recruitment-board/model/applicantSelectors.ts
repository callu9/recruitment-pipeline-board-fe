import {
  EVALUATION_RESULT_LABELS,
  OFFER_STATUS_LABELS,
  SCHEDULE_STATUS_LABELS,
  type Applicant,
  type ApplicantEvaluation,
  type ApplicantRole,
  type ApplicantStage,
  type EvaluationType,
  type Position,
  type RequirementJudgement,
} from './applicant.types'
import { getApplicantWork, getPrimaryOperationTitles } from './applicantWork'
import {
  evaluationSaveLabel,
  getCurrentStageEvaluation,
  getLocalDateString,
  isTerminalStage,
  STAGES,
} from './stages'
import { stageLabelForEvaluation } from './viewLabels'
import {
  formatWorkspaceDate,
  getCurrentPendingEvaluation,
  getPositionSummaries,
  getWorkDueDates,
  hasActiveSchedule,
  isPendingFollowUp,
  isRecruiting,
  type WorkspaceFilters,
} from './workspaceSelectors'

export interface ApplicantFilters {
  nameQuery: string
  role: ApplicantRole | 'ALL'
}

export function filterApplicants(
  applicants: Applicant[],
  { nameQuery, role }: ApplicantFilters,
): Applicant[] {
  const normalizedNameQuery = nameQuery.trim().toLowerCase()

  return applicants.filter(
    (applicant) =>
      applicant.name.trim().toLowerCase().includes(normalizedNameQuery) &&
      (role === 'ALL' || applicant.role === role),
  )
}

export function getApplicantRoles(applicants: Applicant[]): ApplicantRole[] {
  return [...new Set(applicants.map((applicant) => applicant.role))]
}

export function groupApplicantsByStage(
  applicants: Applicant[],
): Record<ApplicantStage, Applicant[]> {
  const grouped = {} as Record<ApplicantStage, Applicant[]>
  for (const { code } of STAGES) grouped[code] = []

  for (const applicant of applicants) grouped[applicant.stage].push(applicant)

  return grouped
}

/** MM.DD of a stored date or timestamp. */
export function shortDate(value: string) {
  return getLocalDateString(value).slice(5).replace('-', '.')
}

const dayNumber = (date: string) => {
  const [y, m, d] = getLocalDateString(date).split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86400000
}

export interface ApplicantStatus {
  /** The work to do now, as getApplicantWork names it. */
  label: string
  /** When it is due: 'N일 지연', '오늘' (with the interview time), 'MM.DD', or '' without a date. */
  when: string
  tone: 'late' | 'today' | 'plain'
  /** Higher is more urgent: days late + 1, 1 for today, 0 for the rest. */
  rank: number
}

/** The status band of a card or list row, and the title of the detail's block. Null when nothing is pending; an ended stage has none unless `includeEnded`: only the detail keeps a closed applicant's open work. */
export function getApplicantStatus(
  applicant: Applicant,
  today = getLocalDateString(),
  includeEnded = false,
): ApplicantStatus | null {
  const work =
    !includeEnded && isTerminalStage(applicant.stage) ? null : getApplicantWork(applicant, today)
  if (!work) return null
  // A late applicant shows the oldest missed date, which need not be this work's own.
  const oldest = getWorkDueDates(applicant)[0]
  if (oldest && oldest < today) {
    const days = dayNumber(today) - dayNumber(oldest)
    return { label: work.label, when: `${days}일 지연`, tone: 'late', rank: days + 1 }
  }
  // 면접 일정 확인 is due on the interview day, so the band shows the interview time.
  const interview =
    work.label === '면접 일정 확인' && hasActiveSchedule(applicant) ? applicant.schedule : undefined
  const due = interview?.date ?? work.dueDate ?? oldest
  const isToday = (date?: string) => !!date && getLocalDateString(date) === today
  // Like a delay, "today" follows the oldest open date, which need not be this work's own.
  if (isToday(oldest) || isToday(due))
    return {
      label: work.label,
      when: interview && isToday(interview.date) ? `오늘 ${interview.startTime}` : '오늘',
      tone: 'today',
      rank: 1,
    }
  return { label: work.label, when: due ? shortDate(due) : '', tone: 'plain', rank: 0 }
}

/** Most urgent first: the longest delay, then what is due today, then the rest by newest application. */
export function sortByUrgency(applicants: Applicant[], today = getLocalDateString()) {
  const rank = new Map(
    applicants.map((applicant) => [applicant.id, getApplicantStatus(applicant, today)?.rank ?? 0]),
  )
  return [...applicants].sort(
    (a, b) =>
      rank.get(b.id)! - rank.get(a.id)! ||
      b.appliedAt.localeCompare(a.appliedAt) ||
      a.id.localeCompare(b.id),
  )
}

/** The position the applicants tab is filtered by. An old ?role= link stands for that role's position when there is exactly one. */
export function getSelectedPositionId(
  filters: Pick<WorkspaceFilters, 'positionId' | 'role'>,
  positions: Position[],
) {
  if (filters.positionId || filters.role === 'ALL') return filters.positionId
  const matches = positions.filter(({ role }) => role === filters.role)
  return matches.length === 1 ? matches[0].id : ''
}

/** Applicants of the applicants tab, most urgent first. Which stages show is the view's decision. */
export function filterPipelineApplicants(
  applicants: Applicant[],
  filters: Pick<WorkspaceFilters, 'name' | 'mine' | 'urgent'>,
  positionId: string,
  actor: string,
  today = getLocalDateString(),
) {
  const name = filters.name.trim().toLowerCase()
  return sortByUrgency(
    applicants.filter(
      (applicant) =>
        (!name || applicant.name.toLowerCase().includes(name)) &&
        (!positionId || applicant.positionId === positionId) &&
        (!filters.mine || applicant.owner === actor) &&
        (!filters.urgent || (getApplicantStatus(applicant, today)?.rank ?? 0) > 0),
    ),
    today,
  )
}

/** Rows of the list: applicants in recruiting, and the ended ones too when asked for or searched by name. */
export function getListApplicants(
  applicants: Applicant[],
  filters: Pick<WorkspaceFilters, 'name' | 'closed'>,
) {
  return filters.closed || filters.name.trim() ? applicants : applicants.filter(isRecruiting)
}

/** Cells of the position strip: positions still hiring, plus the selected one when it is not. */
export function getPositionStrip(positions: Position[], applicants: Applicant[], selectedId = '') {
  return getPositionSummaries(
    positions.filter(({ id, status }) => status === 'OPEN' || id === selectedId),
    applicants,
  )
}

export interface StageBlock {
  /** The work to do now and when it is due, in the card's words. */
  status: ApplicantStatus | null
  /** What the last evaluation left to check, then what the stage has on record: the interview, the offer or the start dates. `link` is a URL shown as 참여 링크 after the value. */
  rows: Array<{ label: string; value: string; link?: string }>
  /** The follow-up tasks still open, earliest first. */
  tasks: string[]
  /** Buttons in order: the form of the work to do now, 다시 평가 after a 보류, the stage's forms, 평가 수정 for an evaluation already written. */
  actions: string[]
}

/** The one block of the detail's left column. With nothing in it there is no block: a rejected applicant with no work left. */
export function getStageBlock(
  applicant: Applicant,
  hasAssignment: boolean,
  today = getLocalDateString(),
): StageBlock {
  const work = getApplicantWork(applicant, today)
  // The stage's last evaluation counts once it is written and no newer one waits.
  const last = getCurrentPendingEvaluation(applicant)
    ? undefined
    : getCurrentStageEvaluation(applicant)
  const submitted = last?.status === 'SUBMITTED' ? last : undefined
  const held = submitted?.result === 'HOLD'
  const { stage, schedule, offer, employment } = applicant
  const rows: StageBlock['rows'] = []
  if (held && submitted.nextCheck) rows.push({ label: '확인할 것', value: submitted.nextCheck })
  if (stage === 'INTERVIEW' && schedule && schedule.active !== false) {
    const link = schedule.location?.startsWith('http') ? schedule.location : undefined
    rows.push(
      {
        label: '일시',
        value: `${formatWorkspaceDate(schedule.date)} ${schedule.startTime}–${schedule.endTime} · ${SCHEDULE_STATUS_LABELS[schedule.status ?? 'PLANNED']}`,
      },
      {
        label: '방식',
        value: [schedule.format === 'VIDEO' ? '화상' : '대면', link ? '' : schedule.location]
          .filter(Boolean)
          .join(' · '),
        link,
      },
      { label: '면접관', value: schedule.interviewer },
    )
  }
  const starting = employment && employment.active !== false ? employment : undefined
  if (stage === 'OFFER' && offer && offer.active !== false) {
    rows.push(
      { label: '제안', value: offer.conditions },
      { label: '회신 기한', value: formatWorkspaceDate(offer.responseDueDate) },
      { label: '응답', value: OFFER_STATUS_LABELS[offer.status] },
    )
    if (starting?.plannedStartDate)
      rows.push({ label: '입사', value: formatWorkspaceDate(starting.plannedStartDate) })
  }
  if (stage === 'HIRED' && starting) {
    rows.push({ label: '입사 예정일', value: formatWorkspaceDate(starting.plannedStartDate) })
    if (starting.actualStartDate)
      rows.push({ label: '실제 입사일', value: formatWorkspaceDate(starting.actualStartDate) })
  }
  // The evaluation and the move row are the block and the foot themselves; a form the position does not have gets no button.
  const forms = [...getPrimaryOperationTitles(applicant, work)].filter(
    (title) =>
      title !== 'evaluation' && title !== 'progress' && (title !== '과제 관리' || hasAssignment),
  )
  return {
    status: getApplicantStatus(applicant, today, true),
    rows,
    tasks: (applicant.followUps ?? [])
      .filter((task) => isPendingFollowUp(applicant, task))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .map((task) => `${task.label} · ${formatWorkspaceDate(task.dueDate)}`),
    actions: [
      ...new Set([
        ...(work && forms.includes(work.target) ? [work.target] : []),
        ...(held ? ['다시 평가'] : []),
        ...forms,
        ...(submitted && !held ? ['평가 수정'] : []),
      ]),
    ],
  }
}

export interface LatestJudgement extends RequirementJudgement {
  /** The evaluation the verdict was given in. */
  type: EvaluationType
}

/** The newest submitted verdict on each requirement, whichever stage gave it. */
export function getLatestJudgements(applicant: Applicant) {
  const latest: Record<string, LatestJudgement> = {}
  const submitted = (applicant.evaluations ?? [])
    .filter(({ status }) => status === 'SUBMITTED')
    .sort((a, b) => recordTime(a.submittedAt ?? '') - recordTime(b.submittedAt ?? ''))
  for (const { type, judgements } of submitted)
    for (const judgement of judgements ?? []) latest[judgement.requirement] = { ...judgement, type }
  return latest
}

export interface RecordRow {
  id: string
  at: string
  text: string
  author?: string
  /** A submitted evaluation: its row opens to what it judged and what it said before each correction. */
  evaluation?: ApplicantEvaluation
}

// A stored date is a day or a timestamp; a day counts from its local midnight.
const recordTime = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`).getTime() : Date.parse(value)

/**
 * The one list of 기록: the history, the evaluations, the memos and the contacts, newest first. Of the same moment, the one written later comes first.
 * A submitted evaluation is one row, whichever stage and round it belongs to: the history line of its last save becomes that row, and one without a line (seeded) sits under the history of its day.
 */
export function getRecordRows(applicant: Applicant): RecordRow[] {
  const timeline = applicant.timeline ?? []
  const lineOf = new Map<ApplicantEvaluation, (typeof timeline)[number]>()
  const evaluations = (applicant.evaluations ?? []).filter(({ status }) => status === 'SUBMITTED')
  for (const evaluation of evaluations) {
    const label =
      evaluation.result &&
      evaluationSaveLabel(
        evaluation.type,
        Boolean(evaluation.revisions?.length),
        evaluation.result,
        evaluation.nextCheck,
      )
    const taken = new Set(lineOf.values())
    const line = timeline.findLast(
      (event) => event.label === label && event.at === evaluation.submittedAt && !taken.has(event),
    )
    if (line) lineOf.set(evaluation, line)
  }
  const evaluationRow = (evaluation: ApplicantEvaluation): RecordRow => ({
    id: evaluation.id,
    at: evaluation.submittedAt ?? evaluation.dueDate,
    text: [
      stageLabelForEvaluation(evaluation.type, evaluation.round),
      evaluation.result && EVALUATION_RESULT_LABELS[evaluation.result],
    ]
      .filter(Boolean)
      .join(' · '),
    author: evaluation.reviewer,
    evaluation,
  })
  const evaluationAt = new Map([...lineOf].map(([evaluation, line]) => [line, evaluation]))
  return [
    ...evaluations.filter((evaluation) => !lineOf.has(evaluation)).map(evaluationRow),
    ...timeline.map((event) => {
      const evaluation = evaluationAt.get(event)
      return evaluation
        ? evaluationRow(evaluation)
        : {
            id: event.id,
            at: event.at,
            text: [event.label, event.rejectionReason, event.rejectionMemo, event.reason]
              .filter(Boolean)
              .join(' · '),
            author: event.actor,
          }
    }),
    ...(applicant.notes ?? []).map((note) => ({
      id: note.id,
      at: note.createdAt,
      text: `메모 · ${note.text}`,
      author: note.author,
    })),
    ...(applicant.contacts ?? []).map((contact) => ({
      id: contact.id,
      at: contact.date,
      text: [
        contact.channel,
        contact.status === 'DONE' ? '실행 완료' : '예정',
        contact.content,
        `응답 ${contact.reply || '대기'}`,
      ].join(' · '),
      author: contact.actor,
    })),
  ]
    .map((row, order) => ({ row, order, time: recordTime(row.at) }))
    .sort((a, b) => b.time - a.time || b.order - a.order)
    .map(({ row }) => row)
}

/** Where a rejected applicant left: the stage they were in, the date and the reason, as far as recorded. */
export function getRejection(applicant: Applicant) {
  const event = [...(applicant.timeline ?? [])]
    .reverse()
    .find(({ toStage }) => toStage === 'REJECTED')
  return {
    stage: event?.fromStage,
    at: event?.at,
    reason: applicant.rejectionReason ?? event?.rejectionReason,
  }
}
