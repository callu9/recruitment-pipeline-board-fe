import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react'
import {
  Columns3Icon,
  ListFilterIcon,
  ListIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import styles from '../../../App.module.css'
import type { Applicant, ApplicantStage, Position } from '../model/applicant.types'
import { getApplicantStatus, shortDate, type getPositionStrip } from '../model/applicantSelectors'
import type { ApplicantLayout } from '../model/useWorkspaceNavigation'
import { stageLabel } from '../model/viewLabels'
import {
  EMPTY_FILTERS,
  isRecruiting,
  type ApplicantPageSize,
  type paginateApplicants,
  type WorkspaceFilters,
} from '../model/workspaceSelectors'
import { ApplicantBoard } from './ApplicantBoard'
import { StatusPill } from './StatusPill'

// Below this width the position strip is a select and the board is one stage at a time.
const NARROW = '(max-width: 759.98px)'
function useNarrow() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia?.(NARROW)
      query?.addEventListener('change', notify)
      return () => query?.removeEventListener('change', notify)
    },
    () => window.matchMedia?.(NARROW).matches ?? false,
  )
}

const FILTER_BOX = [
  ['mine', '내 담당만'],
  ['urgent', '급한 것만'],
  ['closed', '종료 포함'],
] as const

export function ApplicantsView({
  onIntake,
  applicants,
  boardApplicants,
  pagination,
  layout,
  onLayoutChange,
  pageSize,
  onPageChange,
  onPageSizeChange,
  headingRef,
  hasOpenDialog,
  filters,
  setFilters,
  positionId,
  strip,
  actor,
  onSelect,
  onMove,
  selectedId,
  pendingIds,
  positions,
  positionsError,
  refetchPositions,
  today,
}: {
  onIntake: (trigger: HTMLButtonElement) => void
  /** Every applicant of the tab, before any filter. */
  applicants: Applicant[]
  /** After the filters, most urgent first: the cards of the board. */
  boardApplicants: Applicant[]
  /** The rows of the list. */
  pagination: ReturnType<typeof paginateApplicants>
  layout: ApplicantLayout
  onLayoutChange: (layout: ApplicantLayout) => void
  pageSize: ApplicantPageSize
  onPageChange: (page: number) => void
  onPageSizeChange: (size: ApplicantPageSize) => void
  headingRef: RefObject<HTMLHeadingElement | null>
  hasOpenDialog: boolean
  filters: WorkspaceFilters
  setFilters: (next: WorkspaceFilters) => void
  /** The selected position; an old ?role= link is already resolved to it. */
  positionId: string
  strip: ReturnType<typeof getPositionStrip>
  /** The acting user: 내 담당만 keeps this owner's applicants. */
  actor: string
  onSelect: (id: string, trigger?: HTMLElement) => void
  onMove: (applicant: Applicant, stage: ApplicantStage, trigger?: HTMLButtonElement) => void
  selectedId: string | null
  pendingIds: ReadonlySet<string>
  positions: Position[]
  positionsError: boolean
  refetchPositions: () => Promise<unknown>
  today: string
}) {
  const narrow = useNarrow()
  const listId = useId()
  const isBoard = layout === 'board' || narrow
  const total = isBoard ? boardApplicants.length : pagination.total
  const focusedRowControl = useRef<HTMLElement | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const filterBox = useRef<HTMLDivElement>(null)
  const filterToggle = useRef<HTMLButtonElement>(null)
  const [filterOpen, setFilterOpen] = useState(false)
  const changed =
    Boolean(filters.name) ||
    FILTER_BOX.some(([key]) => filters[key] !== EMPTY_FILTERS[key])
  const selectPosition = (id: string) => setFilters({ ...filters, positionId: id, role: 'ALL' })

  useEffect(() => {
    if (!filterOpen) return
    const close = (event: PointerEvent) => {
      if (!filterBox.current?.contains(event.target as Node)) setFilterOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [filterOpen])

  useLayoutEffect(() => {
    if (
      focusedRowControl.current &&
      !focusedRowControl.current.isConnected &&
      document.activeElement === document.body &&
      !hasOpenDialog
    ) {
      // A moved board card remounts in its new column, so follow it by applicant id.
      const id =
        focusedRowControl.current.closest<HTMLElement>('[data-applicant-id]')?.dataset.applicantId
      const trigger = id
        ? [...document.querySelectorAll<HTMLElement>('[data-applicant-trigger]')].find(
            (item) => item.dataset.applicantTrigger === id,
          )
        : undefined
      ;(trigger ?? headingRef.current)?.focus({ preventScroll: true })
      trigger?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    }
  })

  function navigate(page: number) {
    onPageChange(page)
    if (!hasOpenDialog) {
      headingRef.current?.focus({ preventScroll: true })
      headingRef.current?.scrollIntoView?.({ block: 'start' })
    }
  }

  return (
    <section className={styles.pipeline} aria-labelledby="applicants-heading">
      <h2
        id="applicants-heading"
        ref={headingRef}
        tabIndex={-1}
        // Not drawn, but kept on the type scale like every other text of the tab.
        className="sr-only text-sm"
      >
        지원자 <span>{applicants.length}</span>
      </h2>
      <p className="sr-only" role="status" aria-label="지원자 페이지 상태">
        총 {total}명
        {!isBoard &&
          pagination.total > 0 &&
          ` · ${pagination.from}–${pagination.to}명 · ${pagination.page} / ${pagination.totalPages} 페이지`}
      </p>
      {positionsError && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive bg-background p-3 text-sm text-destructive"
          role="alert"
        >
          <span>포지션 정보를 불러오지 못했습니다. 포지션 필터를 사용할 수 없습니다.</span>
          <Button type="button" variant="outline" onClick={() => void refetchPositions()}>
            포지션 정보 다시 시도
          </Button>
        </div>
      )}
      {narrow ? (
        <div className={styles.positionSelect}>
          <NativeSelect
            aria-label="포지션"
            value={positionId}
            onChange={(event) => selectPosition(event.target.value)}
          >
            <NativeSelectOption value="">전체 포지션</NativeSelectOption>
            {strip.map((position) => (
              <NativeSelectOption key={position.id} value={position.id}>
                {position.title} · {position.department} · 합격 {position.hiredCount}/
                {position.requiredCount}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      ) : (
        <div className={styles.positions} role="group" aria-label="포지션">
          <button type="button" aria-pressed={!positionId} onClick={() => selectPosition('')}>
            <b>전체 포지션</b>{' '}
            <small>
              <span>
                진행{' '}
                {
                  applicants.filter(
                    (applicant) =>
                      isRecruiting(applicant) && (!filters.mine || applicant.owner === actor),
                  ).length
                }
              </span>
            </small>
          </button>
          {strip.map((position) => (
            <button
              key={position.id}
              type="button"
              aria-pressed={positionId === position.id}
              onClick={() => selectPosition(position.id)}
            >
              <b>{position.title}</b>{' '}
              <small>
                <span>{position.department}</span>{' '}
                <span>
                  합격 {position.hiredCount}/{position.requiredCount}
                </span>
              </small>
            </button>
          ))}
        </div>
      )}
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <span className="sr-only">이름 검색</span>
          <SearchIcon aria-hidden="true" />
          <Input
            ref={search}
            value={filters.name}
            placeholder="지원자 이름 검색"
            onChange={(event) => setFilters({ ...filters, name: event.target.value })}
          />
        </label>
        <div
          ref={filterBox}
          className={styles.filter}
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || !filterOpen) return
            setFilterOpen(false)
            filterToggle.current?.focus()
          }}
        >
          <Button
            ref={filterToggle}
            type="button"
            variant="outline"
            size="icon"
            aria-label="필터"
            title="필터"
            aria-expanded={filterOpen}
            onClick={() => setFilterOpen(!filterOpen)}
          >
            <ListFilterIcon aria-hidden="true" />
          </Button>
          {filterOpen && (
            <div className={styles.floating}>
              {FILTER_BOX.map(([key, label]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={filters[key]}
                    onChange={(event) => setFilters({ ...filters, [key]: event.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>
          )}
        </div>
        {changed && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="필터 초기화"
            title="필터 초기화"
            onClick={() => {
              setFilters({
                ...filters,
                name: '',
                mine: EMPTY_FILTERS.mine,
                urgent: EMPTY_FILTERS.urgent,
                closed: EMPTY_FILTERS.closed,
              })
              // The button leaves with the last changed filter.
              search.current?.focus()
            }}
          >
            <RotateCcwIcon aria-hidden="true" />
          </Button>
        )}
        <div className={styles.toolbarEnd}>
          {!narrow && (
            <div className={styles.viewSwitch} role="group" aria-label="보기 방식">
              {(
                [
                  ['board', '보드', Columns3Icon],
                  ['table', '목록', ListIcon],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-label={label}
                  title={label}
                  aria-pressed={layout === value}
                  onClick={() => onLayoutChange(value)}
                >
                  <Icon aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          <Button
            type="button"
            size="icon"
            aria-label="지원 접수"
            title="지원 접수"
            onClick={(event) => onIntake(event.currentTarget)}
          >
            <PlusIcon aria-hidden="true" />
          </Button>
        </div>
      </div>
      {isBoard ? (
        <div
          onFocusCapture={(event) => {
            focusedRowControl.current = event.target as HTMLElement
          }}
        >
          <ApplicantBoard
            applicants={boardApplicants}
            positions={positions}
            positionSelected={Boolean(positionId)}
            showOwner={!filters.mine}
            openEnded={filters.closed}
            searching={Boolean(filters.name.trim())}
            narrow={narrow}
            selectedId={selectedId}
            pendingIds={pendingIds}
            onSelect={onSelect}
            onMove={onMove}
            today={today}
          />
        </div>
      ) : pagination.total === 0 ? (
        <p className={styles.none}>없음</p>
      ) : (
        <>
          <div
            className={styles.applicantList}
            onFocusCapture={(event) => {
              focusedRowControl.current = event.target as HTMLElement
            }}
          >
            <Table>
              <caption className="sr-only">지원자 목록</caption>
              <TableHeader>
                <TableRow className="h-8">
                  <TableHead scope="col">지원자</TableHead>
                  <TableHead scope="col">할 일</TableHead>
                  <TableHead scope="col">포지션</TableHead>
                  <TableHead scope="col">단계</TableHead>
                  <TableHead scope="col">지원</TableHead>
                  {!filters.mine && <TableHead scope="col">담당</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.items.map((applicant) => {
                  const pending = pendingIds.has(applicant.id)
                  const status = getApplicantStatus(applicant, today)
                  const position = positions.find(({ id }) => id === applicant.positionId)
                  return (
                    <TableRow
                      key={applicant.id}
                      className="h-10"
                      tabIndex={0}
                      aria-haspopup="dialog"
                      aria-busy={pending}
                      // Two applicants can share a name; the ID tells their rows apart.
                      aria-describedby={`${listId}-${applicant.id}`}
                      data-applicant-id={applicant.id}
                      data-applicant-trigger={applicant.id}
                      data-state={selectedId === applicant.id ? 'selected' : undefined}
                      onClick={(event) => {
                        if (!window.getSelection()?.toString().trim())
                          onSelect(applicant.id, event.currentTarget)
                      }}
                      onKeyDown={(event) => {
                        if (
                          (event.key !== 'Enter' && event.key !== ' ') ||
                          event.target !== event.currentTarget
                        )
                          return
                        // Without this Enter also activates the close button that takes focus, and Space scrolls the page.
                        event.preventDefault()
                        onSelect(applicant.id, event.currentTarget)
                      }}
                    >
                      <TableCell>
                        <strong>{applicant.name}</strong>
                        <span id={`${listId}-${applicant.id}`} hidden>
                          {applicant.id}
                        </span>
                      </TableCell>
                      <TableCell>
                        {pending ? (
                          <StatusPill tone="plain">저장 중</StatusPill>
                        ) : (
                          status && (
                            <StatusPill tone={status.tone}>
                              <span>{status.label}</span>{' '}
                              {status.when && <span>{status.when}</span>}
                            </StatusPill>
                          )
                        )}
                      </TableCell>
                      <TableCell>
                        {[position?.department, position?.title ?? applicant.role]
                          .filter(Boolean)
                          .join(' · ')}
                      </TableCell>
                      <TableCell>{stageLabel(applicant.stage)}</TableCell>
                      <TableCell>{shortDate(applicant.appliedAt)}</TableCell>
                      {!filters.mine && <TableCell>{applicant.owner ?? '—'}</TableCell>}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          {pagination.total > 20 && (
            <footer className={styles.pager}>
              <label>
                <span className="sr-only">페이지당 표시</span>
                <NativeSelect
                  value={pageSize}
                  onChange={(event) => {
                    const size = Number(event.target.value)
                    if (size === 20 || size === 50 || size === 100) onPageSizeChange(size)
                  }}
                >
                  {([20, 50, 100] as const).map((size) => (
                    <NativeSelectOption key={size} value={size}>
                      {size}명씩 보기
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <Pagination aria-label="지원자 페이지 탐색">
                <PaginationContent>
                  <PaginationItem>
                    <Button
                      type="button"
                      variant="outline"
                      aria-label="이전 페이지"
                      disabled={pagination.page === 1}
                      onClick={() => navigate(pagination.page - 1)}
                    >
                      이전
                    </Button>
                  </PaginationItem>
                  <PaginationItem>
                    <span aria-hidden="true">
                      {pagination.page} / {pagination.totalPages} 페이지
                    </span>
                  </PaginationItem>
                  <PaginationItem>
                    <Button
                      type="button"
                      variant="outline"
                      aria-label="다음 페이지"
                      disabled={pagination.page === pagination.totalPages}
                      onClick={() => navigate(pagination.page + 1)}
                    >
                      다음
                    </Button>
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </footer>
          )}
        </>
      )}
    </section>
  )
}
