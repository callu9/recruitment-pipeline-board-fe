import {
  getApplicantWorkLine,
  getLifecycleLine,
  type ApplicantWorkTarget,
} from '../model/applicantWork'
import { ChevronDownIcon, EllipsisIcon, MailIcon, PhoneIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { ApplicantOperations } from './ApplicantOperations'
import { personKey, getEvaluationCriteria, type ApplicantOperation } from '../model/operations'
import { getRejection, shortDate } from '../model/applicantSelectors'
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import styles from '../../../App.module.css'
import {
  SCHEDULE_STATUS_LABELS,
  type Applicant,
  type ApplicantOwner,
  type ApplicantStage,
  type Position,
  type SubmitApplicantFeedbackRequest,
} from '../model/applicant.types'
import { getAllowedNextStages } from '../model/stages'
import {
  formatWorkspaceDate,
  formatWorkspaceDueDate,
  getCurrentPendingEvaluation,
  isCurrentInterviewSchedule,
  isRecruiting,
} from '../model/workspaceSelectors'
import { FeedbackForm } from './FeedbackForm'
import { dateLabel, fullDateLabel, stageLabel, stageLabelForEvaluation } from '../model/viewLabels'

// The steps of the hiring line; an applicant who was rejected gets one line instead.
const STEPS = [
  ['DOCUMENT_REVIEW', '서류'],
  ['INTERVIEW', '면접'],
  ['OFFER', '처우'],
  ['HIRED', '입사'],
] as const
const CLOSE = '[aria-label="상세 패널 닫기"]'

/** What Tab can reach in the panel right now: nothing hidden or inside a closed details. */
function getFocusable(dialog: HTMLElement) {
  return [
    // One :is() rather than a selector list: jsdom returns a list's matches grouped by selector, not in page order.
    ...dialog.querySelectorAll<HTMLElement>(
      ':is(a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"])',
    ),
  ].filter((item) =>
    item.checkVisibility
      ? item.checkVisibility()
      : !item.closest('[hidden], details:not([open]) > :not(summary)'),
  )
}

export function ApplicantDetail({
  initialTarget,
  today,
  applicant,
  positions,
  onRetryPositions,
  onClose,
  onMove,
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
  onCorrection: (trigger?: HTMLButtonElement) => void
  onSubmitFeedback: (evaluationId: string, values: SubmitApplicantFeedbackRequest) => void
  isPending: boolean
  feedbackPending: boolean
  feedbackError?: { evaluationId: string; message: string }
  onRetryPositions?: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  const pressedBackdrop = useRef(false)
  const lastFocus = useRef<HTMLElement | null>(null)
  const titleId = `detail-title-${applicant.id}`
  const position = positions.find((item) => item.id === applicant.positionId)
  const next = getApplicantWorkLine(applicant, today, true)
  const lifecycle = getLifecycleLine(applicant)
  // Only an applicant still in recruiting moves on; the forward stage is preselected.
  const nextStages = isRecruiting(applicant) ? getAllowedNextStages(applicant.stage) : []
  const [chosenStage, setChosenStage] = useState<ApplicantStage | null>(null)
  const [othersOpen, setOthersOpen] = useState(false)
  const step = STEPS.findIndex(([code]) => code === applicant.stage)
  const rejection = getRejection(applicant)
  const timeline = applicant.timeline ?? []
  const targetStage = chosenStage && nextStages.includes(chosenStage) ? chosenStage : nextStages[0]
  // The evaluation shortcut opens the earliest active pending evaluation, whatever the overall next action is.
  const currentEvaluationId = getCurrentPendingEvaluation(applicant)?.id
  // Without the applicant's position the criteria are unknown, not empty.
  const criteriaUnavailable = Boolean(applicant.positionId) && !position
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
    // The contact form sits inside the collapsed records.
    const records = section?.parentElement?.closest('details')
    if (records) records.open = true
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
    // Modal: focus stays inside and the page behind is inert until the panel closes.
    if (!dialog.open) dialog.showModal()
    dialog.addEventListener('close', close)
    dialog.querySelector<HTMLElement>(CLOSE)?.focus()
    if (initialTarget) focusWork(initialTarget)
    return () => dialog.removeEventListener('close', close)
  }, [initialTarget])
  // A control disabled for a save drops focus to the body; put it back in the panel when the save ends.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (isPending || !dialog || document.activeElement !== document.body) return
    const last = lastFocus.current
    ;(last?.isConnected && !last.matches(':disabled')
      ? last
      : dialog.querySelector<HTMLElement>(CLOSE)
    )?.focus({ preventScroll: true })
  }, [isPending])
  // The move row leaves with an ended stage, while its save is still pending, and takes the focus with it.
  const hasMoveRow = Boolean(targetStage)
  useLayoutEffect(() => {
    if (!hasMoveRow && document.activeElement === document.body)
      dialogRef.current?.querySelector<HTMLElement>(CLOSE)?.focus({ preventScroll: true })
  }, [hasMoveRow])
  function canLeave() {
    return (
      !dialogRef.current?.querySelector('[data-draft-error="true"]') ||
      window.confirm('작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?')
    )
  }
  function close() {
    const dialog = dialogRef.current
    if (!dialog || dialog.hasAttribute('data-closing') || !canLeave()) return
    dialog.setAttribute('data-closing', '')
    // Close once the leave animation ends; none runs under reduced motion.
    const leaving = dialog.getAnimations?.() ?? []
    if (leaving.length)
      void Promise.allSettled(leaving.map((animation) => animation.finished)).then(() =>
        dialog.close(),
      )
    else dialog.close()
  }
  // A click on the backdrop reaches the dialog element itself, outside its box.
  function onBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== event.currentTarget) return false
    const box = event.currentTarget.getBoundingClientRect()
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    )
  }
  const info = (
    <>
      <h3 id={`${titleId}-info`}>지원 정보</h3>
      <dl className={styles.detailList}>
        <div>
          <dt>담당자</dt>
          <dd>{applicant.owner ?? '미지정'}</dd>
        </div>
        <div>
          <dt>포지션</dt>
          <dd>{position?.title ?? '미지정'}</dd>
        </div>
        <div>
          <dt>지원일</dt>
          <dd>{fullDateLabel(applicant.appliedAt)}</dd>
        </div>
        {applicant.dueDate && (
          <div>
            <dt>마감일</dt>
            <dd>{formatWorkspaceDueDate(applicant.dueDate, isRecruiting(applicant), today)}</dd>
          </div>
        )}
        {lifecycle && (
          <div>
            <dt>지원 상태</dt>
            <dd>{lifecycle}</dd>
          </div>
        )}
        <div>
          <dt>이메일</dt>
          <dd>{applicant.email}</dd>
        </div>
        <div>
          <dt>연락처</dt>
          <dd>{applicant.phone}</dd>
        </div>
      </dl>
      {(applicant.resumeUrl || applicant.portfolioUrl) && (
        <p className="flex flex-wrap gap-3 underline underline-offset-4">
          {applicant.resumeUrl && (
            <a href={applicant.resumeUrl} target="_blank" rel="noreferrer">
              이력서 열기
            </a>
          )}
          {applicant.portfolioUrl && (
            <a href={applicant.portfolioUrl} target="_blank" rel="noreferrer">
              포트폴리오 열기
            </a>
          )}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        onClick={(event) => onCorrection(event.currentTarget)}
      >
        단계 수정
      </Button>
      <details className={styles.detailSection}>
        <summary className={styles.operationSummary}>
          이 지원자의 다른 지원
          <ChevronDownIcon aria-hidden="true" />
        </summary>
        <div className="grid justify-items-start gap-2">
          <details>
            <summary>지원 ID</summary>
            <p>
              지원자: {personKey(applicant)} · 지원 ID: {applicant.id}
            </p>
          </details>
          {applications
            .filter((item) => personKey(item) === personKey(applicant))
            .map((item) => (
              <Button
                key={item.id}
                variant="outline"
                type="button"
                className="h-auto min-h-9 max-w-full whitespace-normal"
                aria-label={`연결 지원 보기: ${item.name} · ${item.id}`}
                disabled={item.id === applicant.id}
                onClick={() => onRelatedSelect(item.id)}
              >
                {item.name} ·{' '}
                {positions.find((candidate) => candidate.id === item.positionId)?.title ?? '미지정'}{' '}
                · {stageLabel(item.stage)} · {fullDateLabel(item.appliedAt)}
                {item.previousApplicationId && ' · 재지원'}
              </Button>
            ))}
        </div>
      </details>
      <details className={styles.detailSection}>
        <summary className={styles.operationSummary}>
          포지션별 전형 기준
          <ChevronDownIcon aria-hidden="true" />
        </summary>
        <p>{position?.evaluationCriteria || '공통 기준: 평가자·점수·근거 코멘트'}</p>
        <p>과제: {position?.assignment || '없음'}</p>
        <p>필요 면접 회차: {position?.requiredInterviewRounds ?? 1}</p>
        <p>JD: {position?.description || '미등록'}</p>
      </details>
    </>
  )
  const evaluation = (
    <>
      <h3>평가</h3>
      <div data-work-target="evaluation" className={styles.evaluationList}>
        {(applicant.evaluations ?? []).map((evaluation) => (
          <div
            data-current-work={evaluation.id === currentEvaluationId || undefined}
            className={styles.evaluation}
            key={evaluation.id}
          >
            <span>{stageLabelForEvaluation(evaluation.type, evaluation.round)}</span>
            <span className={evaluation.status === 'PENDING' ? styles.muted : undefined}>
              {evaluation.status === 'PENDING' ? '작성 필요' : `${evaluation.score ?? '—'}점`}
            </span>
            <small>
              {evaluation.reviewer} ·{' '}
              {evaluation.submittedAt
                ? `작성 ${fullDateLabel(evaluation.submittedAt)}`
                : `마감 ${dateLabel(evaluation.dueDate)}`}
            </small>
            {evaluation.comment && <p className={styles.evaluationComment}>{evaluation.comment}</p>}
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
              criteria={getEvaluationCriteria(position)}
              criteriaUnavailable={criteriaUnavailable}
              onRetryCriteria={onRetryPositions}
              isPending={feedbackPending}
              error={
                feedbackError?.evaluationId === evaluation.id ? feedbackError.message : undefined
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
    </>
  )
  const schedule = (
    <>
      <h3>
        {applicant.schedule && !isCurrentInterviewSchedule(applicant) ? '이전 면접 일정' : '일정'}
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
      {applicant.schedule?.history?.map((item, index) => (
        <p key={index} className={styles.muted}>
          일정 이력: {item.round ?? 1}회차 · {formatWorkspaceDate(item.date)} {item.startTime} ·{' '}
          {SCHEDULE_STATUS_LABELS[item.status ?? 'PLANNED']}
        </p>
      ))}
    </>
  )
  const record = (
    <>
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
    </>
  )
  return (
    <dialog
      ref={dialogRef}
      className={styles.detailPanel}
      aria-labelledby={titleId}
      // Focusable itself, so a click on plain text keeps the keyboard inside the panel.
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          close()
        }
        if (event.key !== 'Tab') return
        // A modal dialog lets Tab leave for the browser's own controls; keep it going round the panel.
        const items = getFocusable(event.currentTarget)
        const edge = event.shiftKey ? items[0] : items.at(-1)
        const active = document.activeElement
        if (active === edge || (event.shiftKey && active === event.currentTarget)) {
          event.preventDefault()
          ;(event.shiftKey ? items.at(-1) : items[0])?.focus()
        }
      }}
      onFocus={(event) => {
        lastFocus.current = event.target
      }}
      onMouseDown={(event) => {
        pressedBackdrop.current = onBackdrop(event)
      }}
      onClick={(event) => {
        // A drag that only ends on the backdrop (a text selection) must not close the panel.
        if (pressedBackdrop.current && onBackdrop(event)) close()
      }}
    >
      <ApplicantOperations
        today={today}
        positions={positions}
        applicant={applicant}
        actor={actor}
        pending={isPending}
        save={onOperation}
        othersOpen={othersOpen}
        sections={{ evaluation, schedule }}
      >
        {(forms, records, hasOthers) => (
          <>
            <div className={styles.detailTop}>
              <div className={styles.detailTitle}>
                <div>
                  <h2 id={titleId}>{applicant.name}</h2>
                  <p>
                    <b>{position?.title ?? applicant.role}</b>
                    {position && (
                      <>
                        <span>{position.department}</span>
                        <span>
                          최종합격{' '}
                          {
                            applications.filter(
                              (item) => item.positionId === position.id && item.stage === 'HIRED',
                            ).length
                          }{' '}
                          / 목표 {position.requiredCount}
                        </span>
                      </>
                    )}
                    <span>{shortDate(applicant.appliedAt)} 지원</span>
                  </p>
                </div>
                {applicant.email && (
                  <Button asChild variant="ghost" size="icon">
                    <a href={`mailto:${applicant.email}`} aria-label="이메일" title={applicant.email}>
                      <MailIcon aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {applicant.phone && (
                  <Button asChild variant="ghost" size="icon">
                    <a href={`tel:${applicant.phone}`} aria-label="전화" title={applicant.phone}>
                      <PhoneIcon aria-hidden="true" />
                    </a>
                  </Button>
                )}
                {hasOthers && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="다른 작업"
                    title="다른 작업"
                    aria-expanded={othersOpen}
                    data-others-toggle
                    onClick={() => {
                      setOthersOpen(!othersOpen)
                      // The other forms open at the end of the left column, usually below the fold.
                      if (!othersOpen)
                        requestAnimationFrame(() =>
                          dialogRef.current
                            ?.querySelector('[data-operation-group="other"]')
                            ?.scrollIntoView?.({ block: 'nearest' }),
                        )
                    }}
                  >
                    <EllipsisIcon aria-hidden="true" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="상세 패널 닫기"
                  title="닫기"
                  onClick={close}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              </div>
              {applicant.stage === 'REJECTED' ? (
                <p className={styles.detailEnd}>
                  {rejection.stage
                    ? `${STEPS.find(([code]) => code === rejection.stage)?.[1] ?? stageLabel(rejection.stage)}에서 불합격`
                    : '불합격'}
                  <span>
                    {rejection.at && ` · ${shortDate(rejection.at)}`}
                    {rejection.reason && ` · ${rejection.reason}`}
                  </span>
                </p>
              ) : (
                <ol className={styles.steps} aria-label="전형">
                  {STEPS.map(([code, label], index) => (
                    <li
                      key={code}
                      data-step={index < step ? 'done' : index === step ? 'now' : undefined}
                      aria-current={index === step ? 'step' : undefined}
                    >
                      {label}
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <div className={styles.detailBody}>
              <div className={styles.detailMain}>
                {next && (
                  <>
                    <h3>다음 할 일</h3>
                    <div className={styles.workLine}>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => requestAnimationFrame(() => focusWork(next.work.target))}
                      >
                        {next.work.label}
                      </Button>
                      {next.due && (
                        <span className={next.late ? styles.late : styles.muted}>{next.due}</span>
                      )}
                    </div>
                    <p className={styles.muted}>{next.work.reason}</p>
                  </>
                )}
                {forms}
              </div>
              <aside className={styles.detailSide} aria-labelledby={`${titleId}-info`}>
                {info}
              </aside>
            </div>
            <details className={styles.detailRecords}>
              <summary>
                기록 {timeline.length}
                <ChevronDownIcon aria-hidden="true" />
              </summary>
              <div>
                {record}
                {records}
                <h3>이력</h3>
                <ol className={styles.timeline}>
                  {timeline.map((event) => (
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
              </div>
            </details>
            {targetStage && (
              <div
                className={styles.detailFoot}
                role="group"
                aria-label="현재 채용 단계"
                aria-busy={isPending}
              >
                <NativeSelect
                  aria-label="이동할 단계"
                  value={targetStage}
                  disabled={isPending}
                  onChange={(event) => setChosenStage(event.target.value as ApplicantStage)}
                >
                  {nextStages.map((stage) => (
                    <NativeSelectOption key={stage} value={stage}>
                      {stageLabel(stage)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <Button
                  type="button"
                  disabled={isPending}
                  onClick={(event) => onMove(targetStage, event.currentTarget)}
                >
                  {isPending ? '저장 중' : '이동'}
                </Button>
              </div>
            )}
          </>
        )}
      </ApplicantOperations>
    </dialog>
  )
}
