import { Button } from '@/components/ui/button'
import styles from '../../../App.module.css'
import { type Applicant, type Position } from '../model/applicant.types'
import { getPositionSummaries } from '../model/workspaceSelectors'
import { StatusPill } from './StatusPill'
import { fullDateLabel } from '../model/viewLabels'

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
  const summaries = getPositionSummaries(positions, applicants)
  return (
    <section className={styles.view} aria-labelledby="positions-heading">
      <div className={styles.viewHeader}>
        <div>
          <span className={styles.eyebrow}>HEADCOUNT</span>
          <h2 id="positions-heading">포지션</h2>
          <p>포지션별 채용 목표와 파이프라인 현황입니다.</p>
        </div>
        <StatusPill>{positions.length}개 포지션</StatusPill>
      </div>
      <div className={styles.tableWrap}>
        <table className={styles.positionsTable}>
          <caption className={styles.srOnly}>포지션 목록</caption>
          <thead>
            <tr>
              <th>포지션</th>
              <th>충원 현황</th>
              <th>파이프라인</th>
              <th>마감일</th>
              <th>상태</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {summaries.map((position) => (
              <tr key={position.id}>
                <td>
                  <strong>{position.title}</strong>
                  <small>
                    {position.department} · {position.role}
                  </small>
                </td>
                <td>
                  <strong>
                    {position.hiredCount} / {position.requiredCount}
                  </strong>
                  <small>합격 / 목표 · 실제 입사 {position.startedCount}</small>
                </td>
                <td>{position.activeCount}명</td>
                <td className={position.deadline < today ? styles.overdue : ''}>
                  {fullDateLabel(position.deadline)}
                </td>
                <td>
                  <StatusPill
                    tone={
                      position.status === 'OPEN'
                        ? 'green'
                        : position.status === 'PAUSED'
                          ? 'amber'
                          : 'neutral'
                    }
                  >
                    {position.status === 'OPEN'
                      ? '채용 중'
                      : position.status === 'PAUSED'
                        ? '일시 중지'
                        : '마감'}
                  </StatusPill>
                </td>
                <td>
                  <Button variant="link" type="button" onClick={() => onNavigate(position.id)}>
                    지원자 보기
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
