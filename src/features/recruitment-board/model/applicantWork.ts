import { LIFECYCLE_LABELS, type Applicant, type ApplicantStage } from './applicant.types'
import { getLocalDateString, isTerminalStage } from './stages'
import {
  formatWorkspaceDate,
  formatWorkspaceDueDate,
  getWorkDueDates,
  hasActiveSchedule,
  isActiveEvaluation,
  isOverdue,
  isPendingFollowUp,
  isPendingOfferResponse,
  isPendingStart,
  needsInterviewSchedule,
  isRecruiting,
} from './workspaceSelectors'

export type ApplicantWorkTarget =
  | 'evaluation'
  | 'progress'
  | '면접 일정 관리'
  | '오퍼 관리'
  | '입사 관리'
  | '후속 업무 관리'
  | '과제 관리'
  | '연락 기록'
  | '담당 업무 편집'
  | '지원 상태 관리'
  | '보관·복원'
export interface ApplicantWork {
  label: string
  target: ApplicantWorkTarget
  reason: string
  dueDate?: string
}

/** A view recommendation only: mutations still enforce existing domain policies. Null when nothing is pending. */
export function getApplicantWork(
  applicant: Applicant,
  today = getLocalDateString(),
): ApplicantWork | null {
  if (applicant.talentPool && applicant.reconnectDate && applicant.reconnectDate <= today)
    return {
      label: '재연락 기록',
      target: '연락 기록',
      dueDate: applicant.reconnectDate,
      reason: '인재풀의 재연락 기한을 확인해 주세요.',
    }
  // An on-hold or ended application cannot record assignments, so its assignment check is not the next action.
  const followUp = applicant.followUps
    ?.filter(
      (task) =>
        isPendingFollowUp(applicant, task) &&
        !(
          applicant.lifecycle &&
          applicant.lifecycle !== 'ACTIVE' &&
          task.id.startsWith('assignment-')
        ),
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  const followUpTarget = followUp?.id.startsWith('assignment-') ? '과제 관리' : '후속 업무 관리'
  // An archived talent-pool record's due re-contact task comes before the archive review.
  if (applicant.archivedAt && followUp && followUp.dueDate <= today)
    return {
      label: '후속 업무 처리',
      target: followUpTarget,
      dueDate: followUp.dueDate,
      reason: followUp.label,
    }
  if (applicant.archivedAt)
    return {
      label: '보관 기록 확인',
      target: '보관·복원',
      reason: '보관된 지원자입니다. 복원 여부를 확인하세요.',
    }
  if (followUp && followUp.dueDate <= today)
    return {
      label: '후속 업무 처리',
      target: followUpTarget,
      dueDate: followUp.dueDate,
      reason: followUp.label,
    }
  if (followUp && applicant.lifecycle && applicant.lifecycle !== 'ACTIVE')
    return {
      label: '후속 업무 처리',
      target: followUpTarget,
      dueDate: followUp.dueDate,
      reason: followUp.label,
    }
  if (applicant.lifecycle && applicant.lifecycle !== 'ACTIVE')
    return {
      label: '지원 상태 확인',
      target: '지원 상태 관리',
      reason: '현재 지원 상태와 재개 조건을 확인해 주세요.',
    }
  if (needsInterviewSchedule(applicant))
    return {
      label: '면접 일정 등록',
      target: '면접 일정 관리',
      dueDate: applicant.dueDate,
      reason: '현재 면접 단계의 진행 가능한 일정이 없습니다.',
    }
  const evaluation = applicant.evaluations
    ?.filter((item) => isActiveEvaluation(applicant, item) && item.status === 'PENDING')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  if (evaluation)
    return {
      label: '평가 작성',
      target: 'evaluation',
      dueDate: evaluation.dueDate,
      reason: '현재 전형의 평가자·점수·근거 코멘트를 작성해 주세요.',
    }
  if (isPendingOfferResponse(applicant))
    return {
      label: '오퍼 응답 확인',
      target: '오퍼 관리',
      dueDate: applicant.offer?.responseDueDate,
      reason: '발송한 오퍼의 응답과 다음 업무를 기록해 주세요.',
    }
  if (isPendingStart(applicant))
    return {
      label: '입사 확인',
      target: '입사 관리',
      dueDate: applicant.employment?.plannedStartDate,
      reason: '입사 예정일과 실제 입사 여부를 확인해 주세요.',
    }
  if (
    isRecruiting(applicant) &&
    applicant.stage === 'INTERVIEW' &&
    applicant.schedule?.status !== 'COMPLETED'
  )
    return {
      label: '면접 일정 확인',
      target: '면접 일정 관리',
      dueDate: applicant.schedule?.date,
      reason: '면접 일정과 진행 결과를 확인해 주세요.',
    }
  if (
    isRecruiting(applicant) &&
    applicant.stage === 'OFFER' &&
    applicant.offer?.status !== 'ACCEPTED'
  )
    return {
      label: '오퍼 준비',
      target: '오퍼 관리',
      dueDate: applicant.dueDate,
      reason: '오퍼 조건과 발송 상태를 기록해 주세요.',
    }
  if (followUp)
    return {
      label: '후속 업무 처리',
      target: followUpTarget,
      dueDate: followUp.dueDate,
      reason: followUp.label,
    }
  if (isRecruiting(applicant))
    return {
      label: '전형 진행 검토',
      target: 'progress',
      dueDate: applicant.dueDate,
      reason: '현재 전형의 업무를 확인한 뒤 다음 단계 진행을 검토하세요.',
    }
  return null
}

/** The next action line of the detail and the archive list. An ended stage gets none unless `includeEnded`: only the detail keeps a closed applicant's open work. */
export function getApplicantWorkLine(
  applicant: Applicant,
  today = getLocalDateString(),
  includeEnded = false,
) {
  const work =
    !includeEnded && isTerminalStage(applicant.stage) ? null : getApplicantWork(applicant, today)
  if (!work) return null
  const late = isOverdue(applicant, today)
  const interview =
    hasActiveSchedule(applicant) && applicant.schedule
      ? `${formatWorkspaceDate(applicant.schedule.date)} ${applicant.schedule.startTime} · ${
          applicant.schedule.format === 'VIDEO' ? '화상 면접' : '대면 면접'
        }`
      : ''
  const dates = getWorkDueDates(applicant)
  // A late applicant shows the oldest missed date, which need not be this work's own.
  const due = late ? dates[0] : (work.dueDate ?? dates[0])
  // 면접 일정 확인 is due on the interview day, so the interview time stands in for the date.
  const replaced = Boolean(interview) && !late && work.label === '면접 일정 확인'
  return {
    work,
    late,
    due: replaced
      ? interview
      : due
        ? formatWorkspaceDueDate(due, isRecruiting(applicant), today)
        : '',
    /** The upcoming interview when `due` does not already show it. */
    schedule: replaced ? '' : interview,
  }
}

/** The line under the detail's head for an application that is on hold, ended or archived: empty while it is in progress, no empty reason. */
export function getLifecycleLine(applicant: Applicant) {
  const lifecycle = applicant.lifecycle ?? 'ACTIVE'
  if (lifecycle === 'ACTIVE' && !applicant.archivedAt) return ''
  return [
    applicant.archivedAt ? '보관됨' : '',
    lifecycle !== 'ACTIVE' ? LIFECYCLE_LABELS[lifecycle] : '',
    applicant.lifecycleReason ?? '',
  ]
    .filter(Boolean)
    .join(' · ')
}

// The forms of the ⋯ menu and 연락 기록 are reachable at every stage, so they are not listed here.
const STAGE_OPERATIONS: Record<ApplicantStage, readonly string[]> = {
  DOCUMENT_REVIEW: ['평가 계획·재평가', '과제 관리'],
  INTERVIEW: ['면접 일정 관리', '평가 계획·재평가'],
  OFFER: ['오퍼 관리', '입사 관리'],
  HIRED: ['입사 관리', '후속 업무 관리'],
  REJECTED: [],
}

export type OperationSection = 'info' | 'evaluation' | 'schedule' | 'record'
const OPERATION_SECTIONS: Record<string, OperationSection> = {
  '포지션 배정 변경': 'info',
  '지원 정보 편집': 'info',
  '담당 업무 편집': 'info',
  '지원 상태 관리': 'info',
  '보관·복원': 'info',
  '지원 건 삭제': 'info',
  '평가 계획·재평가': 'evaluation',
  '면접 일정 관리': 'schedule',
}

/** The detail section that holds a form shown up front; the remaining forms belong to 기록. */
export function getOperationSection(title: string): OperationSection {
  return OPERATION_SECTIONS[title] ?? 'record'
}

/** Titles of the operation forms shown up front; the work's own form always counts. */
export function getPrimaryOperationTitles(applicant: Applicant, work: ApplicantWork | null) {
  return new Set<string>([...STAGE_OPERATIONS[applicant.stage], ...(work ? [work.target] : [])])
}
