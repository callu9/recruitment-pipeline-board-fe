import { getApplicantWorkLine } from '../model/applicantWork'
import { ApplicantBoard } from './ApplicantBoard'
import type { ApplicantLayout } from '../model/useWorkspaceNavigation'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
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
import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  type Applicant,
  type Position,
} from '../model/applicant.types'
import { isTerminalStage, STAGES } from '../model/stages'
import { stageLabel } from '../model/viewLabels'
import {
  EMPTY_FILTERS,
  filterWorkspaceApplicants,
  getStageCounts,
  isRecruiting,
  hasPendingEvaluation,
  type ApplicantPageSize,
  type ApplicantSort,
  type paginateApplicants,
  type WorkspaceFilters,
} from '../model/workspaceSelectors'

export function ApplicantsView({
  onIntake,
  emptyContext = 'applicants',
  applicants,
  pagination,
  layout,
  onLayoutChange,
  boardApplicants,
  pageSize,
  sort,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  headingRef,
  hasOpenDialog,
  filters,
  setFilters,
  onSelect,
  selectedId,
  pendingIds,
  positions,
  positionsError,
  refetchPositions,
  today,
}: {
  onIntake?: (trigger: HTMLButtonElement) => void
  emptyContext?: 'applicants' | 'archive'
  applicants: Applicant[]
  pagination: ReturnType<typeof paginateApplicants>
  layout: ApplicantLayout
  onLayoutChange: (layout: ApplicantLayout) => void
  boardApplicants: Applicant[]
  pageSize: ApplicantPageSize
  sort: ApplicantSort
  onSortChange: (sort: ApplicantSort) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: ApplicantPageSize) => void
  headingRef: RefObject<HTMLHeadingElement | null>
  hasOpenDialog: boolean
  filters: WorkspaceFilters
  setFilters: (next: WorkspaceFilters) => void
  onSelect: (id: string, trigger?: HTMLElement) => void
  selectedId: string | null
  pendingIds: ReadonlySet<string>
  positions: Position[]
  positionsError: boolean
  refetchPositions: () => Promise<unknown>
  today: string
}) {
  const isArchive = emptyContext === 'archive'
  const isBoard = layout === 'board' && !isArchive
  // The archive holds ended records, so the list's "in recruiting" default reads as every stage there.
  const stage = isArchive && filters.stage === 'ACTIVE' ? 'ALL' : filters.stage
  const total = isBoard ? boardApplicants.length : pagination.total
  const baseFiltered = filterWorkspaceApplicants(applicants, { ...filters, stage: 'ALL' }, today)
  const counts = getStageCounts(baseFiltered)
  const focusedRowControl = useRef<HTMLElement | null>(null)
  const search = useRef<HTMLInputElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  const filterToggle = useRef<HTMLButtonElement>(null)
  const [expanded, setExpanded] = useState(false)
  const extraCount =
    Number(filters.owner !== 'ALL') +
    Number(Boolean(filters.positionId)) +
    Number(filters.noSchedule) +
    Number(filters.overdue)
  const active = [
    { key: 'name', label: `이름 ${filters.name}`, value: filters.name, reset: '' },
    { key: 'role', label: `직무 ${filters.role}`, value: filters.role !== 'ALL', reset: 'ALL' },
    {
      key: 'owner',
      label: `담당자 ${filters.owner}`,
      value: filters.owner !== 'ALL',
      reset: 'ALL',
    },
    {
      key: 'positionId',
      label: `포지션 ${positions.find(({ id }) => id === filters.positionId)?.title ?? '선택됨'}`,
      value: filters.positionId,
      reset: '',
    },
    { key: 'noSchedule', label: '일정 없음', value: filters.noSchedule, reset: false },
    { key: 'overdue', label: '기한 초과', value: filters.overdue, reset: false },
    {
      key: 'stage',
      label: `단계 ${STAGES.find(({ code }) => code === stage)?.label}`,
      value: STAGES.some(({ code }) => code === stage),
      reset: EMPTY_FILTERS.stage,
    },
  ] as const
  const activeFilters = active.filter(({ key, value }) => value && !(isBoard && key === 'stage'))
  const update = (key: keyof WorkspaceFilters, value: string | boolean) =>
    setFilters({ ...filters, [key]: value })

  useLayoutEffect(() => {
    if (
      focusedRowControl.current &&
      !focusedRowControl.current.isConnected &&
      document.activeElement === document.body &&
      !hasOpenDialog
    ) {
      // A moved board card remounts in its new column, so follow it by applicant id.
      const id = focusedRowControl.current.closest<HTMLElement>('[data-applicant-trigger]')?.dataset
        .applicantTrigger
      const trigger = id
        ? [...document.querySelectorAll<HTMLElement>('[data-applicant-trigger]')].find(
            (item) => item.dataset.applicantTrigger === id,
          )
        : undefined
      ;(trigger ?? headingRef.current)?.focus({ preventScroll: true })
      // On a narrow screen the new column can be outside the board's visible part.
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
  function removeFilter(key: keyof WorkspaceFilters, reset: string | boolean) {
    update(key, reset)
    queueMicrotask(() =>
      (chips.current?.querySelector<HTMLButtonElement>('button') ?? search.current)?.focus(),
    )
  }

  return (
    <section className="min-w-0" aria-labelledby="applicants-heading">
      <div className={styles.summaryLine}>
        <h2 id="applicants-heading" ref={headingRef} tabIndex={-1}>
          지원자 <span>{applicants.length}</span>
        </h2>
        <p>
          진행 중 {applicants.filter(isRecruiting).length} · 평가 대기{' '}
          {
            applicants.filter((item) => !isTerminalStage(item.stage) && hasPendingEvaluation(item))
              .length
          }
        </p>
      </div>
      {positionsError && (
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive bg-background p-3 text-sm text-destructive"
          role="alert"
        >
          <span>포지션 정보를 불러오지 못했습니다. 포지션 필터를 사용할 수 없습니다.</span>
          <Button type="button" variant="outline" onClick={() => void refetchPositions()}>
            포지션 정보 다시 시도
          </Button>
        </div>
      )}
      <Collapsible
        open={expanded}
        onOpenChange={(open) => {
          if (!open && document.activeElement?.closest('[data-slot="collapsible-content"]'))
            filterToggle.current?.focus()
          setExpanded(open)
        }}
      >
        <div className="flex flex-wrap items-center gap-2" aria-label="지원자 필터">
          <label className="w-full sm:w-56">
            <span className="sr-only">이름 검색</span>
            <Input
              ref={search}
              className="h-9 max-sm:h-11"
              value={filters.name}
              placeholder="지원자 이름 검색"
              onChange={(event) => update('name', event.target.value)}
            />
          </label>
          <label className="flex-1 sm:flex-none">
            <span className="sr-only">직무</span>
            <NativeSelect
              className="w-full"
              value={filters.role}
              onChange={(event) => update('role', event.target.value)}
            >
              <NativeSelectOption value="ALL">전체 직무</NativeSelectOption>
              {APPLICANT_ROLES.map((role) => (
                <NativeSelectOption key={role}>{role}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="flex-1 sm:flex-none">
            <span className="sr-only">정렬</span>
            <NativeSelect
              className="w-full"
              value={sort}
              onChange={(event) => {
                const value = event.target.value
                if (value === 'APPLIED' || value === 'DUE' || value === 'OVERDUE')
                  onSortChange(value)
              }}
            >
              <NativeSelectOption value="APPLIED">지원일 최신순</NativeSelectOption>
              <NativeSelectOption value="DUE">마감 임박순</NativeSelectOption>
              <NativeSelectOption value="OVERDUE">지연 우선</NativeSelectOption>
            </NativeSelect>
          </label>
          <CollapsibleTrigger asChild>
            <Button ref={filterToggle} type="button" variant="outline">
              추가 필터{extraCount > 0 ? ` · ${extraCount}` : ''}
            </Button>
          </CollapsibleTrigger>
          <Button
            type="button"
            variant="ghost"
            disabled={!activeFilters.length}
            onClick={() => setFilters(EMPTY_FILTERS)}
          >
            초기화
          </Button>
          {!isArchive && (
            <div className={styles.viewSwitch} role="group" aria-label="보기 방식">
              {(
                [
                  ['board', '보드'],
                  ['table', '목록'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={layout === value}
                  onClick={() => onLayoutChange(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {onIntake && (
            <Button type="button" onClick={(event) => onIntake(event.currentTarget)}>
              지원 접수
            </Button>
          )}
        </div>
        <CollapsibleContent>
          <div className="mt-2 flex flex-wrap items-end gap-3">
            <label className="grid w-full gap-1 text-sm font-medium sm:w-auto">
              담당자
              <NativeSelect
                className="w-full"
                value={filters.owner}
                onChange={(event) => update('owner', event.target.value)}
              >
                <NativeSelectOption value="ALL">전체 담당자</NativeSelectOption>
                {APPLICANT_OWNERS.map((owner) => (
                  <NativeSelectOption key={owner}>{owner}</NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <label className="grid w-full gap-1 text-sm font-medium sm:w-auto">
              포지션
              <NativeSelect
                className="w-full"
                disabled={positionsError}
                value={filters.positionId}
                onChange={(event) => update('positionId', event.target.value)}
              >
                <NativeSelectOption value="">전체 포지션</NativeSelectOption>
                {positions.map((position) => (
                  <NativeSelectOption key={position.id} value={position.id}>
                    {position.title}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <label className="flex min-h-9 items-center gap-2 text-sm max-sm:min-h-11">
              <input
                type="checkbox"
                checked={filters.noSchedule}
                onChange={(event) => update('noSchedule', event.target.checked)}
              />
              일정 없음
            </label>
            <label className="flex min-h-9 items-center gap-2 text-sm max-sm:min-h-11">
              <input
                type="checkbox"
                checked={filters.overdue}
                onChange={(event) => update('overdue', event.target.checked)}
              />
              기한 초과
            </label>
          </div>
        </CollapsibleContent>
      </Collapsible>
      {activeFilters.length > 0 && (
        <div ref={chips} className="mt-2 flex flex-wrap gap-2" aria-label="적용된 필터">
          {activeFilters.map(({ key, label, reset }) => (
            <Button
              key={key}
              type="button"
              variant="secondary"
              aria-label={`${label} 필터 해제`}
              onClick={() => removeFilter(key, reset)}
            >
              {label}
              <XIcon />
            </Button>
          ))}
        </div>
      )}
      <div className="my-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        {!isBoard && (
          <nav
            className="flex w-full gap-1 overflow-x-auto lg:w-auto lg:flex-1"
            aria-label="단계별 지원자 필터"
          >
            {!isArchive && (
              <Button
                type="button"
                variant={stage === 'ACTIVE' ? 'secondary' : 'ghost'}
                aria-pressed={stage === 'ACTIVE'}
                onClick={() => update('stage', 'ACTIVE')}
              >
                진행 중 <span>{baseFiltered.filter(isRecruiting).length}</span>
              </Button>
            )}
            <Button
              type="button"
              variant={stage === 'ALL' ? 'secondary' : 'ghost'}
              aria-pressed={stage === 'ALL'}
              onClick={() => update('stage', 'ALL')}
            >
              전체 <span>{baseFiltered.length}</span>
            </Button>
            {STAGES.map(({ code, label }) => (
              <Button
                type="button"
                key={code}
                variant={stage === code ? 'secondary' : 'ghost'}
                aria-pressed={stage === code}
                onClick={() => update('stage', code)}
              >
                {label} <span>{counts[code]}</span>
              </Button>
            ))}
          </nav>
        )}
        <p className="text-sm text-muted-foreground" role="status" aria-label="지원자 페이지 상태">
          총 {total}명
          {!isBoard && pagination.total > 0 && (
            <>
              {' '}
              · {pagination.from}–{pagination.to}명
              <span className="sr-only">
                {' '}
                · {pagination.page} / {pagination.totalPages} 페이지
              </span>
            </>
          )}
        </p>
        {!isBoard && pagination.total > 0 && (
          <label className="ml-auto flex items-center gap-2 text-sm lg:ml-0">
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
        )}
      </div>
      {total === 0 ? (
        <div className="grid min-h-48 content-center justify-items-center gap-3 text-center">
          <h3>
            {applicants.length === 0
              ? isArchive
                ? '아직 보관된 지원자가 없습니다.'
                : '등록된 지원자가 없습니다.'
              : '조건에 맞는 지원자가 없습니다.'}
          </h3>
          <p className="text-sm text-muted-foreground">
            {applicants.length === 0
              ? isArchive
                ? '지원자 상세의 보관·복원에서 종료 기록을 보관하거나 인재풀에 등록하면 여기에 표시됩니다.'
                : '지원 접수 또는 가져오기로 채용 운영을 시작하세요.'
              : '검색어나 필터를 초기화해 다시 확인하세요.'}
          </p>
          {applicants.length > 0 && (
            <Button type="button" variant="outline" onClick={() => setFilters(EMPTY_FILTERS)}>
              필터 초기화
            </Button>
          )}
        </div>
      ) : isBoard ? (
        <div
          onFocusCapture={(event) => {
            focusedRowControl.current = event.target as HTMLElement
          }}
        >
          <ApplicantBoard
            applicants={boardApplicants}
            selectedId={selectedId}
            pendingIds={pendingIds}
            onSelect={onSelect}
            today={today}
          />
        </div>
      ) : (
        <>
          <div
            className={styles.list}
            onFocusCapture={(event) => {
              focusedRowControl.current = event.target as HTMLElement
            }}
          >
            <Table>
              <caption className="sr-only">지원자 목록</caption>
              <TableHeader>
                <TableRow className="h-9">
                  <TableHead scope="col" sticky className="max-sm:w-auto">
                    지원자
                  </TableHead>
                  <TableHead scope="col">단계</TableHead>
                  <TableHead scope="col">담당자</TableHead>
                  <TableHead scope="col">다음 할 일</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.items.map((applicant) => {
                  const next = getApplicantWorkLine(applicant, today)
                  return (
                    <TableRow
                      key={applicant.id}
                      className="h-11"
                      tabIndex={0}
                      aria-haspopup="dialog"
                      aria-busy={pendingIds.has(applicant.id)}
                      data-applicant-id={applicant.id}
                      data-applicant-trigger={applicant.id}
                      data-state={selectedId === applicant.id ? 'selected' : undefined}
                      onClick={(event) => {
                        if (!window.getSelection()?.toString().trim())
                          onSelect(applicant.id, event.currentTarget)
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== 'Enter' || event.target !== event.currentTarget) return
                        // Without this the same key press also activates the close button that takes focus.
                        event.preventDefault()
                        onSelect(applicant.id, event.currentTarget)
                      }}
                    >
                      <TableCell sticky className="max-sm:w-auto">
                        <strong>{applicant.name}</strong>
                        <small>{applicant.role}</small>
                      </TableCell>
                      <TableCell>{stageLabel(applicant.stage)}</TableCell>
                      <TableCell>{applicant.owner ?? '—'}</TableCell>
                      <TableCell>
                        {next ? (
                          <>
                            <span className={next.late ? styles.late : undefined}>
                              {next.work.label}
                              {next.due && ` · ${next.due}`}
                            </span>
                            {next.schedule && <small>{next.schedule}</small>}
                          </>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
          <footer className="w-full py-4">
            <Pagination aria-label="지원자 페이지 탐색">
              <PaginationContent>
                <PaginationItem>
                  <Button
                    type="button"
                    variant="outline"
                    size="pagination"
                    aria-label="이전 페이지"
                    disabled={pagination.page === 1}
                    onClick={() => navigate(pagination.page - 1)}
                  >
                    이전
                  </Button>
                </PaginationItem>
                <PaginationItem>
                  <span className="px-3 text-sm" aria-hidden="true">
                    {pagination.page} / {pagination.totalPages} 페이지
                  </span>
                </PaginationItem>
                <PaginationItem>
                  <Button
                    type="button"
                    variant="outline"
                    size="pagination"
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
        </>
      )}
    </section>
  )
}
