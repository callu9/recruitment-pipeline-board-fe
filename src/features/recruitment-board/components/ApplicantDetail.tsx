import { getLifecycleLine, type ApplicantWorkTarget } from '../model/applicantWork'
import {
  ChevronDownIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  MailIcon,
  PhoneIcon,
  XIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { ApplicantOperations } from './ApplicantOperations'
import {
  personKey,
  getAssignmentStatus,
  getRequirements,
  type ApplicantOperation,
} from '../model/operations'
import {
  getLatestJudgements,
  getRecordRows,
  getRejection,
  getStageBlock,
  shortDate,
} from '../model/applicantSelectors'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react'
import styles from '../../../App.module.css'
import type {
  Applicant,
  ApplicantEvaluation,
  ApplicantOwner,
  ApplicantStage,
  Position,
  SubmitApplicantFeedbackRequest,
} from '../model/applicant.types'
import { getAllowedNextStages, getCurrentStageEvaluation, isHired } from '../model/stages'
import { getCurrentPendingEvaluation, isRecruiting } from '../model/workspaceSelectors'
import { EvaluationRecord } from './EvaluationRecord'
import { FeedbackForm } from './FeedbackForm'
import { RequirementList } from './RequirementList'
import { fullDateLabel, stageLabel, stageLabelForEvaluation } from '../model/viewLabels'

// The steps of the hiring line; an applicant who was rejected gets one line instead.
const STEPS = [
  ['DOCUMENT_REVIEW', '서류'],
  ['INTERVIEW', '면접'],
  ['OFFER', '처우'],
  ['HIRED', '입사'],
] as const
const CLOSE = '[aria-label="상세 패널 닫기"]'
// The evaluation form of the block: the one a correction puts there and takes away again.
const EVALUATION = '[data-work-target="evaluation"]'
// The buttons of the block that reopen the stage's written evaluation; every other one opens the form it names.
const REVISE = ['다시 평가', '평가 수정']
// One written state of an evaluation: a save changes it. submittedAt is a day, so a correction saved the same day is told apart by its revisions.
const version = (evaluation?: ApplicantEvaluation) =>
  evaluation
    ? `${evaluation.id}:${evaluation.submittedAt ?? ''}:${evaluation.revisions?.length ?? 0}`
    : ''
// The one operation form that lives in 기록, not under the block.
const CONTACT = '연락 기록'
// The ⋯ menu, the same at every stage. 단계 정정 opens the correction dialog; the rest open their form.
const MENU = [
  '지원 정보 편집',
  '포지션 배정 변경',
  '담당 업무 편집',
  '지원 상태 관리',
  '단계 정정',
  '보관·복원',
  '지원 건 삭제',
]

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
  const block = getStageBlock(applicant, Boolean(getAssignmentStatus(applicant, positions)), today)
  const lifecycle = getLifecycleLine(applicant)
  // Only an applicant still in recruiting moves on.
  const nextStages = isRecruiting(applicant) ? getAllowedNextStages(applicant.stage) : []
  const [chosen, setChosen] = useState<{ stage: ApplicantStage; version: string } | null>(null)
  // Opened on a form, the panel starts with it as the open one. A form shown only on a later pass is still hidden when the focus is sent to it, and the effect that folds the contact form for another one would close it again on the first pass.
  const [openForm, setOpenForm] = useState<string | null>(
    initialTarget && initialTarget !== 'evaluation' && initialTarget !== 'progress'
      ? initialTarget
      : null,
  )
  const [menuOpen, setMenuOpen] = useState(false)
  const [memoError, setMemoError] = useState('')
  const menuBox = useRef<HTMLDivElement>(null)
  const menuToggle = useRef<HTMLButtonElement>(null)
  const step = STEPS.findIndex(([code]) => code === applicant.stage)
  const rejection = getRejection(applicant)
  const records = getRecordRows(applicant, today)
  const related = applications.filter((item) => personKey(item) === personKey(applicant))
  const requirements = getRequirements(position)
  const latest = getLatestJudgements(applicant)
  // Without the applicant's position the requirements are unknown, not none.
  const requirementsUnavailable = Boolean(applicant.positionId) && !position
  // The evaluation being written: a submitted one of any stage once its correction is asked for, or else the earliest pending one of this stage. A saved correction changes its version, which ends it.
  const stageEvaluation = getCurrentStageEvaluation(applicant)
  const submitted = stageEvaluation?.status === 'SUBMITTED' ? stageEvaluation : undefined
  const pending = getCurrentPendingEvaluation(applicant)
  const [revising, setRevising] = useState('')
  const editing =
    applicant.evaluations?.find(
      (item) => item.status === 'SUBMITTED' && version(item) === revising,
    ) ?? pending
  // A correction has the block to itself: a title that names its evaluation, and nothing of the next action until it is saved or left.
  const correcting = editing !== pending ? editing : undefined
  const { status, rows, tasks, actions } = correcting
    ? { status: undefined, rows: [], tasks: [], actions: [] }
    : block
  // Where the correction was opened from, for 취소 to give the focus back: the row of 기록, or null for the block's own button.
  const revisedFrom = useRef<HTMLElement | null>(null)
  const reviseButton = useRef<HTMLButtonElement>(null)
  // The evaluation row of 기록 that is unfolded.
  const [openRecord, setOpenRecord] = useState('')
  // 단계 이동 of the ⋯ menu hands the foot to the move row, until the evaluation of this stage is edited again or saved. A correction takes the foot over it and gives it back.
  const [movingFor, setMovingFor] = useState('')
  const foot =
    editing && movingFor !== version(editing) ? 'evaluate' : nextStages.length ? 'move' : 'none'
  const [footSlot, setFootSlot] = useState<HTMLDivElement | null>(null)
  // The stage's evaluation picks the move: 불합격 after that result, the next stage otherwise. A stage chosen by hand lasts until the evaluation changes.
  const targetStage =
    chosen?.version === version(stageEvaluation) && nextStages.includes(chosen.stage)
      ? chosen.stage
      : submitted?.result === 'FAIL' && nextStages.includes('REJECTED')
        ? 'REJECTED'
        : nextStages[0]
  onCloseRef.current = onClose
  const focusWorkRef = useRef(focusWork)
  /** Opens the work's place in the panel and moves the focus there: the evaluation, the move row or a form by its title. */
  function focusWork(target: string, opened = false) {
    const dialog = dialogRef.current
    if (!dialog) return
    const section =
      target === 'evaluation'
        ? dialog.querySelector<HTMLElement>(EVALUATION)
        : target === 'progress'
          ? dialog.querySelector<HTMLElement>('[aria-label="현재 채용 단계"]')
          : dialog.querySelector<HTMLElement>(`[data-operation-title="${target}"]`)
    // A form opened here stays open when its save changes what the next action is.
    if (section?.matches('[data-operation-title]') && !opened) setOpenForm(target)
    // A form the stage does not show up front is hidden until it is the open one.
    if (section?.closest('[hidden]') && !opened) {
      // React removes `hidden` after this call returns; focus the form once it has.
      requestAnimationFrame(() => focusWorkRef.current(target, true))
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
  // The foot changes with the work and takes the focus with it: a saved evaluation hands over to the move row, an ended stage has none.
  // Focus left on the close button for want of a move row follows the foot once more: a move that failed brings its row back.
  const parked = useRef(false)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const closeButton = dialog?.querySelector<HTMLElement>(CLOSE)
    const active = document.activeElement
    if (!dialog || !(active === document.body || (parked.current && active === closeButton))) return
    const stage = dialog.querySelector<HTMLElement>('[aria-label="이동할 단계"]:not(:disabled)')
    parked.current = !stage
    ;(stage ?? closeButton)?.focus({ preventScroll: true })
  }, [foot])
  // A control disabled for a save drops focus to the body; put it back in the panel when the save ends.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (isPending || feedbackPending || !dialog || document.activeElement !== document.body) return
    const last = lastFocus.current
    ;(last?.isConnected && !last.matches(':disabled')
      ? last
      : dialog.querySelector<HTMLElement>(CLOSE)
    )?.focus({ preventScroll: true })
  }, [isPending, feedbackPending])
  // One operation form at a time: the contact form in 기록 folds when another is opened. It stays mounted, so its draft stays.
  useEffect(() => {
    const contact = dialogRef.current?.querySelector<HTMLDetailsElement>(
      `[data-operation-title="${CONTACT}"]`,
    )
    if (contact && openForm !== CONTACT) contact.open = false
  }, [openForm])
  /** Asks before what was typed is dropped: a form whose draft could not be stored loses it when it goes. `form` narrows that to the one being left. */
  function canLeave(form = '') {
    return (
      !dialogRef.current?.querySelector(`${form}[data-draft-error="true"]`) ||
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
  // Escape closes the open menu first, wherever the focus is; the panel only when no menu is open.
  function dismiss() {
    if (!menuOpen) return close()
    setMenuOpen(false)
    menuToggle.current?.focus()
  }
  // The menu closes on a press outside it; focus returns to its button unless the press put it on another control.
  useEffect(() => {
    if (!menuOpen) return
    const closeMenu = (event: PointerEvent) => {
      if (menuBox.current?.contains(event.target as Node)) return
      setMenuOpen(false)
      requestAnimationFrame(() => {
        const active = document.activeElement
        if (!active || active === document.body || active === dialogRef.current)
          menuToggle.current?.focus({ preventScroll: true })
      })
    }
    document.addEventListener('pointerdown', closeMenu)
    return () => document.removeEventListener('pointerdown', closeMenu)
  }, [menuOpen])
  function pickMenu(title: string) {
    setMenuOpen(false)
    if (title === '단계 정정') onCorrection(menuToggle.current ?? undefined)
    else if (title === '단계 이동') {
      // The move row belongs to the screen under a correction: one in progress is left as 취소 leaves it, or kept with the focus in its form.
      if (correcting && !canLeave(EVALUATION)) return focusWork('evaluation')
      setRevising('')
      setMovingFor(version(pending))
      // The move row is there after this render.
      requestAnimationFrame(() => focusWorkRef.current('progress'))
    } else focusWork(title)
  }
  /** Opens a submitted evaluation's form in the block, for its correction, unless the evaluation form it would take the place of is kept. `row` is the row of 기록 it was asked from. */
  function revise(evaluation?: ApplicantEvaluation, row: HTMLElement | null = null) {
    // Before anything changes: a press that is declined leaves the open correction its own way back.
    if (!canLeave(EVALUATION)) return
    revisedFrom.current = row
    setRevising(version(evaluation))
    requestAnimationFrame(() => focusWorkRef.current('evaluation'))
  }
  /** Leaves a correction unsaved: the screen is the one before it, what was typed stays as the draft, and the focus goes back to the button that opened it. */
  function cancelRevision() {
    if (!canLeave(EVALUATION)) return
    setRevising('')
    // That button is back after this render.
    requestAnimationFrame(() => {
      const row = revisedFrom.current
      // A row folded meanwhile has only its own button.
      const opener = row
        ? (row.querySelector<HTMLElement>(':scope > div button') ?? row.querySelector('button'))
        : reviseButton.current
      const records = opener?.closest('details')
      if (records) records.open = true
      opener?.focus()
    })
  }
  function act(action: string) {
    if (REVISE.includes(action)) revise(submitted)
    else focusWork(action)
  }
  // Same save as 담당 업무 편집 → 새 메모: the owner and the work stay as they are.
  async function addMemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = event.currentTarget.elements.namedItem('memo') as HTMLInputElement
    const note = input.value.trim()
    if (!note) return
    setMemoError('')
    const problem = await onOperation(
      {
        kind: 'work',
        owner: applicant.owner ?? actor,
        dueDate: applicant.dueDate ?? '',
        nextAction: applicant.nextAction ?? '',
        note,
      },
      actor,
    )
    if (problem) setMemoError(problem)
    else input.value = ''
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
  const facts = [
    [
      '경력',
      [applicant.experienceYears ? `${applicant.experienceYears}년` : '', applicant.currentCompany]
        .filter(Boolean)
        .join(' · '),
    ],
    ['기술', applicant.skills.join(' · ')],
    [
      '희망 연봉',
      applicant.desiredSalary ? `${applicant.desiredSalary.toLocaleString('ko-KR')}만 원` : '',
    ],
    ['입사 가능', applicant.availableFrom ? fullDateLabel(applicant.availableFrom) : ''],
    ['지원 경로', applicant.source ?? ''],
    ['담당', applicant.owner ?? ''],
  ].filter(([, value]) => value)
  const info = (
    <div className={styles.detailAside}>
      <aside className={styles.detailSide} aria-label="지원 정보">
        {(applicant.resumeUrl || applicant.portfolioUrl) && (
          <p className={styles.sideLinks}>
            {applicant.resumeUrl && (
              <a href={applicant.resumeUrl} target="_blank" rel="noreferrer">
                이력서
                <ExternalLinkIcon aria-hidden="true" />
              </a>
            )}
            {applicant.portfolioUrl && (
              <a href={applicant.portfolioUrl} target="_blank" rel="noreferrer">
                포트폴리오
                <ExternalLinkIcon aria-hidden="true" />
              </a>
            )}
          </p>
        )}
        <dl className={styles.detailList}>
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </aside>
      {related.length > 1 && (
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
            {related.map((item) => (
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
      )}
    </div>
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
        dismiss()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          dismiss()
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
        // The menu closes once the focus is on a control outside it. The panel itself takes the focus on a press on plain content, which the press handler closes.
        if (
          menuOpen &&
          event.target !== event.currentTarget &&
          !menuBox.current?.contains(event.target)
        )
          setMenuOpen(false)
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
        positions={positions}
        applicant={applicant}
        actor={actor}
        pending={isPending}
        save={onOperation}
        open={openForm}
        onOpen={setOpenForm}
        today={today}
      >
        {(forms, contactForm) => (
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
                              (item) => item.positionId === position.id && isHired(item),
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
                    <a
                      href={`mailto:${applicant.email}`}
                      aria-label="이메일"
                      title={applicant.email}
                    >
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
                <div ref={menuBox} className={styles.filter}>
                  <Button
                    ref={menuToggle}
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="다른 작업"
                    title="다른 작업"
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen(!menuOpen)}
                  >
                    <EllipsisIcon aria-hidden="true" />
                  </Button>
                  {menuOpen && (
                    <div className={`${styles.floating} ${styles.menu}`}>
                      {(foot === 'evaluate' && nextStages.length
                        ? ['단계 이동', ...MENU]
                        : MENU
                      ).map((title) => (
                        <Button
                          key={title}
                          type="button"
                          variant="ghost"
                          onClick={() => pickMenu(title)}
                        >
                          {title}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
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
              {lifecycle && <p className={styles.detailEnd}>{lifecycle}</p>}
            </div>
            <div className={styles.detailBody}>
              <div className={styles.detailMain}>
                {/* The one thing to do now: its title and due date, what the stage has on record, the form or the buttons. A form opened from here or the ⋯ menu comes under it. */}
                <section
                  className={styles.stageBlock}
                  hidden={
                    !(
                      status ||
                      rows.length ||
                      tasks.length ||
                      actions.length ||
                      editing ||
                      (openForm && openForm !== CONTACT)
                    )
                  }
                >
                  {correcting && (
                    <h3 className={styles.blockTitle}>
                      {`${stageLabelForEvaluation(correcting.type, correcting.round)} 평가 수정`}
                    </h3>
                  )}
                  {status && (
                    <h3 className={styles.blockTitle}>
                      {status.label}
                      {status.when && (
                        <span className={styles.status} data-tone={status.tone}>
                          {status.when}
                        </span>
                      )}
                    </h3>
                  )}
                  {rows.length > 0 && (
                    <dl className={styles.detailList}>
                      {rows.map(({ label, value, link }) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>
                            {value}
                            {link && (
                              <>
                                {' · '}
                                <a href={link} target="_blank" rel="noreferrer">
                                  참여 링크
                                </a>
                              </>
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {tasks.length > 0 && (
                    <ul className={styles.blockTasks}>
                      {tasks.map((task, index) => (
                        <li key={index}>{task}</li>
                      ))}
                    </ul>
                  )}
                  {editing && (
                    <FeedbackForm
                      key={version(editing)}
                      evaluation={editing}
                      requirements={requirements}
                      latest={latest}
                      footSlot={foot === 'evaluate' ? footSlot : null}
                      onEdit={() => {
                        // A correction has the foot already; the move row of the screen under it stays.
                        if (!correcting) setMovingFor('')
                      }}
                      onCancel={correcting && cancelRevision}
                      unavailable={requirementsUnavailable}
                      onRetry={onRetryPositions}
                      isPending={feedbackPending}
                      error={
                        feedbackError?.evaluationId === editing.id
                          ? feedbackError.message
                          : undefined
                      }
                      // The one who evaluates is the one working now.
                      onSubmit={(values) =>
                        onSubmitFeedback(editing.id, { ...values, reviewer: actor })
                      }
                    />
                  )}
                  {actions.length > 0 && (
                    <div className={styles.blockActions}>
                      {actions.map((action) => (
                        <Button
                          key={action}
                          ref={REVISE.includes(action) ? reviseButton : undefined}
                          type="button"
                          variant="outline"
                          disabled={isPending || feedbackPending}
                          onClick={() => act(action)}
                        >
                          {action}
                        </Button>
                      ))}
                    </div>
                  )}
                  {forms}
                </section>
                {!editing && requirements.must.length + requirements.nice.length > 0 && (
                  <div>
                    <h3 className={styles.subTitle}>요건</h3>
                    <RequirementList requirements={requirements} latest={latest} />
                  </div>
                )}
              </div>
              {info}
            </div>
            <details className={styles.detailRecords}>
              <summary>
                기록 {records.length}
                <ChevronDownIcon aria-hidden="true" />
              </summary>
              <div>
                <ol className={styles.recordList}>
                  {records.map(({ id, at, text, author, evaluation }) => {
                    const cells = (
                      <>
                        <span>{shortDate(at)}</span>
                        <span>
                          {text}
                          {evaluation && <ChevronDownIcon aria-hidden="true" />}
                        </span>
                        <span>{author}</span>
                      </>
                    )
                    return (
                      <li key={`${id}:${at}`}>
                        {evaluation ? (
                          // A submitted evaluation unfolds in place: Enter and Space toggle it and the focus stays on the row.
                          <button
                            type="button"
                            aria-expanded={openRecord === id}
                            onClick={() => setOpenRecord(openRecord === id ? '' : id)}
                          >
                            {cells}
                          </button>
                        ) : (
                          cells
                        )}
                        {evaluation && openRecord === id && (
                          <div>
                            <EvaluationRecord evaluation={evaluation} nice={requirements.nice} />
                            {editing !== evaluation && (
                              <div className={styles.blockActions}>
                                <Button
                                  type="button"
                                  variant="outline"
                                  disabled={isPending || feedbackPending}
                                  onClick={(event) =>
                                    revise(evaluation, event.currentTarget.closest('li'))
                                  }
                                >
                                  평가 수정
                                </Button>
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ol>
                <form className={styles.memoRow} aria-busy={isPending} onSubmit={addMemo}>
                  <Input
                    name="memo"
                    aria-label="메모"
                    placeholder="메모"
                    required
                    disabled={isPending}
                  />
                  <Button type="submit" variant="outline" disabled={isPending}>
                    추가
                  </Button>
                </form>
                {memoError && <p role="alert">{memoError}</p>}
                {contactForm}
              </div>
            </details>
            {/* The foot belongs to the evaluation while it is being written: its result and save come here from the form. */}
            {foot === 'evaluate' && (
              <div key="evaluate" className={styles.detailFoot} ref={setFootSlot} />
            )}
            {foot === 'move' && targetStage && (
              <div
                key="move"
                className={styles.detailFoot}
                role="group"
                aria-label="현재 채용 단계"
                aria-busy={isPending}
              >
                <NativeSelect
                  aria-label="이동할 단계"
                  value={targetStage}
                  disabled={isPending}
                  onChange={(event) =>
                    setChosen({
                      stage: event.target.value as ApplicantStage,
                      version: version(stageEvaluation),
                    })
                  }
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
