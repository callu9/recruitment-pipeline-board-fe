import { Button } from '@/components/ui/button'
import { PencilIcon, PlusIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import styles from '../../../App.module.css'
import { type Applicant, type Position } from '../model/applicant.types'
import { shortDate } from '../model/applicantSelectors'
import { getPositionRows } from '../model/recruitmentInsights'
import { POSITION_STATUS_LABELS } from '../model/viewLabels'
import { HireFill } from './HireFill'
import { PositionPanel } from './RecruitmentManagement'
import { StatusPill } from './StatusPill'

export function PositionsView({
  positions,
  applicants,
  onNavigate,
  today,
}: {
  positions: Position[]
  applicants: Applicant[]
  onNavigate: (positionId: string) => void
  today: string
}) {
  /** The position open in the panel: its ID, '' for a new one, null while the panel is closed. */
  const [editing, setEditing] = useState<string | null>(null)
  const opener = useRef<HTMLButtonElement | null>(null)
  function open(id: string, trigger: HTMLButtonElement) {
    opener.current = trigger
    setEditing(id)
  }
  return (
    <section className={`${styles.pipeline} ${styles.tabView}`} aria-labelledby="positions-heading">
      <h2 id="positions-heading" className="sr-only text-sm">
        포지션
      </h2>
      <div className={styles.tabCard}>
        <table className={styles.positionsTable}>
          <caption className="sr-only">포지션 목록</caption>
          <colgroup>
            <col />
            <col className={styles.wideOnly} />
            <col className={styles.wideOnly} />
            <col className={styles.wideOnly} />
            <col className={styles.wideOnly} />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">포지션</th>
              <th scope="col" className={styles.wideOnly}>
                상태
              </th>
              <th scope="col" className={styles.wideOnly}>
                마감
              </th>
              <th scope="col" className={styles.wideOnly}>
                필수 요건
              </th>
              <th scope="col" className={styles.wideOnly}>
                진행 중
              </th>
              <th scope="col">합격 / 목표</th>
              {/* Named for the pencils under it: with only the + inside, they would be read as 새 포지션. */}
              <th scope="col" aria-label="수정">
                <Button
                  size="icon"
                  type="button"
                  aria-label="새 포지션"
                  title="새 포지션"
                  onClick={(event) => open('', event.currentTarget)}
                >
                  <PlusIcon aria-hidden="true" />
                </Button>
              </th>
            </tr>
          </thead>
          <tbody>
            {getPositionRows(positions, applicants, today).map((position) => {
              const hiring = position.status === 'OPEN'
              const status = POSITION_STATUS_LABELS[position.status]
              const deadline = shortDate(position.deadline)
              const must = position.requirements?.must.join(', ')
              return (
                <tr key={position.id}>
                  <td>
                    <button
                      type="button"
                      className={styles.nameButton}
                      onClick={() => onNavigate(position.id)}
                    >
                      {position.title}
                    </button>
                    <small>
                      {position.department}
                      <span className={styles.narrowOnly}>
                        {' '}
                        · {hiring ? `${deadline} 마감` : status}
                      </span>
                    </small>
                  </td>
                  <td className={styles.wideOnly}>
                    {hiring ? status : <StatusPill tone="plain">{status}</StatusPill>}
                  </td>
                  <td
                    className={`${styles.wideOnly} ${hiring ? '' : styles.faint}`}
                    data-late={position.late || undefined}
                  >
                    {deadline}
                  </td>
                  <td className={styles.wideOnly} title={must || undefined}>
                    {must || <span className={styles.faint}>–</span>}
                  </td>
                  <td className={styles.wideOnly}>{position.activeCount}</td>
                  <td>
                    <HireFill
                      hiredCount={position.hiredCount}
                      requiredCount={position.requiredCount}
                      seats={position.seats}
                    />
                    {position.startedCount > 0 && <small>입사 {position.startedCount}</small>}
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      size="icon"
                      type="button"
                      aria-label={`${position.title} 수정`}
                      title={`${position.title} 수정`}
                      onClick={(event) => open(position.id, event.currentTarget)}
                    >
                      <PencilIcon aria-hidden="true" />
                    </Button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {editing !== null && (
        <PositionPanel
          key={editing}
          position={positions.find(({ id }) => id === editing)}
          onClose={() => {
            setEditing(null)
            opener.current?.focus()
          }}
        />
      )}
    </section>
  )
}
