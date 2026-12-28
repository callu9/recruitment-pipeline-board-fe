import {
  EVALUATION_RESULT_LABELS,
  LIFECYCLE_LABELS,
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
import { getApplicantWork, getPrimaryOperationTitles, type ApplicantWork } from './applicantWork'
import {
  evaluationSaveLabel,
  getCurrentStageEvaluation,
  getLocalDateString,
  isInProgress,
  isTerminalStage,
  STAGES,
} from './stages'
import { stageLabel, stageLabelForEvaluation } from './viewLabels'
import {
  formatWorkspaceDate,
  getCurrentPendingEvaluation,
  getPositionSummaries,
  getTodayActionableApplicants,
  getWorkDueDates,
  hasActiveSchedule,
  isArchiveOrTalentPool,
  isPendingFollowUp,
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

export const dayNumber = (date: string) => {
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
  const date = getWorkDate(applicant, work, today)
  if (!date) return { label: work.label, when: '', tone: 'plain', rank: 0 }
  const { label, tone } = getDueTag(date, today)
  // 면접 일정 확인 is due on the interview day, so the band shows the interview time.
  const time =
    work.label === '면접 일정 확인' && applicant.schedule?.date === today
      ? ` ${applicant.schedule.startTime}`
      : ''
  return {
    label: work.label,
    when: label + time,
    tone,
    rank: Math.max(dayNumber(today) - dayNumber(date) + 1, 0),
  }
}

/** The date of an applicant's work: one for the card, the list row, the detail and the today tab. A missed date, or today's, is the oldest open one, which need not be the shown work's own; an interview held today counts as one. Otherwise it is the work's own date, or without one the oldest open date. */
export function getWorkDate(
  applicant: Applicant,
  work: ApplicantWork | null,
  today = getLocalDateString(),
) {
  const oldest = getWorkDueDates(applicant)[0]
  if (oldest && oldest < today) return oldest
  if (oldest === today || (hasActiveSchedule(applicant) && applicant.schedule?.date === today))
    return today
  return work?.dueDate ?? oldest
}

/** A date against today, as the today tab and the archive show it: 'N일 지연', '오늘' or MM.DD, whatever the year. */
export function getDueTag(date: string, today = getLocalDateString()) {
  const days = dayNumber(today) - dayNumber(date)
  if (days > 0) return { label: `${days}일 지연`, tone: 'late' as const }
  if (days === 0) return { label: '오늘', tone: 'today' as const }
  return { label: shortDate(date), tone: 'plain' as const }
}

export interface TodayRow {
  applicant: Applicant
  /** What to do now, as getApplicantWork names it. */
  work: ApplicantWork | null
  /** The date of the work, as getWorkDate gives it to the card, the list row and the detail. */
  date?: string
  /** The interview still ahead: '10:00 대면 면접', led by its date when that is not the row's. */
  interview: string
}

/** The today tab: one row for each applicant with something to do, in 지연 (before today), 오늘 and 예정 (later, or no date). A group is by date, then by name; an empty group is left out. */
export function getTodayGroups(applicants: Applicant[], today = getLocalDateString()) {
  const rows = getTodayActionableApplicants(applicants, today).map((applicant): TodayRow => {
    const work = getApplicantWork(applicant, today)
    const schedule = (hasActiveSchedule(applicant) && applicant.schedule) || undefined
    const date = getWorkDate(applicant, work, today)
    return {
      applicant,
      work,
      date,
      interview: schedule
        ? `${schedule.date === date ? '' : `${shortDate(schedule.date)} `}${schedule.startTime} ${
            schedule.format === 'VIDEO' ? '화상' : '대면'
          } 면접`
        : '',
    }
  })
  const group = ({ date }: TodayRow) =>
    date && date < today ? '지연' : date === today ? '오늘' : '예정'
  return (['지연', '오늘', '예정'] as const)
    .map((label) => ({
      label,
      rows: rows
        .filter((row) => group(row) === label)
        .sort(
          (a, b) =>
            // No date sorts after every date.
            (a.date ?? '9').localeCompare(b.date ?? '9') ||
            a.applicant.name.localeCompare(b.applicant.name, 'ko') ||
            a.applicant.id.localeCompare(b.applicant.id),
        ),
    }))
    .filter(({ rows }) => rows.length)
}

export interface ArchiveRow {
  applicant: Applicant
  /** In the talent pool; otherwise archived only. */
  pool: boolean
  /** The stage the application ended in: the one a rejected applicant was rejected from, as far as recorded. Empty in the talent pool while the process is still going. */
  stage: string
  /** Why it ended: the rejection reason, or 철회 · or 오퍼 거절 · and its reason. Empty when nothing ended it. */
  reason: string
  /** The day to contact a talent-pool applicant again: the one set for the pool, or else the earliest open follow-up a contact left. */
  reconnectDate?: string
}

/** The archive tab: everyone archived or in the talent pool. Those with a day to be contacted again come first, the earliest day first; then the rest, the most recently archived first. */
export function getArchiveRows(applicants: Applicant[]): ArchiveRow[] {
  return applicants
    .filter(isArchiveOrTalentPool)
    .map((applicant): ArchiveRow => {
      const rejected = applicant.stage === 'REJECTED'
      // A correction into 불합격 says nothing of the stage the applicant was rejected from.
      const rejection = rejected
        ? applicant.timeline?.findLast(
            ({ toStage, correction }) => toStage === 'REJECTED' && !correction,
          )
        : undefined
      const left =
        applicant.lifecycle === 'WITHDRAWN' || applicant.lifecycle === 'OFFER_DECLINED'
          ? [LIFECYCLE_LABELS[applicant.lifecycle], applicant.lifecycleReason]
              .filter(Boolean)
              .join(' · ')
          : ''
      return {
        applicant,
        pool: Boolean(applicant.talentPool),
        stage: isInProgress(applicant) ? '' : stageLabel(rejection?.fromStage ?? applicant.stage),
        reason: rejected ? (applicant.rejectionReason ?? rejection?.rejectionReason ?? '') : left,
        // Recording the re-contact clears the day set for the pool; its next date goes on as a follow-up of that contact.
        reconnectDate:
          (applicant.talentPool &&
            (applicant.reconnectDate ||
              applicant.followUps
                ?.filter(
                  (task) =>
                    isPendingFollowUp(applicant, task) &&
                    applicant.contacts?.some(({ id }) => id === task.id),
                )
                .map(({ dueDate }) => dueDate)
                .sort()[0])) ||
          undefined,
      }
    })
    .sort(
      (a, b) =>
        // No day sorts after every day.
        (a.reconnectDate ?? '9').localeCompare(b.reconnectDate ?? '9') ||
        (b.applicant.archivedAt ?? '').localeCompare(a.applicant.archivedAt ?? '') ||
        a.applicant.name.localeCompare(b.applicant.name, 'ko') ||
        a.applicant.id.localeCompare(b.applicant.id),
    )
}

export interface ArchiveFilters {
  /** 전체, 인재풀, or 보관: archived without being in the talent pool. */
  kind: 'all' | 'pool' | 'archived'
  name: string
  role: ApplicantRole | 'ALL'
  owner: string
}

/** The rows of one segment that match the name search and the filter box. */
export function filterArchiveRows(rows: ArchiveRow[], { kind, name, role, owner }: ArchiveFilters) {
  const query = name.trim().toLowerCase()
  return rows.filter(
    ({ applicant, pool }) =>
      (kind === 'all' || (kind === 'pool') === pool) &&
      (!query || applicant.name.toLowerCase().includes(query)) &&
      (role === 'ALL' || applicant.role === role) &&
      (owner === 'ALL' || applicant.owner === owner),
  )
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

/** Rows of the list: applicants in progress, and the ended ones too when asked for or searched by name. */
export function getListApplicants(
  applicants: Applicant[],
  filters: Pick<WorkspaceFilters, 'name' | 'closed'>,
) {
  return filters.closed || filters.name.trim() ? applicants : applicants.filter(isInProgress)
}

/** Cards of the board: as in the list, those who withdrew or declined leave the columns before a result unless asked for or searched by name. 최종합격 and 불합격 keep everyone. */
export function getBoardApplicants(
  applicants: Applicant[],
  filters: Pick<WorkspaceFilters, 'name' | 'closed'>,
) {
  return filters.closed || filters.name.trim()
    ? applicants
    : applicants.filter((applicant) => isTerminalStage(applicant.stage) || isInProgress(applicant))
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

/** The interview, the offer and the start dates the block shows now. Whatever else was saved of them is read in 기록. */
function getBlockRecords({ stage, schedule, offer, employment }: Applicant) {
  const starting = employment && employment.active !== false ? employment : undefined
  const offered = stage === 'OFFER' && offer && offer.active !== false ? offer : undefined
  return {
    schedule: stage === 'INTERVIEW' && schedule && schedule.active !== false ? schedule : undefined,
    offer: offered,
    employment: stage === 'HIRED' || (offered && starting?.plannedStartDate) ? starting : undefined,
  }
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
  const { schedule, offer, employment } = getBlockRecords(applicant)
  const rows: StageBlock['rows'] = []
  if (held && submitted.nextCheck) rows.push({ label: '확인할 것', value: submitted.nextCheck })
  if (schedule) {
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
  if (offer) {
    rows.push(
      { label: '제안', value: offer.conditions },
      { label: '회신 기한', value: formatWorkspaceDate(offer.responseDueDate) },
      { label: '응답', value: OFFER_STATUS_LABELS[offer.status] },
    )
    if (employment)
      rows.push({ label: '입사', value: formatWorkspaceDate(employment.plannedStartDate) })
  } else if (employment) {
    rows.push({ label: '입사 예정일', value: formatWorkspaceDate(employment.plannedStartDate) })
    if (employment.actualStartDate)
      rows.push({ label: '실제 입사일', value: formatWorkspaceDate(employment.actualStartDate) })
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

// A history line was written from the form's text as typed; the record keeps it trimmed.
const sameText = (a: string, b: string) =>
  a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim()

const dotted = (text: string) => text.replace(/(\d{4})-(\d{2})-(\d{2})/g, '$1.$2.$3')
/** A history line as 기록 reads it. The days its save wrote are stored as YYYY-MM-DD and read as every other day of the list. What someone typed stays as typed, so only where the words are the save's own: all of a start plan's or an interview's line, and the due day that ends an assignment's. */
const lineText = (label: string) =>
  /^(입사 예정|면접 \d+회차 일정) /.test(label)
    ? dotted(label)
    : /^과제 /.test(label)
      ? label.replace(/\S+$/, dotted)
      : label

/** A record and what it was before each save, newest first. */
const versions = <T>(record: T | null | undefined, history: T[] = []) =>
  record ? [record, ...history.toReversed()] : []

/**
 * The one list of 기록: the history, the evaluations, the memos and the contacts, newest first. Of the same moment, the one written later comes first.
 * A row sits where it was saved. A record no line was written for sits on its own day, but not after the save that replaced it, and one of a day to come is not above today.
 * A contact is one row: the line of its last save, in the contact's own words. A line of an earlier save that said the same is left out.
 * A submitted evaluation is one row, whichever stage and round it belongs to and however often it was corrected: the history line of its last save becomes that row, the lines of its earlier saves are left out (the row unfolds to what they said), and one without a line (seeded) sits under the history of its day. A save names its evaluation on its line, so each row is where its own last save is.
 * An interview, an offer and a start plan as each save left them, and a follow-up that is over, are one row each unless the block shows it: the history line of that save, made to say what the line leaves out, or a row of its own when no line was written (seeded, or ended by a move). The line of the interview or the offer the block shows is left as written until the block shows it no more.
 */
export function getRecordRows(applicant: Applicant, today = getLocalDateString()): RecordRow[] {
  const timeline = applicant.timeline ?? []
  // What a history line reads as, once the record it was written for is found. Null: no row, the record's own row says it.
  const lines = new Map<(typeof timeline)[number], Partial<RecordRow> | null>()
  // The records no line was written for.
  const loose: RecordRow[] = []
  /** Gives a record its history line: the last one with that text that no later record has. A line that names its evaluation is that evaluation's alone; the save of an evaluation whose line names none is known by its day and the reason it corrected for as well. */
  const take = (
    label: string,
    row: Partial<RecordRow> | null = {},
    save?: { at: string; reason?: string },
  ) => {
    const line = timeline.findLast(
      (event) =>
        !lines.has(event) &&
        !event.evaluationId &&
        sameText(event.label, label) &&
        (!save || (event.at === save.at && (event.reason ?? '') === (save.reason ?? ''))),
    )
    if (line) lines.set(line, row)
    return line
  }
  /** A record without a line, on its own day. `replaced` is when the save that put another in its place was written, as far as a line tells: the record is not later than that. */
  const add = (at: string, text: string, replaced?: string) =>
    loose.unshift({
      id: `record-${loose.length}`,
      at: replaced && recordTime(at) > recordTime(replaced) ? replaced : at,
      text,
    })
  const contacts = (applicant.contacts ?? []).toReversed().map((contact) => {
    const done = contact.status === 'DONE'
    return {
      // What the save wrote in the history.
      saved: `수동 연락 ${done ? '완료' : '예정'} · ${contact.channel} · ${contact.content} · 응답: ${contact.reply}`,
      at: contact.date,
      row: {
        id: contact.id,
        text: [
          contact.channel,
          done ? '실행 완료' : '예정',
          contact.content,
          `응답 ${contact.reply || '대기'}`,
        ].join(' · '),
        author: contact.actor,
      },
    }
  })
  for (const { saved, at, row } of contacts) if (!take(saved, row)) loose.unshift({ ...row, at })
  // Each contact has its line by now: one left over is an earlier save that said the same, and no row.
  for (const event of timeline)
    if (!lines.has(event) && contacts.some(({ saved }) => sameText(event.label, saved)))
      lines.set(event, null)
  // Records are walked from the last kind to the first and from the newest of each: a line goes to the latest record with its text, and a record without a line goes before those already there, so they end up in the order things happened.
  for (const evaluation of (applicant.evaluations ?? []).toReversed()) {
    if (evaluation.status !== 'SUBMITTED') continue
    // What the row says. When it was is on the line it takes: the moment of that save.
    const row = {
      id: evaluation.id,
      text: [
        stageLabelForEvaluation(evaluation.type, evaluation.round),
        evaluation.result && EVALUATION_RESULT_LABELS[evaluation.result],
      ]
        .filter(Boolean)
        .join(' · '),
      author: evaluation.reviewer,
      evaluation,
    }
    // Each save wrote a line. The line of the last save is this row; the earlier ones are no rows, since the row unfolds to what they saved.
    const own = timeline.filter(({ evaluationId }) => evaluationId === evaluation.id).toReversed()
    own.forEach((line, index) => lines.set(line, index ? null : row))
    // A save from before the lines named their evaluation is found by what its line says: the first as written, the later ones as corrected, with the reason kept beside what that save replaced.
    // Two evaluations of one stage saved alike on one day (the same result, thing to check and reason) have such lines that cannot be told apart: each still takes as many as it has saves, and only where the two rows are is unknown.
    const [written = false] = [...(evaluation.revisions ?? []), evaluation]
      .map(({ result, nextCheck, submittedAt: at }, index) => ({
        label: result && evaluationSaveLabel(evaluation.type, index > 0, result, nextCheck),
        at,
        reason: evaluation.revisions?.[index - 1]?.reason,
      }))
      // From the last save back, so each takes the latest line that fits; the last saves are the ones with a line of their own.
      .toReversed()
      .slice(own.length)
      .map(({ label, at, reason }, index) =>
        Boolean(label && at && take(label, index || own.length ? null : row, { at, reason })),
      )
    if (!own.length && !written)
      loose.unshift({ ...row, at: evaluation.submittedAt ?? evaluation.dueDate })
  }
  const shown = getBlockRecords(applicant)
  for (const task of (applicant.followUps ?? []).toReversed()) {
    // One still open is in the block.
    if (isPendingFollowUp(applicant, task)) continue
    const due = formatWorkspaceDate(task.dueDate)
    const done = `후속 업무 완료 · ${task.label}`
    // A finished one has the line of its completion, or of the assignment's submission, which says the due date itself.
    if (
      task.done &&
      (take(done, { text: `${done} · ${due}` }) || take(`${task.label} · 기한 ${task.dueDate}`))
    )
      continue
    add(
      task.dueDate,
      `${task.label} · ${due} · ${task.active === false ? '종료된 업무 이력' : task.done ? '완료' : '대기'}`,
    )
  }
  const { schedule, offer, employment } = applicant
  // When the save that replaced the version being read was written: the line of the version read before it, a newer one.
  let replaced: string | undefined
  for (const item of versions(employment, employment?.history)) {
    const day = (value: string, none = '') => (value ? formatWorkspaceDate(value) : none)
    // The plan the end of the application closed says so on its line too: the line was written while it stood.
    const ended = item === employment && item.active === false
    const listed = `${item !== employment ? '이전 입사 계획' : ended ? '종료된 입사 계획' : '입사 예정'} ${day(item.plannedStartDate)} · 실제 ${day(item.actualStartDate, '미입사')}`
    const line = take(
      `입사 예정 ${item.plannedStartDate} · 실제 ${item.actualStartDate || '미입사'}`,
      ended ? { text: listed } : {},
    )
    replaced = line?.at ?? replaced
    if (line || item === shown.employment) continue
    add(item.plannedStartDate, listed, replaced)
  }
  replaced = undefined
  for (const item of versions(offer, offer?.history)) {
    const status =
      OFFER_STATUS_LABELS[item.status as keyof typeof OFFER_STATUS_LABELS] ?? item.status
    const said = (...first: string[]) =>
      [...first, `응답 기한 ${formatWorkspaceDate(item.responseDueDate)}`, item.reason]
        .filter(Boolean)
        .join(' · ')
    // So does the offer it closed.
    const ended = item === offer && item.active === false
    const listed = said(
      `${item !== offer ? '이전 오퍼' : ended ? '종료된 오퍼 이력' : '오퍼'}: ${item.conditions}`,
      status,
    )
    // The offer the block shows keeps the line as it was written: the block has its deadline.
    const inBlock = item === shown.offer
    const line = take(
      `오퍼 ${status} · ${item.conditions} · ${item.reason}`,
      inBlock ? {} : { text: ended ? listed : said(`오퍼 ${status}`, item.conditions) },
    )
    replaced = line?.at ?? replaced
    if (line || inBlock) continue
    add(item.proposedAt, listed, replaced)
  }
  replaced = undefined
  for (const item of versions(schedule, schedule?.history)) {
    const round = `${item.round ?? 1}회차`
    const status = SCHEDULE_STATUS_LABELS[item.status ?? 'PLANNED']
    const time = `${item.startTime}–${item.endTime}`
    const how = [item.format === 'VIDEO' ? '화상 면접' : '대면 면접', item.interviewer]
    const saved = `면접 ${round} 일정 ${status} · ${item.date} ${time}`
    // So does the interview it shows: the block has how and with whom.
    const inBlock = item === shown.schedule
    const line = take(saved, inBlock ? {} : { text: [lineText(saved), ...how].join(' · ') })
    replaced = line?.at ?? replaced
    if (line || inBlock) continue
    add(
      item.date,
      [
        `${item === schedule ? '이전 면접 일정' : '일정 이력'}: ${round}`,
        `${formatWorkspaceDate(item.date)} ${time}`,
        ...how,
        status,
      ].join(' · '),
      replaced,
    )
  }
  return [
    ...loose,
    ...timeline
      .filter((event) => lines.get(event) !== null)
      .map((event) => ({
        id: event.id,
        at: event.at,
        text: [lineText(event.label), event.rejectionReason, event.rejectionMemo, event.reason]
          .filter(Boolean)
          .join(' · '),
        author: event.actor,
        ...lines.get(event),
      })),
    ...(applicant.notes ?? []).map((note) => ({
      id: note.id,
      at: note.createdAt,
      text: `메모 · ${note.text}`,
      author: note.author,
    })),
  ]
    .map((row, order) => ({
      row,
      order,
      // A day to come is the day of no save: such a row waits at the start of today.
      time: recordTime(getLocalDateString(row.at) > today ? today : row.at),
    }))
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
