import {
  getApplicantWork,
  getOperationPane,
  type ApplicantWorkTarget,
} from '../model/applicantWork'
import { formatWorkspaceDueDate } from '../model/workspaceSelectors'
import { Button } from '@/components/ui/button'
import { ApplicantOperations } from './ApplicantOperations'
import { personKey, getEvaluationCriteria, type ApplicantOperation } from '../model/operations'
import { useEffect, useRef, useState } from 'react'
import styles from '../../../App.module.css'
import { StageActionButtons } from './ApplicantsView'
import {
  SCHEDULE_STATUS_LABELS,
  type Applicant,
  type ApplicantOwner,
  type ApplicantStage,
  type Position,
  type SubmitApplicantFeedbackRequest,
} from '../model/applicant.types'
import {
  getCurrentPendingEvaluation,
  isCurrentInterviewSchedule,
  isRecruiting,
} from '../model/workspaceSelectors'
import { StatusPill } from './StatusPill'
import { FeedbackForm } from './FeedbackForm'
import { dateLabel, fullDateLabel, stageLabel, stageLabelForEvaluation } from '../model/viewLabels'

export function ApplicantDetail({
  initialTarget,
  today,
  applicant,
  positions,
  onRetryPositions,
  onClose,
  onMove,
  onReject,
  onCorrection,
  onSubmitFeedback,
  isPending,
  feedbackPending,
  feedbackError,
  actor,
  onOperation,
  applications,
  onRelatedSelect,
}: {
  initialTarget?: ApplicantWorkTarget
  today: string
  applications: Applicant[]
  onRelatedSelect: (id: string) => void
  actor: ApplicantOwner
  onOperation: (operation: ApplicantOperation, actor: ApplicantOwner) => Promise<string | null>
  applicant: Applicant
  positions: Position[]
  onClose: () => void
  onMove: (stage: ApplicantStage, trigger?: HTMLButtonElement) => void
  onReject: (trigger?: HTMLButtonElement) => void
  onCorrection: (trigger?: HTMLButtonElement) => void
  onSubmitFeedback: (evaluationId: string, values: SubmitApplicantFeedbackRequest) => void
  isPending: boolean
  feedbackPending: boolean
  feedbackError?: { evaluationId: string; message: string }
  onRetryPositions?: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  const titleId = `detail-title-${applicant.id}`
  const positionTitle = positions.find((position) => position.id === applicant.positionId)?.title
  const work = getApplicantWork(applicant, today)
  // The evaluation shortcut opens the earliest active pending evaluation, whatever the overall next action is.
  const currentEvaluationId = getCurrentPendingEvaluation(applicant)?.id
  // Without the applicant's position the criteria are unknown, not empty.
  const criteriaUnavailable =
    Boolean(applicant.positionId) &&
    !positions.some((position) => position.id === applicant.positionId)
  const [pane, setPane] = useState<'work' | 'support' | 'history'>(
    initialTarget ? getOperationPane(applicant, initialTarget) : 'work',
  )
  onCloseRef.current = onClose
  const focusWorkRef = useRef(focusWork)
  function focusWork(target: ApplicantWorkTarget) {
    const dialog = dialogRef.current
    if (!dialog) return
    const section =
      target === 'evaluation'
        ? dialog.querySelector<HTMLElement>(
            '[data-work-target="evaluation"] [data-current-work="true"]',
          )
        : target === 'progress'
          ? dialog.querySelector<HTMLElement>('[aria-label="현재 채용 단계"]')
          : dialog.querySelector<HTMLElement>(`[data-operation-title="${target}"]`)
    // A form under "다른 작업" is hidden until that group is expanded.
    const toggle = dialog.querySelector<HTMLElement>('[data-others-toggle]')
    if (section?.closest('[data-operation-group="other"]') && toggle?.ariaExpanded === 'false') {
      toggle.click()
      // React removes `hidden` after this call returns; focus the form once it has.
      requestAnimationFrame(() => focusWorkRef.current(target))
      return
    }
    if (section instanceof HTMLDetailsElement) section.open = true
    const control = section?.querySelector<HTMLElement>(
      'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)',
    )
    control?.focus({ preventScroll: true })
    section?.scrollIntoView?.({ block: 'nearest' })
  }
  focusWorkRef.current = focusWork
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const close = () => onCloseRef.current()
    if (!dialog.open) dialog.show()
    dialog.addEventListener('close', close)
    dialog.querySelector<HTMLButtonElement>('button')?.focus()
    if (initialTarget) focusWork(initialTarget)
    return () => dialog.removeEventListener('close', close)
  }, [initialTarget])
  function canLeave() {
    return (
      !dialogRef.current?.querySelector('[data-draft-error="true"]') ||
      window.confirm('작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?')
    )
  }
  function close() {
    if (canLeave()) dialogRef.current?.close()
  }
  function openWork() {
    setPane(getOperationPane(applicant, work.target))
    requestAnimationFrame(() => focusWork(work.target))
  }
  return (
    <dialog
      ref={dialogRef}
      className={styles.detailPanel}
      role="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          close()
        }
      }}
    >
      <div className={styles.detailHeader}>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={titleId}>{applicant.name}</h2>
            <StatusPill
              tone={
                applicant.stage === 'HIRED'
                  ? 'green'
                  : applicant.stage === 'REJECTED'
                    ? 'red'
                    : 'blue'
              }
            >
              {stageLabel(applicant.stage)}
            </StatusPill>
          </div>
          <p className={styles.muted}>
            {applicant.role} · 담당 {applicant.owner ?? '미지정'}
          </p>
        </div>
        <Button type="button" variant="outline" aria-label="상세 패널 닫기" onClick={close}>
          닫기
        </Button>
      </div>
      <div role="tablist" aria-label="지원자 상세 영역" className={styles.detailTabs}>
        {(
          [
            ['work', '업무'],
            ['support', '지원 정보'],
            ['history', '이력'],
          ] as const
        ).map(([value, label], index) => (
          <Button
            key={value}
            id={`${titleId}-tab-${value}`}
            role="tab"
            aria-selected={pane === value}
            aria-controls={`${titleId}-pane-${value}`}
            tabIndex={pane === value ? 0 : -1}
            variant={pane === value ? 'secondary' : 'ghost'}
            onClick={() => setPane(value)}
            onKeyDown={(event) => {
              const values = ['work', 'support', 'history'] as const
              const next =
                event.key === 'ArrowRight'
                  ? (index + 1) % 3
                  : event.key === 'ArrowLeft'
                    ? (index + 2) % 3
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? 2
                        : -1
              if (next < 0) return
              event.preventDefault()
              setPane(values[next])
              document.getElementById(`${titleId}-tab-${values[next]}`)?.focus()
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${titleId}-pane-work`}
        aria-labelledby={`${titleId}-tab-work`}
        hidden={pane !== 'work'}
      >
        <section className={styles.workSummary}>
          <h3>{work.label}</h3>
          <p>{work.reason}</p>
          <p>{formatWorkspaceDueDate(work.dueDate, Boolean(work.dueDate))}</p>
          <Button type="button" disabled={isPending} onClick={openWork}>
            {work.label}
          </Button>
        </section>
        <section
          data-work-target="evaluation"
          className={styles.detailSection}
          aria-labelledby={`${titleId}-evaluation`}
        >
          <h3 id={`${titleId}-evaluation`}>평가</h3>
          <div className={styles.evaluationList}>
            {(applicant.evaluations ?? []).map((evaluation) => (
              <div
                data-current-work={evaluation.id === currentEvaluationId || undefined}
                className={styles.evaluation}
                key={evaluation.id}
              >
                <span>{stageLabelForEvaluation(evaluation.type, evaluation.round)}</span>
                <StatusPill tone={evaluation.status === 'PENDING' ? 'amber' : 'green'}>
                  {evaluation.status === 'PENDING' ? '작성 필요' : `${evaluation.score ?? '—'}점`}
                </StatusPill>
                <small>
                  {evaluation.reviewer} ·{' '}
                  {evaluation.submittedAt
                    ? `작성 ${fullDateLabel(evaluation.submittedAt)}`
                    : `마감 ${dateLabel(evaluation.dueDate)}`}
                </small>
                {evaluation.comment && (
                  <p className={styles.evaluationComment}>{evaluation.comment}</p>
                )}
                {evaluation.criteriaScores?.length ? (
                  <p>
                    기준별 점수:{' '}
                    {evaluation.criteriaScores
                      .map(({ criterion, score }) => `${criterion} ${score}/5`)
                      .join(' · ')}
                  </p>
                ) : null}
                {evaluation.active === false && <small>이전 단계 기록</small>}
                <FeedbackForm
                  key={`${evaluation.id}:${evaluation.submittedAt ?? ''}:${evaluation.score ?? ''}`}
                  evaluation={evaluation}
                  criteria={getEvaluationCriteria(
                    positions.find((position) => position.id === applicant.positionId),
                  )}
                  criteriaUnavailable={criteriaUnavailable}
                  onRetryCriteria={onRetryPositions}
                  isPending={feedbackPending}
                  error={
                    feedbackError?.evaluationId === evaluation.id
                      ? feedbackError.message
                      : undefined
                  }
                  onSubmit={(values) => onSubmitFeedback(evaluation.id, values)}
                />
                {evaluation.revisions?.map((revision, index) => (
                  <p key={index}>
                    이전 평가: {revision.score}점
                    {revision.criteriaScores?.length
                      ? ` (${revision.criteriaScores.map(({ criterion, score }) => `${criterion} ${score}/5`).join(' · ')})`
                      : ''}{' '}
                    · {revision.reviewer} · {revision.comment} · 수정 사유: {revision.reason}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </section>
        <section className={styles.detailSection} aria-labelledby={`${titleId}-schedule`}>
          <h3 id={`${titleId}-schedule`}>
            {applicant.schedule && !isCurrentInterviewSchedule(applicant)
              ? '이전 면접 일정'
              : '일정'}
          </h3>
          {applicant.schedule ? (
            <p>
              {fullDateLabel(applicant.schedule.date)} · {applicant.schedule.startTime}–
              {applicant.schedule.endTime}
              <br />
              {applicant.schedule.format === 'VIDEO' ? '화상 면접' : '대면 면접'} ·{' '}
              {applicant.schedule.interviewer} ·{' '}
              {SCHEDULE_STATUS_LABELS[applicant.schedule.status ?? 'PLANNED']}
            </p>
          ) : (
            <p className={styles.muted}>등록된 일정이 없습니다.</p>
          )}
        </section>
        <div className={styles.detailActions} role="group" aria-label="현재 채용 단계">
          <StageActionButtons
            applicant={applicant}
            isPending={isPending}
            onMove={onMove}
            onReject={onReject}
          />
        </div>
      </div>
      <div
        role="tabpanel"
        id={`${titleId}-pane-support`}
        aria-labelledby={`${titleId}-tab-support`}
        hidden={pane !== 'support'}
      >
        <div className={styles.detailActions}>
          <Button
            type="button"
            variant="outline"
            onClick={(event) => onCorrection(event.currentTarget)}
          >
            단계 수정
          </Button>
        </div>
        <section className={styles.detailSection}>
          <h3>이 지원자의 다른 지원</h3>
          <details>
            <summary>지원 ID</summary>
            <p>
              지원자: {personKey(applicant)} · 지원 ID: {applicant.id}
            </p>
          </details>
          {applications
            .filter((item) => personKey(item) === personKey(applicant))
            .map((item) => (
              <p key={item.id}>
                <Button
                  variant="outline"
                  type="button"
                  aria-label={`연결 지원 보기: ${item.name} · ${item.id}`}
                  disabled={item.id === applicant.id}
                  onClick={() => onRelatedSelect(item.id)}
                >
                  {item.name} ·{' '}
                  {positions.find((position) => position.id === item.positionId)?.title ?? '미지정'}{' '}
                  · {stageLabel(item.stage)} · {fullDateLabel(item.appliedAt)}
                  {item.previousApplicationId && ' · 재지원'}
                </Button>
              </p>
            ))}
        </section>
        <section className={styles.detailSection}>
          <h3>포지션별 전형 기준</h3>
          <p>
            {positions.find((position) => position.id === applicant.positionId)
              ?.evaluationCriteria || '공통 기준: 평가자·점수·근거 코멘트'}
          </p>
          <p>
            과제:{' '}
            {positions.find((position) => position.id === applicant.positionId)?.assignment ||
              '없음'}
          </p>
          <p>
            필요 면접 회차:{' '}
            {positions.find((position) => position.id === applicant.positionId)
              ?.requiredInterviewRounds ?? 1}
          </p>
          <p>
            JD:{' '}
            {positions.find((position) => position.id === applicant.positionId)?.description ||
              '미등록'}
          </p>
        </section>
        <section className={styles.detailSection} aria-labelledby={`${titleId}-summary`}>
          <h3 id={`${titleId}-summary`}>기본 정보</h3>
          <dl className={styles.detailList}>
            <div>
              <dt>담당자</dt>
              <dd>{applicant.owner ?? '미지정'}</dd>
            </div>
            <div>
              <dt>포지션</dt>
              <dd>{positionTitle ?? '미지정'}</dd>
            </div>
            <div>
              <dt>지원일</dt>
              <dd>{fullDateLabel(applicant.appliedAt)}</dd>
            </div>
            <div>
              <dt>다음 할 일</dt>
              <dd>{work.label}</dd>
            </div>
            <div>
              <dt>마감일</dt>
              <dd>{formatWorkspaceDueDate(applicant.dueDate, isRecruiting(applicant))}</dd>
            </div>
          </dl>
        </section>
      </div>
      <div hidden={pane === 'history'}>
        <ApplicantOperations
          pane={pane === 'support' ? 'support' : 'work'}
          today={today}
          positions={positions}
          applicant={applicant}
          actor={actor}
          pending={isPending}
          save={onOperation}
        />
      </div>
      <div
        role="tabpanel"
        id={`${titleId}-pane-history`}
        aria-labelledby={`${titleId}-tab-history`}
        hidden={pane !== 'history'}
      >
        <section className={styles.detailSection} aria-labelledby={`${titleId}-notes`}>
          <h3 id={`${titleId}-notes`}>메모</h3>
          <p>{applicant.note || '등록된 메모가 없습니다.'}</p>
          {applicant.rejectionReason && (
            <p className={styles.note}>
              <strong>불합격 사유</strong>
              <br />
              {applicant.rejectionReason}
              {applicant.rejectionMemo && (
                <>
                  <br />
                  {applicant.rejectionMemo}
                </>
              )}
            </p>
          )}
          {(applicant.notes ?? []).map((note) => (
            <p className={styles.note} key={note.id}>
              <strong>{note.author}</strong> · {fullDateLabel(note.createdAt)}
              <br />
              {note.text}
            </p>
          ))}
        </section>
        <section className={styles.detailSection} aria-labelledby={`${titleId}-timeline`}>
          <h3 id={`${titleId}-timeline`}>타임라인</h3>
          <ol className={styles.timeline}>
            {(applicant.timeline ?? []).map((event) => (
              <li key={event.id}>
                <span>{fullDateLabel(event.at)}</span>
                {event.label}
                {event.rejectionReason && ` · 사유: ${event.rejectionReason}`}
                {event.rejectionMemo && ` · ${event.rejectionMemo}`}
                {event.actor && ` · 처리자: ${event.actor}`}
                {event.reason && ` · ${event.reason}`}
              </li>
            ))}
          </ol>
        </section>
        <p className={styles.contact}>
          {applicant.email}
          <br />
          {applicant.phone}
        </p>{' '}
      </div>
    </dialog>
  )
}
