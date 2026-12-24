import { EVALUATION_TYPE_LABELS } from './stages'
import {
  type Applicant,
  type ApplicantOwner,
  type ApplicantStage,
  type EvaluationType,
  type Position,
} from './applicant.types'
import { getLocalDateString, STAGES } from './stages'
import { type CalendarEvent } from './workspaceSelectors'

export type MoveDetails = {
  actor?: ApplicantOwner
  overrideReason?: string
  correction?: boolean
  rejectionReason?: string
  rejectionMemo?: string
}

export type PendingConfirmation = {
  applicant: Applicant
  targetStage: ApplicantStage
  trigger: HTMLButtonElement | null
  correction?: boolean
  warnings?: string[]
}

/** A position's status as the positions tab words it, in the order its table and its panel list them. */
export const POSITION_STATUS_LABELS: Record<Position['status'], string> = {
  OPEN: '채용 중',
  PAUSED: '일시 중지',
  CLOSED: '마감',
}

export function fullDateLabel(value?: string) {
  return value ? getLocalDateString(value).replaceAll('-', '.') : '미정'
}

export function stageLabel(stage: ApplicantStage) {
  return STAGES.find(({ code }) => code === stage)?.label ?? stage
}

// 으로/로: 받침이 없거나 ㄹ 받침이면 '로'.
export function stageWithDirection(stage: ApplicantStage) {
  const label = stageLabel(stage)
  const jong = (label.charCodeAt(label.length - 1) - 0xac00) % 28
  return `${label}${jong === 0 || jong === 8 ? '로' : '으로'}`
}

/** The step an evaluation belongs to, as the hiring line names it. */
export const EVALUATION_STEP_LABELS: Record<EvaluationType, string> = {
  SCREEN: '서류',
  INTERVIEW: '면접',
}

// Interview rounds share a type, so the round tells them apart in the list and the form name.
export function stageLabelForEvaluation(type: EvaluationType, round?: number) {
  return type === 'INTERVIEW'
    ? `${EVALUATION_TYPE_LABELS[type]} ${round ?? 1}회차`
    : EVALUATION_TYPE_LABELS[type]
}

export function typeLabel(type: CalendarEvent['type']) {
  return {
    INTERVIEW: '면접',
    EVALUATION: '평가',
    OFFER: '오퍼',
    START_DATE: '입사',
    FOLLOW_UP: '후속 업무',
  }[type]
}

export function accessibleApplicantName(applicant: Applicant) {
  return `${applicant.name} · ${applicant.id}`
}
