import type { Applicant } from '../model/applicant.types'
import { countReasons, getRecruitmentInsights } from '../model/recruitmentInsights'
import { STAGES } from '../model/stages'
import styles from '../../../App.module.css'
const label = (code: string) => STAGES.find((stage) => stage.code === code)?.label ?? code
const average = (values: number[]) =>
  values.length
    ? `${(values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1)}일 (${values.length}건)`
    : '데이터 없음'
export function RecruitmentInsights({ applicants }: { applicants: Applicant[] }) {
  const insights = getRecruitmentInsights(applicants)
  return (
    <section className={styles.view} aria-labelledby="insights-heading">
      <div className={styles.viewHeader}>
        <div>
          <h2 id="insights-heading">리포트</h2>
          <p>
            단계별 전환율과 단계별 소요 기간은 단계 변경 이력이 있는 지원자{' '}
            {insights.measuredApplicants}명 기준입니다.
          </p>
        </div>
      </div>
      <div className={styles.reportCards}>
        <div className={styles.queueSection}>
          <h3>단계별 전환율</h3>
          <p>
            한 단계에서 나간 이동 중 각 경로가 차지한 비율입니다. 전체 지원자 합격률과는 다릅니다.
          </p>
          {insights.transitions.length ? (
            <ul>
              {insights.transitions.map((row) => (
                <li key={`${row.from}-${row.to}`}>
                  {label(row.from)} → {label(row.to)}: {row.count}건 ·{' '}
                  {(row.observedRate * 100).toFixed(1)}%
                </li>
              ))}
            </ul>
          ) : (
            <p>데이터 없음</p>
          )}
        </div>
        <div className={styles.queueSection}>
          <h3>단계별 소요 기간</h3>
          <p>각 단계에 머문 기간입니다. 보류 기간을 포함합니다.</p>
          {STAGES.map((stage) => (
            <p key={stage.code}>
              {stage.label}:{' '}
              {average(
                insights.dwellDays
                  .filter(({ stage: value }) => value === stage.code)
                  .map(({ days }) => days),
              )}
            </p>
          ))}
          <p>접수 → 최종 합격: {average(insights.hiringDays)}</p>
          <p>
            접수 → 입사: {average(insights.startDays)}
            {insights.invalidStarts > 0 &&
              ` · 입사일이 접수일보다 이른 ${insights.invalidStarts}건 제외`}
          </p>
          <p>단계 수정 {insights.correctionCount}건은 전환율에서 제외했습니다.</p>
        </div>
        <div className={styles.queueSection}>
          <h3>종료 사유</h3>
          <p>삭제한 지원자는 집계하지 않습니다.</p>
          {insights.reasons.length ? (
            <ul>
              {countReasons(insights.reasons).map(({ reason, count }) => (
                <li key={reason}>
                  {reason} · {count}건
                </li>
              ))}
            </ul>
          ) : (
            <p>데이터 없음</p>
          )}
        </div>
      </div>
    </section>
  )
}
