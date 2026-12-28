import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRightIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import styles from '../../../App.module.css'
import type { Applicant, ApplicantStage, Position } from '../model/applicant.types'
import { BOARD_PAGE_SIZE, groupApplicantsByStage } from '../model/applicantBoard'
import { getApplicantStatus, shortDate } from '../model/applicantSelectors'
import { getAllowedNextStages, isTerminalStage, STAGES } from '../model/stages'
import { accessibleApplicantName, stageLabel } from '../model/viewLabels'
import { isRecruiting } from '../model/workspaceSelectors'
import { StatusPill } from './StatusPill'

export function ApplicantBoard({
  applicants,
  positions,
  positionSelected,
  showOwner,
  openEnded,
  searching,
  narrow,
  selectedId,
  pendingIds,
  onSelect,
  onMove,
  today,
}: {
  /** Already filtered and in urgency order. */
  applicants: Applicant[]
  positions: Position[]
  /** A position is selected, so cards show the years of experience instead of repeating it. */
  positionSelected: boolean
  showOwner: boolean
  /** Ended columns are open (종료 포함). */
  openEnded: boolean
  /** A name search opens the ended columns it has matches in. */
  searching: boolean
  /** Below 760px: stage tabs and the cards of one stage. */
  narrow: boolean
  selectedId: string | null
  pendingIds: ReadonlySet<string>
  onSelect: (id: string, trigger: HTMLElement) => void
  onMove: (applicant: Applicant, stage: ApplicantStage, trigger?: HTMLButtonElement) => void
  today: string
}) {
  const groups = groupApplicantsByStage(applicants)
  const [limits, setLimits] = useState<Partial<Record<ApplicantStage, number>>>({})
  const [unfolded, setUnfolded] = useState<ReadonlySet<ApplicantStage>>(new Set())
  const [tab, setTab] = useState<ApplicantStage>(STAGES[0].code)
  const [movingId, setMovingId] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  // What to focus once the next render has put it on the page: a newly shown card, or the button that replaced the pressed one.
  const focusNext = useRef<string | null>(null)
  useLayoutEffect(() => {
    if (!focusNext.current) return
    root.current?.querySelector<HTMLElement>(focusNext.current)?.focus()
    focusNext.current = null
  })
  function toggleFold(code: ApplicantStage) {
    const next = new Set(unfolded)
    if (!next.delete(code)) next.add(code)
    focusNext.current = `[data-fold="${code}"]`
    setUnfolded(next)
  }
  function column(code: ApplicantStage) {
    const items = groups[code]
    const limit = limits[code] ?? BOARD_PAGE_SIZE
    const rest = items.length - limit
    return (
      <>
        {items.length === 0 ? (
          <p className={styles.none}>없음</p>
        ) : (
          <ul className={styles.cards}>
            {items.slice(0, limit).map((applicant) => (
              <Card
                key={applicant.id}
                applicant={applicant}
                position={positions.find(({ id }) => id === applicant.positionId)}
                positionSelected={positionSelected}
                showOwner={showOwner}
                selected={selectedId === applicant.id}
                pending={pendingIds.has(applicant.id)}
                moving={movingId === applicant.id}
                onMoving={setMovingId}
                onSelect={onSelect}
                onMove={onMove}
                today={today}
              />
            ))}
          </ul>
        )}
        {rest > 0 && (
          <button
            type="button"
            className={styles.more}
            aria-label={`${stageLabel(code)} 지원자 ${Math.min(BOARD_PAGE_SIZE, rest)}명 더 보기`}
            onClick={() => {
              focusNext.current = `[data-stage="${code}"] li:nth-child(${limit + 1}) [data-applicant-trigger]`
              setLimits({ ...limits, [code]: limit + BOARD_PAGE_SIZE })
            }}
          >
            +{rest}
            <ChevronDownIcon aria-hidden="true" />
          </button>
        )}
      </>
    )
  }
  if (narrow) {
    // A name search shows what it found: while the chosen stage has no match, the first stage that has one stands in for it.
    const shown =
      searching && groups[tab].length === 0
        ? (STAGES.find(({ code }) => groups[code].length > 0)?.code ?? tab)
        : tab
    return (
      <div ref={root} className={styles.stageView}>
        <div className={styles.stageTabs} role="group" aria-label="단계">
          {STAGES.map(({ code, label }) => (
            <button
              key={code}
              type="button"
              aria-pressed={shown === code}
              onClick={() => setTab(code)}
            >
              {label} <span>{groups[code].length}</span>
            </button>
          ))}
        </div>
        <section
          className={styles.stageCards}
          data-stage={shown}
          aria-label={`${stageLabel(shown)} ${groups[shown].length}명`}
        >
          {column(shown)}
        </section>
      </div>
    )
  }
  return (
    <div ref={root} className={styles.board}>
      {STAGES.map(({ code, label }) => {
        const items = groups[code]
        const ended = isTerminalStage(code)
        const forced = ended && (openEnded || (searching && items.length > 0))
        if (ended && !forced && !unfolded.has(code))
          return (
            <button
              key={code}
              type="button"
              className={styles.fold}
              data-fold={code}
              aria-expanded="false"
              aria-label={`${label} ${items.length}명`}
              onClick={() => toggleFold(code)}
            >
              <b>{label}</b>
              <span>{items.length}</span>
            </button>
          )
        const late = items.filter(
          (applicant) => getApplicantStatus(applicant, today)?.tone === 'late',
        ).length
        return (
          <section
            key={code}
            className={styles.column}
            data-stage={code}
            aria-label={`${label} ${items.length}명`}
          >
            <div className={styles.columnHead}>
              <h3>
                {label} {items.length > 0 && <span>{items.length}</span>}{' '}
                {late > 0 && <span className={styles.late}>지연 {late}</span>}
              </h3>
              {ended && !forced && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  data-fold={code}
                  aria-expanded="true"
                  aria-label={`${label} 접기`}
                  onClick={() => toggleFold(code)}
                >
                  <XIcon aria-hidden="true" />
                </Button>
              )}
            </div>
            {column(code)}
          </section>
        )
      })}
    </div>
  )
}

function Card({
  applicant,
  position,
  positionSelected,
  showOwner,
  selected,
  pending,
  moving,
  onMoving,
  onSelect,
  onMove,
  today,
}: {
  applicant: Applicant
  position?: Position
  positionSelected: boolean
  showOwner: boolean
  selected: boolean
  pending: boolean
  moving: boolean
  onMoving: (id: string | null) => void
  onSelect: (id: string, trigger: HTMLElement) => void
  onMove: (applicant: Applicant, stage: ApplicantStage, trigger?: HTMLButtonElement) => void
  today: string
}) {
  const status = getApplicantStatus(applicant, today)
  // Only an applicant still in recruiting moves on, the same rule as the detail panel.
  const nextStages = isRecruiting(applicant) ? getAllowedNextStages(applicant.stage) : []
  const moveButton = useRef<HTMLButtonElement>(null)
  const textId = `card-${applicant.id}-text`
  function closeMove() {
    onMoving(null)
    moveButton.current?.focus()
  }
  return (
    <li
      className={styles.card}
      data-applicant-id={applicant.id}
      aria-busy={pending}
      data-state={selected ? 'selected' : undefined}
    >
      <button
        type="button"
        className={styles.cardOpen}
        data-applicant-trigger={applicant.id}
        aria-label={`지원자 상세 보기: ${accessibleApplicantName(applicant)}`}
        aria-describedby={textId}
        aria-haspopup="dialog"
        onClick={(event) => onSelect(applicant.id, event.currentTarget)}
      >
        <strong>{applicant.name}</strong>
        {/* The spaces keep the pieces apart for a screen reader; the flex and grid boxes do not draw them. */}
        <span id={textId} className={styles.cardText}>
          <span className={styles.cardMeta}>
            <span>
              {positionSelected
                ? // Not asked at intake, as in the detail: nothing to say.
                  applicant.experienceYears
                  ? `경력 ${applicant.experienceYears}년`
                  : ''
                : [position?.department, position?.title ?? applicant.role]
                    .filter(Boolean)
                    .join(' · ')}
            </span>{' '}
            <span>
              {showOwner && applicant.owner && `${applicant.owner} · `}
              {shortDate(applicant.appliedAt)} 지원
            </span>
          </span>{' '}
          {pending ? (
            <StatusPill tone="plain">저장 중</StatusPill>
          ) : (
            status && (
              <StatusPill tone={status.tone}>
                <span>{status.label}</span> {status.when && <span>{status.when}</span>}
              </StatusPill>
            )
          )}
        </span>
      </button>
      {nextStages.length > 0 && (
        <Button
          ref={moveButton}
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${applicant.name} 단계 이동`}
          aria-expanded={moving}
          disabled={pending}
          onClick={() => onMoving(moving ? null : applicant.id)}
        >
          <ArrowRightIcon aria-hidden="true" />
        </Button>
      )}
      {moving && nextStages.length > 0 && (
        <form
          className={styles.cardMove}
          onSubmit={(event) => {
            event.preventDefault()
            const stage = new FormData(event.currentTarget).get('stage') as ApplicantStage
            // The form leaves with the focused control; from the icon, focus can follow the card to its new column.
            moveButton.current?.focus()
            onMoving(null)
            // The same path as the detail panel's move: blockers, the confirmation dialog, the pending guard.
            onMove(applicant, stage, moveButton.current ?? undefined)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') closeMove()
          }}
        >
          <NativeSelect
            size="sm"
            name="stage"
            aria-label={`${applicant.name} 이동할 단계`}
            defaultValue={nextStages[0]}
            autoFocus
          >
            {nextStages.map((stage) => (
              <NativeSelectOption key={stage} value={stage}>
                {stageLabel(stage)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button type="submit" size="sm">
            이동
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="취소" onClick={closeMove}>
            <XIcon aria-hidden="true" />
          </Button>
        </form>
      )}
    </li>
  )
}
