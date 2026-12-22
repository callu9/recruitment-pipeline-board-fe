import { useState } from 'react'
import styles from '../../../App.module.css'
import type { Applicant } from '../model/applicant.types'
import { BOARD_PAGE_SIZE, groupApplicantsByStage } from '../model/applicantBoard'
import { getApplicantWorkLine } from '../model/applicantWork'
import { isTerminalStage, STAGES } from '../model/stages'
import { accessibleApplicantName } from '../model/viewLabels'

/** An ended column starts with this many cards; the rest open on request. */
const CLOSED_PREVIEW_SIZE = 3

export function ApplicantBoard({
  applicants,
  selectedId,
  pendingIds,
  onSelect,
  today,
}: {
  applicants: Applicant[]
  selectedId: string | null
  pendingIds: ReadonlySet<string>
  onSelect: (id: string, trigger: HTMLElement) => void
  today: string
}) {
  const groups = groupApplicantsByStage(applicants)
  const [limits, setLimits] = useState<Record<string, number>>({})
  return (
    <div className={styles.boardScroll}>
      <div className={styles.board}>
        {STAGES.map(({ code, label }) => {
          const items = groups[code]
          const closed = isTerminalStage(code)
          const limit = limits[code] ?? (closed ? CLOSED_PREVIEW_SIZE : BOARD_PAGE_SIZE)
          return (
            <section
              key={code}
              aria-labelledby={`board-${code}`}
              className={closed ? `${styles.column} ${styles.closedColumn}` : styles.column}
            >
              <h3 id={`board-${code}`}>
                {label} <span>{items.length}명</span>
              </h3>
              {items.length === 0 ? (
                <p>지원자 없음</p>
              ) : (
                <ul className={styles.cards}>
                  {items.slice(0, limit).map((applicant) => {
                    const next = closed ? null : getApplicantWorkLine(applicant, today)
                    return (
                      <li
                        key={applicant.id}
                        data-applicant-id={applicant.id}
                        aria-busy={pendingIds.has(applicant.id)}
                        data-state={selectedId === applicant.id ? 'selected' : undefined}
                      >
                        <button
                          data-applicant-trigger={applicant.id}
                          type="button"
                          className={styles.card}
                          aria-label={`지원자 상세 보기: ${accessibleApplicantName(applicant)}`}
                          aria-haspopup="dialog"
                          onClick={(event) => onSelect(applicant.id, event.currentTarget)}
                        >
                          <strong>{applicant.name}</strong>
                          <span>
                            {applicant.role}
                            {!closed && applicant.owner && ` · ${applicant.owner}`}
                          </span>
                          {next && (
                            <span
                              className={
                                next.late ? `${styles.cardWork} ${styles.late}` : styles.cardWork
                              }
                            >
                              {next.work.label}
                              {next.due && ` · ${next.due}`}
                            </span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                  {items.length > limit && (
                    <li>
                      <button
                        type="button"
                        className={styles.more}
                        onClick={() =>
                          setLimits({
                            ...limits,
                            [code]: limit < BOARD_PAGE_SIZE ? BOARD_PAGE_SIZE : limit + BOARD_PAGE_SIZE,
                          })
                        }
                      >
                        {limit < BOARD_PAGE_SIZE
                          ? `${Math.min(items.length, BOARD_PAGE_SIZE) - limit}명 더 보기`
                          : '더 보기'}
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
