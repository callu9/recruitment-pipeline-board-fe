import { useRef, useState } from 'react'
import { SearchIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import styles from '../../../App.module.css'
import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  type Applicant,
  type Position,
} from '../model/applicant.types'
import { filterArchiveRows, getArchiveRows, type ArchiveFilters } from '../model/applicantSelectors'
import { getApplicantWork, type ApplicantWorkTarget } from '../model/applicantWork'
import { accessibleApplicantName } from '../model/viewLabels'
import { paginateApplicants } from '../model/workspaceSelectors'
import { FilterBox, FilterReset } from './FilterBox'
import { Pager } from './Pager'
import { PressRow } from './PressRow'
import { Segments } from './Segments'
import { DueTag } from './StatusPill'

const EVERYONE: ArchiveFilters = { kind: 'all', name: '', role: 'ALL', owner: 'ALL' }

/** The 보관·인재풀 tab: who is archived or in the talent pool, where and why each application ended, and when to contact them again. Its search, filters and page are its own: none of them is the applicants tab's or in the address. */
export function ArchiveView({
  applicants,
  positions,
  positionsError,
  refetchPositions,
  onSelect,
  today,
}: {
  applicants: Applicant[]
  positions: Position[]
  positionsError: boolean
  refetchPositions: () => Promise<unknown>
  onSelect: (id: string, trigger?: HTMLButtonElement, target?: ApplicantWorkTarget) => void
  today: string
}) {
  const [filters, setFilters] = useState(EVERYONE)
  const [page, setPage] = useState(1)
  const heading = useRef<HTMLHeadingElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const rows = getArchiveRows(applicants)
  const pool = rows.filter((row) => row.pool).length
  const pagination = paginateApplicants(filterArchiveRows(rows, filters), page, 20)
  const changed = Boolean(filters.name) || filters.role !== 'ALL' || filters.owner !== 'ALL'
  const change = (next: Partial<ArchiveFilters>) => {
    setFilters({ ...filters, ...next })
    setPage(1)
  }
  return (
    <section className={`${styles.pipeline} ${styles.tabView}`} aria-labelledby="archive-heading">
      <h2 id="archive-heading" ref={heading} tabIndex={-1} className="sr-only text-sm">
        보관·인재풀
      </h2>
      {/* Without the list a row falls back to the role and has no team. */}
      {positionsError && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive bg-background p-3 text-sm text-destructive"
          role="alert"
        >
          <span>포지션 정보를 불러오지 못했습니다.</span>
          <Button type="button" variant="outline" onClick={() => void refetchPositions()}>
            포지션 정보 다시 시도
          </Button>
        </div>
      )}
      {rows.length === 0 ? (
        <p className={`${styles.tabCard} ${styles.tabEmpty}`}>보관한 지원자가 없습니다.</p>
      ) : (
        <>
          <div className={styles.toolbar}>
            <Segments
              label="보관·인재풀"
              value={filters.kind}
              onChange={(kind) => change({ kind })}
              options={[
                { value: 'all', label: '전체', count: rows.length },
                { value: 'pool', label: '인재풀', count: pool },
                { value: 'archived', label: '보관', count: rows.length - pool },
              ]}
            />
            <label className={styles.search}>
              <span className="sr-only">이름 검색</span>
              <SearchIcon aria-hidden="true" />
              <Input
                ref={search}
                value={filters.name}
                placeholder="지원자 이름 검색"
                onChange={(event) => change({ name: event.target.value })}
              />
            </label>
            <FilterBox>
              <label className={styles.filterField}>
                직무
                <NativeSelect
                  value={filters.role}
                  onChange={(event) => change({ role: event.target.value as typeof filters.role })}
                >
                  <NativeSelectOption value="ALL">모든 직무</NativeSelectOption>
                  {APPLICANT_ROLES.map((value) => (
                    <NativeSelectOption key={value}>{value}</NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <label className={styles.filterField}>
                담당자
                <NativeSelect
                  value={filters.owner}
                  onChange={(event) => change({ owner: event.target.value })}
                >
                  <NativeSelectOption value="ALL">모든 담당자</NativeSelectOption>
                  {APPLICANT_OWNERS.map((value) => (
                    <NativeSelectOption key={value}>{value}</NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
            </FilterBox>
            {changed && (
              <FilterReset
                onClick={() => {
                  change({ name: '', role: 'ALL', owner: 'ALL' })
                  // The button leaves with the last changed filter.
                  search.current?.focus()
                }}
              />
            )}
          </div>
          <p className="sr-only" role="status" aria-label="지원자 페이지 상태">
            총 {pagination.total}명
            {pagination.totalPages > 1 &&
              ` · ${pagination.from}–${pagination.to}명 · ${pagination.page} / ${pagination.totalPages} 페이지`}
          </p>
          {pagination.total === 0 ? (
            <p className={`${styles.tabCard} ${styles.tabEmpty}`}>조건에 맞는 지원자가 없습니다.</p>
          ) : (
            <div className={styles.tabCard}>
              <table className={styles.peopleTable} aria-labelledby="archive-heading">
                <colgroup>
                  <col />
                  <col className={styles.wideOnly} />
                  <col />
                  <col className={styles.wideOnly} />
                  <col />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col">지원자</th>
                    <th scope="col" className={styles.wideOnly}>
                      포지션
                    </th>
                    <th scope="col">종료 단계</th>
                    <th scope="col" className={styles.wideOnly}>
                      담당자
                    </th>
                    <th scope="col">재연락</th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.items.map(({ applicant, stage, reason, reconnectDate }) => {
                    const position = positions.find(({ id }) => id === applicant.positionId)
                    const title = position?.title ?? applicant.role
                    return (
                      <PressRow key={applicant.id}>
                        <td>
                          <button
                            type="button"
                            className={styles.nameButton}
                            aria-label={`지원자 상세 보기: ${accessibleApplicantName(applicant)}`}
                            aria-haspopup="dialog"
                            data-applicant-trigger={applicant.id}
                            onClick={(event) =>
                              onSelect(
                                applicant.id,
                                event.currentTarget,
                                // Once the day has come, the detail opens where the today tab opens it: 연락 기록, or the follow-up the last contact left.
                                reconnectDate && reconnectDate <= today
                                  ? getApplicantWork(applicant, today)?.target
                                  : undefined,
                              )
                            }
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
                          {stage || <span className={styles.faint}>–</span>}
                          {reason && <small>{reason}</small>}
                        </td>
                        <td className={styles.wideOnly}>{applicant.owner ?? '미지정'}</td>
                        <td>
                          {reconnectDate ? (
                            <DueTag date={reconnectDate} today={today} />
                          ) : (
                            <span className={styles.faint}>–</span>
                          )}
                        </td>
                      </PressRow>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {pagination.totalPages > 1 && (
            <footer className={styles.pager}>
              <Pager
                page={pagination.page}
                totalPages={pagination.totalPages}
                onChange={(next) => {
                  setPage(next)
                  // As in the applicants list: the next page is read from its top.
                  heading.current?.focus({ preventScroll: true })
                  heading.current?.scrollIntoView?.({ block: 'start' })
                }}
              />
            </footer>
          )}
        </>
      )}
    </section>
  )
}
