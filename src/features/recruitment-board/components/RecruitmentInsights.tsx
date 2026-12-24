import type { CSSProperties } from 'react'
import styles from '../../../App.module.css'
import type { Applicant, Position } from '../model/applicant.types'
import { shortDate } from '../model/applicantSelectors'
import { getPositionInsights, getStageInsights, REPORT_STAGES } from '../model/recruitmentInsights'

const PARTS = [
  ['passed', '통과'],
  ['active', '진행'],
  ['ended', '종료'],
] as const

export function RecruitmentInsights({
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
  const rows = getPositionInsights(positions, applicants, today)
  const { stages, hiringDays } = getStageInsights(applicants)
  return (
    <section className={styles.report} aria-labelledby="insights-heading">
      <h2 id="insights-heading" className="sr-only text-sm">
        리포트
      </h2>
      <section aria-labelledby="report-stages">
        <header>
          <h3 id="report-stages">단계별 현황</h3>
          {hiringDays !== undefined && <p>지원부터 합격까지 평균 {hiringDays}일</p>}
          <ul className={styles.reportLegend} aria-hidden="true">
            {PARTS.map(([part, name]) => (
              <li key={part}>
                <i data-part={part} />
                {name}
              </li>
            ))}
          </ul>
        </header>
        {/* On a phone a row is laid out as a grid; the roles keep it a table for browsers that drop them with the table layout. */}
        <table className={styles.reportStages} role="table" aria-labelledby="report-stages">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                <span className="sr-only">단계</span>
              </th>
              <th role="columnheader" scope="col">
                <span className="sr-only">지원자 수</span>
              </th>
              <th role="columnheader" scope="col">
                통과율
              </th>
              <th role="columnheader" scope="col">
                평균 기간
              </th>
              <th role="columnheader" scope="col">
                종료 사유
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {stages.map((row) => (
              <tr role="row" key={row.stage}>
                <th role="rowheader" scope="row">
                  {row.label}
                </th>
                <td role="cell">
                  <span className="sr-only">
                    {PARTS.map(([part, name]) => `${name} ${row[part]}명`).join(', ')}
                  </span>
                  <span
                    className={styles.reportBar}
                    style={{ '--share': row.share } as CSSProperties}
                    aria-hidden="true"
                  >
                    {PARTS.map(
                      ([part, name]) =>
                        row[part] > 0 && (
                          <i
                            key={part}
                            data-part={part}
                            style={{ '--count': row[part] } as CSSProperties}
                            title={`${name} ${row[part]}명`}
                          >
                            {row[part]}
                          </i>
                        ),
                    )}
                  </span>
                </td>
                <td role="cell">
                  <span className={styles.reportNarrow}>통과 </span>
                  {row.passRate === undefined ? '–' : `${row.passRate}%`}
                </td>
                <td role="cell">
                  <span className={styles.reportNarrow}>평균 </span>
                  {row.averageDays === undefined ? '–' : `${row.averageDays}일`}
                </td>
                <td role="cell">
                  <ul>
                    {row.reasons.map(({ reason, count }) => (
                      <li key={reason}>
                        {reason} {count}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section aria-labelledby="report-positions">
        <header>
          <h3 id="report-positions">포지션별 현황</h3>
        </header>
        <table className={styles.reportPositions} aria-labelledby="report-positions">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">포지션</span>
              </th>
              <th scope="col">마감</th>
              <th scope="col">합격 / 목표</th>
              {REPORT_STAGES.map(({ code, label }) => (
                // On a phone the first two letters name the stage: 서류, 면접, 처우.
                <th scope="col" key={code}>
                  {label.slice(0, 2)}
                  <span className={styles.reportWide}>{label.slice(2)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((position) => {
              // A position that is not hiring shows its status in the positions tab's words.
              const due =
                position.status === 'OPEN'
                  ? shortDate(position.deadline)
                  : position.status === 'PAUSED'
                    ? '일시 중지'
                    : '마감'
              const hired = (
                <>
                  {position.hiredCount} / {position.requiredCount}
                </>
              )
              return (
                <tr key={position.id}>
                  <th scope="row">
                    <button type="button" onClick={() => onNavigate(position.id)}>
                      {position.title}
                    </button>
                    <small>
                      {position.department}
                      <span className={styles.reportNarrow}> · {due}</span>
                    </small>
                  </th>
                  <td>{due}</td>
                  <td>
                    {/* A goal too large for seats shows the number alone, which wraps like other text. */}
                    {position.seats.length ? (
                      <div className={styles.reportFill}>
                        <span aria-hidden="true">
                          {position.seats.map((filled, seat) => (
                            <i key={seat} data-filled={filled || undefined} />
                          ))}
                        </span>
                        {hired}
                      </div>
                    ) : (
                      hired
                    )}
                  </td>
                  {position.stages.map(({ count, longestDays, late }, index) => (
                    <td key={REPORT_STAGES[index]!.code} data-empty={!count || undefined}>
                      {count ? (
                        <b>
                          {count}
                          {/* Read aloud, the count must not run into the days: 4명 42일, not 442일. */}
                          <span className="sr-only">명</span>
                        </b>
                      ) : (
                        '–'
                      )}
                      {longestDays !== undefined && (
                        <span data-late={late || undefined}>
                          {count > 1 && <span className={styles.reportWide}>최장 </span>}
                          {longestDays}일
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </section>
  )
}
