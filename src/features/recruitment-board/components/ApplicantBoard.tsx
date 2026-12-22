import { useState, type ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { Applicant } from '../model/applicant.types'
import { BOARD_PAGE_SIZE, groupApplicantsByStage } from '../model/applicantBoard'
import { STAGES } from '../model/stages'
import { accessibleApplicantName, dateLabel } from '../model/viewLabels'

export function ApplicantBoard({
  applicants,
  selectedId,
  pendingIds,
  onSelect,
  renderActions,
}: {
  applicants: Applicant[]
  selectedId: string | null
  pendingIds: ReadonlySet<string>
  onSelect: (id: string, trigger: HTMLButtonElement) => void
  renderActions: (applicant: Applicant) => ReactNode
}) {
  const groups = groupApplicantsByStage(applicants)
  const [limits, setLimits] = useState<Record<string, number>>({})
  return (
    <div className="max-w-full overflow-x-auto pb-2">
      <div className="grid min-w-280 grid-cols-5 gap-3">
        {STAGES.map(({ code, label }) => {
          const items = groups[code]
          const limit = limits[code] ?? BOARD_PAGE_SIZE
          return (
            <section
              key={code}
              aria-labelledby={`board-${code}`}
              className="flex max-h-176 min-w-0 flex-col rounded-lg border bg-muted/40"
            >
              <h3 id={`board-${code}`} className="p-3 text-sm font-semibold">
                {label} <span className="text-muted-foreground">{items.length}명</span>
              </h3>
              {items.length === 0 ? (
                <p className="p-3 pt-0 text-sm text-muted-foreground">지원자 없음</p>
              ) : (
                <ul className="grid min-h-0 gap-2 overflow-y-auto p-3 pt-0">
                  {items.slice(0, limit).map((applicant) => (
                    <li
                      key={applicant.id}
                      data-applicant-id={applicant.id}
                      aria-busy={pendingIds.has(applicant.id)}
                      data-state={selectedId === applicant.id ? 'selected' : undefined}
                      className="grid gap-2 rounded-lg border bg-background p-3 data-[state=selected]:border-ring"
                    >
                      <Button
                        data-applicant-trigger
                        type="button"
                        variant="applicant"
                        size="applicant"
                        aria-label={`지원자 상세 보기: ${accessibleApplicantName(applicant)}`}
                        aria-pressed={selectedId === applicant.id}
                        onClick={(event) => onSelect(applicant.id, event.currentTarget)}
                      >
                        <span className="grid min-w-0 gap-1">
                          <strong>{applicant.name}</strong>
                          <span className="text-xs whitespace-normal text-muted-foreground">
                            {applicant.role} · 지원 {dateLabel(applicant.appliedAt)}
                          </span>
                        </span>
                      </Button>
                      <Badge
                        variant={
                          applicant.stage === 'REJECTED'
                            ? 'destructive'
                            : applicant.stage === 'HIRED'
                              ? 'outline'
                              : 'secondary'
                        }
                      >
                        {label}
                      </Badge>
                      {renderActions(applicant)}
                    </li>
                  ))}
                  {items.length > limit && (
                    <li>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full"
                        onClick={() => setLimits({ ...limits, [code]: limit + BOARD_PAGE_SIZE })}
                      >
                        더 보기
                      </Button>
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
