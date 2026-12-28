import {
  APPLICANT_OWNERS,
  EVALUATION_RESULT_LABELS,
  type Applicant,
  type ApplicantEvaluation,
  type ApplicantStage,
  type EvaluationResult,
  type EvaluationType,
  type SubmitApplicantFeedbackRequest,
} from './applicant.types'

export const STAGES = [
  { code: 'DOCUMENT_REVIEW', label: '서류검토' },
  { code: 'INTERVIEW', label: '면접' },
  { code: 'OFFER', label: '처우협의' },
  { code: 'HIRED', label: '최종합격' },
  { code: 'REJECTED', label: '불합격' },
] as const satisfies ReadonlyArray<{ code: ApplicantStage; label: string }>

export const ALLOWED_NEXT_STAGES: Readonly<Record<ApplicantStage, readonly ApplicantStage[]>> = {
  DOCUMENT_REVIEW: ['INTERVIEW', 'REJECTED'],
  INTERVIEW: ['OFFER', 'REJECTED'],
  OFFER: ['HIRED', 'REJECTED'],
  HIRED: [],
  REJECTED: [],
}

export const TERMINAL_STAGES: readonly ApplicantStage[] = ['HIRED', 'REJECTED']

// 처우협의 has no evaluation: its work is the offer.
export const STAGE_EVALUATION_TYPES: Partial<Record<ApplicantStage, EvaluationType>> = {
  DOCUMENT_REVIEW: 'SCREEN',
  INTERVIEW: 'INTERVIEW',
}

export function isTerminalStage(stage: ApplicantStage) {
  return TERMINAL_STAGES.includes(stage)
}

const stageLabel = (stage: ApplicantStage) =>
  STAGES.find(({ code }) => code === stage)?.label ?? stage

export function getLocalDateString(date: Date | string = new Date()) {
  if (typeof date === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date
    date = new Date(date)
  }
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Withdrawn or declined the offer: ended in the stage they are in. On hold is still in progress. */
export const hasLeft = ({ lifecycle }: Applicant) =>
  lifecycle === 'WITHDRAWN' || lifecycle === 'OFFER_DECLINED'

/** Hired: in 최종합격 and not withdrawn or declined since. On hold still counts. Every count of the hired uses this. */
export const isHired = (applicant: Applicant) => applicant.stage === 'HIRED' && !hasLeft(applicant)

/** In progress: in a stage before a result, not withdrawn, declined or archived. On hold still counts. Every count and default listing of those in progress uses this; what can be done with an applicant is isRecruiting's to say. */
export const isInProgress = (applicant: Applicant) =>
  !applicant.archivedAt && !isTerminalStage(applicant.stage) && !hasLeft(applicant)

export function hasActiveOffer(applicant: Applicant) {
  return (
    !applicant.archivedAt &&
    (!applicant.lifecycle || applicant.lifecycle === 'ACTIVE') &&
    ['OFFER', 'HIRED'].includes(applicant.stage) &&
    applicant.offer?.active !== false
  )
}

/** An accepted offer that still stands: one ended by a withdrawal, a decline or a rejection does not count, even after the application is resumed. */
export const hasAcceptedOffer = (applicant: Applicant) =>
  hasActiveOffer(applicant) && applicant.offer?.status === 'ACCEPTED'

export function canRecordEmployment(applicant: Applicant) {
  return hasAcceptedOffer(applicant) && applicant.stage === 'HIRED'
}

export function getStageTransitionBlockers(applicant: Applicant, target: ApplicantStage) {
  const blockers: string[] = []
  if (applicant.archivedAt || (applicant.lifecycle && applicant.lifecycle !== 'ACTIVE'))
    blockers.push('보관·보류·종료한 지원자는 복원 또는 재개 후 진행하세요.')
  if (applicant.employment?.actualStartDate && target !== applicant.stage)
    blockers.push('실제 입사 후에는 전형 단계를 변경할 수 없습니다.')
  return blockers
}

// A round whose latest schedule was cancelled, postponed or a no-show stays closed when the stage returns to INTERVIEW.
export function isClosedInterviewRound(applicant: Applicant, evaluation: ApplicantEvaluation) {
  if (evaluation.type !== 'INTERVIEW' || !applicant.schedule) return false
  const round = evaluation.round ?? 1
  const latest =
    (applicant.schedule.round ?? 1) === round
      ? applicant.schedule
      : applicant.schedule.history?.findLast((item) => (item.round ?? 1) === round)
  return ['CANCELLED', 'POSTPONED', 'NO_SHOW'].includes(latest?.status ?? '')
}

export function retireRecruitmentWork(applicant: Applicant, at: string, notify = true): Applicant {
  if (applicant.employment?.actualStartDate)
    throw new Error('실제 입사 후에는 철회·거절로 종료할 수 없습니다.')
  let offer = applicant.offer
  if (offer && applicant.lifecycle === 'OFFER_DECLINED' && offer.status !== 'DECLINED') {
    const { history, ...previous } = offer
    offer = {
      ...offer,
      status: 'DECLINED',
      reason: applicant.lifecycleReason ?? '',
      history: [...(history ?? []), previous],
    }
  }
  return {
    ...applicant,
    dueDate: undefined,
    schedule: applicant.schedule ? { ...applicant.schedule, active: false } : applicant.schedule,
    evaluations: applicant.evaluations?.map((evaluation) => ({
      ...evaluation,
      resumeOnReactivation: evaluation.active !== false || evaluation.resumeOnReactivation === true,
      active: false,
    })),
    offer: offer ? { ...offer, active: false } : offer,
    employment: applicant.employment
      ? { ...applicant.employment, active: false }
      : applicant.employment,
    followUps: [
      ...(applicant.followUps ?? []).map((task) =>
        /^(result-|handoff-|lifecycle-result-)/.test(task.id) ||
        (task.id.startsWith('assignment-') && !task.done)
          ? { ...task, active: false }
          : task,
      ),
      ...(notify
        ? [
            {
              id: `lifecycle-result-${applicant.id}-${(applicant.timeline ?? []).length + 1}`,
              label: '종료 확인 통보',
              dueDate: getLocalDateString(at),
              done: false,
            },
          ]
        : []),
    ],
  }
}

export function getCurrentStageEvaluation(applicant: Applicant) {
  const type = STAGE_EVALUATION_TYPES[applicant.stage]
  return type
    ? applicant.evaluations?.findLast(
        (evaluation) => evaluation.type === type && evaluation.active !== false,
      )
    : undefined
}

/** The history line of an evaluation's save: what it concluded and what was left to check. */
export const evaluationSaveLabel = (
  type: EvaluationType,
  corrected: boolean,
  result: EvaluationResult,
  nextCheck?: string,
) =>
  [
    `${EVALUATION_TYPE_LABELS[type]} 피드백 ${corrected ? '수정' : '작성'}`,
    EVALUATION_RESULT_LABELS[result],
    nextCheck,
  ]
    .filter(Boolean)
    .join(' · ')

export function submitApplicantEvaluation(
  applicant: Applicant,
  evaluationId: string,
  values: SubmitApplicantFeedbackRequest,
  at: string,
): Applicant {
  const previous = applicant.evaluations?.find(({ id }) => id === evaluationId)
  if (!applicant.evaluations || !previous) return applicant
  const nextCheck = values.result === 'HOLD' ? values.nextCheck?.trim() : undefined
  // The evaluation keeps the day of the save. Its line keeps the moment, as the line of a move or an operation does: 기록 has the lines of one day in the order they were written.
  const submittedAt = getLocalDateString(at)

  return {
    ...applicant,
    evaluations: applicant.evaluations.map((evaluation) =>
      evaluation.id === evaluationId
        ? {
            ...evaluation,
            revisions:
              evaluation.status === 'SUBMITTED'
                ? [
                    ...(evaluation.revisions ?? []),
                    {
                      reviewer: evaluation.reviewer,
                      judgements: evaluation.judgements,
                      result: evaluation.result,
                      nextCheck: evaluation.nextCheck,
                      submittedAt: evaluation.submittedAt,
                      reason: values.correctionReason,
                    },
                  ]
                : evaluation.revisions,
            status: 'SUBMITTED',
            reviewer: values.reviewer,
            judgements: values.judgements.map(({ requirement, verdict, note }) => ({
              requirement,
              verdict,
              ...(note?.trim() ? { note: note.trim() } : {}),
            })),
            result: values.result,
            nextCheck,
            submittedAt,
          }
        : evaluation,
    ),
    timeline: [
      ...(applicant.timeline ?? []),
      {
        id: `timeline-${applicant.id}-${(applicant.timeline ?? []).length + 1}`,
        at,
        label: evaluationSaveLabel(
          previous.type,
          previous.status === 'SUBMITTED',
          values.result,
          nextCheck,
        ),
        actor: values.actor ?? values.reviewer,
        reason: values.correctionReason,
        // The label has the type but not the round: 기록 knows whose line this is by the id.
        evaluationId,
      },
    ],
  }
}

export interface StageTransitionOptions {
  actor?: Applicant['owner']
  overrideReason?: string
  correction?: boolean
  rejectionReason?: string
  rejectionMemo?: string
}

export function applyStageTransition(
  applicant: Applicant,
  targetStage: ApplicantStage,
  transitionAt: string,
  options: StageTransitionOptions = {},
): Applicant {
  const blockers = getStageTransitionBlockers(applicant, targetStage)
  if (blockers.length) throw new Error(blockers.join(' '))
  const transitionDate = getLocalDateString(transitionAt)
  const timeline = [
    ...(applicant.timeline ?? []),
    {
      id: `timeline-${applicant.id}-${(applicant.timeline ?? []).length + 1}`,
      at: transitionAt,
      fromStage: applicant.stage,
      toStage: targetStage,
      correction: options.correction,
      actor: options.actor,
      reason: options.overrideReason,
      rejectionReason:
        targetStage === 'REJECTED' ? options.rejectionReason : applicant.rejectionReason,
      rejectionMemo: targetStage === 'REJECTED' ? options.rejectionMemo : applicant.rejectionMemo,
      label: `${stageLabel(applicant.stage)} → ${stageLabel(targetStage)}${options.correction ? ' (단계 정정)' : ''}`,
    },
  ]
  const nextAction =
    targetStage === 'INTERVIEW'
      ? applicant.schedule
        ? '면접 준비'
        : '면접 일정 등록'
      : targetStage === 'OFFER'
        ? '오퍼 발송'
        : targetStage === 'DOCUMENT_REVIEW'
          ? '서류 검토'
          : undefined
  const targetEvaluationType = STAGE_EVALUATION_TYPES[targetStage]
  const targetSchedule = targetStage === 'INTERVIEW' ? applicant.schedule : null
  const scheduleReviewer = APPLICANT_OWNERS.find((owner) => owner === targetSchedule?.interviewer)
  const evaluations =
    targetEvaluationType &&
    !(applicant.evaluations ?? []).some(({ type }) => type === targetEvaluationType)
      ? [
          ...(applicant.evaluations ?? []),
          {
            id: `evaluation-${applicant.id}-${targetEvaluationType.toLowerCase()}`,
            type: targetEvaluationType,
            status: 'PENDING' as const,
            dueDate: targetSchedule?.date ?? transitionDate,
            reviewer: scheduleReviewer ?? applicant.owner ?? APPLICANT_OWNERS[0],
          },
        ]
      : applicant.evaluations
  const updated: Applicant = {
    ...applicant,
    stage: targetStage,
    nextAction,
    rejectionReason: targetStage === 'REJECTED' ? options.rejectionReason?.trim() : undefined,
    rejectionMemo:
      targetStage === 'REJECTED' ? options.rejectionMemo?.trim() || undefined : undefined,
    evaluations: evaluations?.map((evaluation) => ({
      ...evaluation,
      active:
        evaluation.type === targetEvaluationType && !isClosedInterviewRound(applicant, evaluation),
    })),
    // Returning to INTERVIEW reopens only a still-planned schedule; completed, cancelled, postponed or no-show ones need a new registration.
    schedule: applicant.schedule
      ? {
          ...applicant.schedule,
          active:
            targetStage === 'INTERVIEW' &&
            ['PLANNED', 'CONFIRMED'].includes(applicant.schedule.status ?? 'PLANNED'),
        }
      : applicant.schedule,
    dueDate: undefined,
    offer:
      applicant.offer &&
      (applicant.stage === 'REJECTED' || !['OFFER', 'HIRED'].includes(targetStage))
        ? { ...applicant.offer, active: false }
        : applicant.offer,
    employment:
      applicant.employment && targetStage !== 'HIRED'
        ? { ...applicant.employment, active: false }
        : applicant.employment,
    followUps: [
      ...(applicant.followUps ?? []).map((task) =>
        /^(result-|handoff-|lifecycle-result-)/.test(task.id) ||
        (targetStage === 'HIRED' && task.id.startsWith('assignment-') && !task.done)
          ? { ...task, active: false }
          : task,
      ),
      ...(targetStage === 'HIRED'
        ? [
            {
              id: `result-${applicant.id}-${timeline.length}`,
              label: '결과 통보',
              dueDate: transitionDate,
              done: false,
            },
          ]
        : []),
      ...(targetStage === 'HIRED'
        ? [
            {
              id: `handoff-${applicant.id}-${timeline.length}`,
              label: '입사 인계',
              dueDate: transitionDate,
              done: false,
            },
          ]
        : []),
    ],
    timeline,
  }
  return targetStage === 'REJECTED' ? retireRecruitmentWork(updated, transitionAt) : updated
}

export function getAllowedNextStages(currentStage: ApplicantStage) {
  return ALLOWED_NEXT_STAGES[currentStage]
}

export function canTransitionTo(currentStage: ApplicantStage, targetStage: ApplicantStage) {
  return getAllowedNextStages(currentStage).includes(targetStage)
}

export const EVALUATION_TYPE_LABELS = { SCREEN: '서류검토', INTERVIEW: '면접' } as const
export const EVALUATION_STATUS_LABELS = { PENDING: '작성 필요', SUBMITTED: '작성 완료' } as const
