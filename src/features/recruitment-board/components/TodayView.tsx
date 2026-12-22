import { getApplicantWork, type ApplicantWorkTarget } from '../model/applicantWork'
import { formatWorkspaceDueDate } from '../model/workspaceSelectors'
import { Button } from '@/components/ui/button'
import { type ReactNode } from 'react'
import styles from '../../../App.module.css'
import { type Applicant } from '../model/applicant.types'
import {
  getCurrentPendingEvaluation,
  getMissingEvaluations,
  getTodayActionableApplicants,
  getDueOfferResponses,
  getDueStartConfirmations,
  getWorkDueDates,
  isPendingFollowUp,
  getTodayInterviews,
  getUnscheduledApplicants,
  isOverdue,
  isRecruiting,
} from '../model/workspaceSelectors'
import { StatusPill } from './StatusPill'
import { dateLabel, fullDateLabel, accessibleApplicantName } from '../model/viewLabels'

export function TodayView({
  applicants,
  onSelect,
  today,
}: {
  applicants: Applicant[]
  onSelect: (id: string, trigger?: HTMLButtonElement, target?: ApplicantWorkTarget) => void
  today: string
}) {
  const interviews = getTodayInterviews(applicants, today)
  const evaluations = getMissingEvaluations(applicants)
  const overdue = applicants.filter((applicant) => isOverdue(applicant, today))
  const unscheduled = getUnscheduledApplicants(applicants)
  const actionable = getTodayActionableApplicants(applicants, today)
  // A queue with a single kind of work opens that work; mixed queues use the applicant's overall next action.
  const queue = (
    title: string,
    items: Applicant[],
    meta: (applicant: Applicant) => ReactNode = (applicant) =>
      formatWorkspaceDueDate(getWorkDueDates(applicant)[0], isRecruiting(applicant), today),
    work?: { label: string; target: ApplicantWorkTarget },
  ) => (
    <section className={styles.queueSection}>
      <div className={styles.sectionHeading}>
        <h3>{title}</h3>
        <StatusPill>{items.length}명</StatusPill>
      </div>
      {items.length === 0 ? (
        <p className={styles.muted}>현재 항목이 없습니다.</p>
      ) : (
        <div className={styles.queue}>
          {items.map((applicant) => {
            const label = accessibleApplicantName(applicant)
            return (
              <div className={styles.queueItem} key={applicant.id}>
                <div>
                  <button
                    type="button"
                    className={styles.nameButton}
                    aria-label={`지원자 상세 보기: ${label}`}
                    onClick={(event) => onSelect(applicant.id, event.currentTarget)}
                  >
                    <strong>{applicant.name}</strong>
                    <span>
                      {applicant.role} · {applicant.owner ?? '미지정'}
                    </span>
                  </button>
                </div>
                <div className={styles.queueMeta}>
                  {meta(applicant)}
                  <Button
                    type="button"
                    aria-label={`상세 보기: ${label}`}
                    onClick={(event) =>
                      onSelect(
                        applicant.id,
                        event.currentTarget,
                        (work ?? getApplicantWork(applicant, today)).target,
                      )
                    }
                  >
                    {(work ?? getApplicantWork(applicant, today)).label}
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
  return (
    <section className={styles.view} aria-labelledby="today-heading">
      <div className={styles.viewHeader}>
        <div>
          <span className={styles.eyebrow}>DAILY OPERATIONS · {fullDateLabel(today)}</span>
          <h2 id="today-heading">오늘 할 일</h2>
          <p>같은 지원자가 여러 업무에 표시될 수 있습니다. 처리 대상은 중복 없는 인원입니다.</p>
        </div>
        <StatusPill tone="blue">{actionable.length}명 처리 대상</StatusPill>
      </div>
      <div className={styles.todayGrid}>
        {queue(
          '오늘의 인터뷰',
          interviews,
          (applicant) => `${dateLabel(applicant.schedule!.date)} ${applicant.schedule!.startTime}`,
          { label: '면접 일정 확인', target: '면접 일정 관리' },
        )}
        {queue(
          '평가 작성 필요',
          evaluations,
          (applicant) =>
            formatWorkspaceDueDate(getCurrentPendingEvaluation(applicant)?.dueDate, true, today),
          { label: '평가 작성', target: 'evaluation' },
        )}
        {queue('기한 초과', overdue)}
        {queue('일정 미정', unscheduled, undefined, {
          label: '면접 일정 등록',
          target: '면접 일정 관리',
        })}
        {queue(
          '오퍼 응답 확인',
          getDueOfferResponses(applicants, today),
          (applicant) => fullDateLabel(applicant.offer!.responseDueDate),
          { label: '오퍼 응답 확인', target: '오퍼 관리' },
        )}
        {queue(
          '입사 확인',
          getDueStartConfirmations(applicants, today),
          (applicant) => fullDateLabel(applicant.employment!.plannedStartDate),
          { label: '입사 확인', target: '입사 관리' },
        )}
        {queue(
          '통보·인계 후속 업무',
          applicants.filter((applicant) =>
            applicant.followUps?.some((task) => isPendingFollowUp(applicant, task)),
          ),
        )}
        {queue(
          '인재풀 재접촉',
          applicants.filter(
            (applicant) =>
              applicant.talentPool && applicant.reconnectDate && applicant.reconnectDate <= today,
          ),
        )}
      </div>
    </section>
  )
}
