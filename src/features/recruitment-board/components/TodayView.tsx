import styles from '../../../App.module.css'
import { type Applicant, type Position } from '../model/applicant.types'
import { getTodayGroups } from '../model/applicantSelectors'
import { type ApplicantWorkTarget } from '../model/applicantWork'
import { accessibleApplicantName } from '../model/viewLabels'
import { getTodayActionableApplicants } from '../model/workspaceSelectors'
import { PressRow } from './PressRow'
import { OwnerSwitch } from './Segments'
import { DueTag } from './StatusPill'

export function TodayView({
  applicants,
  positions,
  actor,
  mine,
  onMineChange,
  onSelect,
  today,
}: {
  applicants: Applicant[]
  positions: Position[]
  /** The acting user: 내 담당 keeps this owner's applicants. */
  actor: string
  mine: boolean
  onMineChange: (mine: boolean) => void
  onSelect: (id: string, trigger?: HTMLButtonElement, target?: ApplicantWorkTarget) => void
  today: string
}) {
  const everyone = getTodayActionableApplicants(applicants, today)
  const own = everyone.filter((applicant) => applicant.owner === actor)
  const groups = getTodayGroups(mine ? own : everyone, today)
  return (
    <section className={`${styles.pipeline} ${styles.tabView}`} aria-labelledby="today-heading">
      <h2 id="today-heading" className="sr-only text-sm">
        오늘 할 일
      </h2>
      <div className={styles.toolbar}>
        <OwnerSwitch
          mine={mine}
          onChange={onMineChange}
          counts={{ mine: own.length, all: everyone.length }}
        />
      </div>
      {groups.length === 0 ? (
        <p className={`${styles.tabCard} ${styles.tabEmpty}`}>할 일이 없습니다.</p>
      ) : (
        <div className={styles.tabCard}>
          <table className={styles.peopleTable} aria-labelledby="today-heading">
            <colgroup>
              <col />
              <col className={styles.wideOnly} />
              <col />
              <col className={styles.wideOnly} />
              <col />
            </colgroup>
            {/* The columns are named for screen readers only: each group has its own heading row. A name leaves with its column below 760px, or the cells that stay would be read under the wrong one. */}
            <thead className="sr-only">
              <tr>
                <th scope="col">지원자</th>
                <th scope="col" className={styles.wideOnly}>
                  포지션
                </th>
                <th scope="col">할 일</th>
                <th scope="col" className={styles.wideOnly}>
                  담당자
                </th>
                <th scope="col">기한</th>
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.label}>
                <tr className={styles.groupRow} data-late={group.label === '지연' || undefined}>
                  <th colSpan={5} scope="rowgroup">
                    {group.label}
                    <small>{group.rows.length}</small>
                  </th>
                </tr>
                {group.rows.map(({ applicant, work, date, interview }) => {
                  const position = positions.find(({ id }) => id === applicant.positionId)
                  const title = position?.title ?? applicant.role
                  const label = accessibleApplicantName(applicant)
                  return (
                    <PressRow key={applicant.id}>
                      <td>
                        <button
                          type="button"
                          className={styles.nameButton}
                          aria-label={`지원자 상세 보기: ${label}`}
                          aria-haspopup="dialog"
                          data-applicant-trigger={applicant.id}
                          onClick={(event) => onSelect(applicant.id, event.currentTarget)}
                        >
                          {applicant.name}
                        </button>
                        <small className={styles.narrowOnly}>{title}</small>
                      </td>
                      <td className={styles.wideOnly}>
                        {title}
                        {position && <small>{position.department}</small>}
                      </td>
                      <td>
                        {work && (
                          <button
                            type="button"
                            className={styles.workButton}
                            aria-label={`${work.label}: ${label}`}
                            aria-haspopup="dialog"
                            onClick={(event) =>
                              onSelect(applicant.id, event.currentTarget, work.target)
                            }
                          >
                            {work.label}
                          </button>
                        )}
                        {interview && <small>{interview}</small>}
                      </td>
                      <td className={styles.wideOnly}>{applicant.owner ?? '미지정'}</td>
                      <td>
                        {date ? (
                          <DueTag date={date} today={today} />
                        ) : (
                          <span className={styles.faint}>–</span>
                        )}
                      </td>
                    </PressRow>
                  )
                })}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </section>
  )
}
