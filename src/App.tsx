import { type ApplicantWorkTarget } from './features/recruitment-board/model/applicantWork'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Button } from '@/components/ui/button'
import { useWorkspaceNavigation } from './features/recruitment-board/model/useWorkspaceNavigation'
import { RecruitmentInsights } from './features/recruitment-board/components/RecruitmentInsights'
import { RecruitmentManagement } from './features/recruitment-board/components/RecruitmentManagement'
import { useApplicantOperation } from './features/recruitment-board/api/useApplicantOperation'
import {
  feedbackDraftKey,
  getTransitionIssues,
  withCurrentAssignmentChecks,
  type ApplicantOperation,
} from './features/recruitment-board/model/operations'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import styles from './App.module.css'
import { toast } from 'sonner'
import { ApplicantsView } from './features/recruitment-board/components/ApplicantsView'
import { ArchiveView } from './features/recruitment-board/components/ArchiveView'
import {
  filterPipelineApplicants,
  getListApplicants,
  getPositionStrip,
  getSelectedPositionId,
} from './features/recruitment-board/model/applicantSelectors'
import { useApplicantsQuery } from './features/recruitment-board/api/useApplicantsQuery'
import { useMoveApplicantStage } from './features/recruitment-board/api/useMoveApplicantStage'
import { usePositionsQuery } from './features/recruitment-board/api/usePositionsQuery'
import { useSubmitApplicantFeedback } from './features/recruitment-board/api/useSubmitApplicantFeedback'
import {
  APPLICANT_OWNERS,
  type Applicant,
  type ApplicantOwner,
  type ApplicantStage,
} from './features/recruitment-board/model/applicant.types'
import { getLocalDateString, STAGES } from './features/recruitment-board/model/stages'
import {
  EMPTY_FILTERS,
  isArchiveOrTalentPool,
  filterWorkspaceApplicants,
  sortWorkspaceApplicants,
  type ApplicantSort,
  paginateApplicants,
  type ApplicantPageSize,
  getCalendarEvents,
  getMissingEvaluations,
  getTodayActionableApplicants,
  getTodayInterviews,
  isRecruiting,
  type WorkspaceFilters,
} from './features/recruitment-board/model/workspaceSelectors'
import type { View } from './features/recruitment-board/model/useWorkspaceNavigation'
import { StageConfirmationDialog } from './features/recruitment-board/components/StageConfirmationDialog'
import { ApplicantDetail } from './features/recruitment-board/components/ApplicantDetail'
import { TodayView } from './features/recruitment-board/components/TodayView'
import { CalendarView } from './features/recruitment-board/components/CalendarView'
import { PositionsView } from './features/recruitment-board/components/PositionsView'
import { IntakeDialog } from './features/recruitment-board/components/IntakeDialog'
import { MutationToaster } from './features/recruitment-board/components/MutationToaster'
import { Metric } from './features/recruitment-board/components/Metric'
import {
  fullDateLabel,
  stageWithDirection,
  type MoveDetails,
  type PendingConfirmation,
} from './features/recruitment-board/model/viewLabels'

function canLeaveWorkspaceDraft() {
  return (
    !document.querySelector('[data-draft-error="true"]') ||
    window.confirm('작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?')
  )
}

function App() {
  const {
    data: storedApplicants = [],
    isPending: applicantsPending,
    isError: applicantsError,
    refetch: refetchApplicants,
  } = useApplicantsQuery()
  const {
    data: positions = [],
    isPending: positionsPending,
    isError: positionsError,
    refetch: refetchPositions,
  } = usePositionsQuery()
  const [intakeOpen, setIntakeOpen] = useState(false)
  const intakeTrigger = useRef<HTMLButtonElement | null>(null)
  const [detailRequest, setDetailRequest] = useState<{
    target?: ApplicantWorkTarget
    sequence: number
  }>({ sequence: 0 })
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(null)
  const cancelHistoryConfirmation = useCallback(() => {
    setConfirmation(null)
    setIntakeOpen(false)
  }, [])
  const {
    view,
    layout,
    filters,
    sort,
    page,
    pageSize,
    selectedId,
    setView,
    setLayout,
    setFilters,
    setSort,
    setPage,
    setPageSize,
    setSelectedId,
    navigate,
  } = useWorkspaceNavigation(cancelHistoryConfirmation)
  const [feedbackSaveError, setFeedbackSaveError] = useState<{
    applicantId: string
    evaluationId: string
    message: string
  } | null>(null)
  const [retryingApplicants, setRetryingApplicants] = useState(false)
  const today = getLocalDateString()
  const tabsRef = useRef<HTMLElement | null>(null)
  const detailTrigger = useRef<HTMLElement | null>(null)
  const applicantsHeading = useRef<HTMLHeadingElement | null>(null)
  const restoreTrigger = useRef<{
    trigger: HTMLElement | null
    applicantId?: string | null
  } | null>(null)
  const applicants = useMemo(
    () => storedApplicants.map((applicant) => withCurrentAssignmentChecks(applicant, positions)),
    [storedApplicants, positions],
  )
  const [actor, setActor] = useState<ApplicantOwner>('김하나')
  const { save: saveOperation, pendingIds: operationPendingIds } = useApplicantOperation()
  useEffect(() => {
    const protectDraft = (event: BeforeUnloadEvent) => {
      if (document.querySelector('[data-draft-error="true"]')) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', protectDraft)
    return () => window.removeEventListener('beforeunload', protectDraft)
  }, [])
  const toasterId = useId()
  const { move, pendingIds } = useMoveApplicantStage({
    onError: (applicant) =>
      toast.error(
        `${applicant?.name ?? '지원자'}님의 단계 저장에 실패해 이전 상태로 복원했습니다.`,
        { id: `${toasterId}-stage-${applicant?.id}`, toasterId, duration: Infinity },
      ),
    onSuccess: (applicant) =>
      toast.success(`${applicant.name}님을 ${stageWithDirection(applicant.stage)} 이동했습니다.`, {
        id: `${toasterId}-stage-${applicant.id}`,
        toasterId,
        duration: 4000,
      }),
  })
  const { submitFeedback, pendingIds: feedbackPendingIds } = useSubmitApplicantFeedback({
    onError: ({ applicantId, evaluationId }) =>
      setFeedbackSaveError({
        applicantId,
        evaluationId,
        message: '피드백을 저장하지 못했습니다. 다시 시도해 주세요.',
      }),
    onSuccess: (applicant, { evaluationId }) => {
      try {
        sessionStorage.removeItem(feedbackDraftKey(evaluationId))
      } catch {
        /* The confirmed save remains successful if draft cleanup is unavailable. */
      }
      setFeedbackSaveError((current) =>
        current?.applicantId === applicant.id && current.evaluationId === evaluationId
          ? null
          : current,
      )
      toast.success(`${applicant.name}님의 피드백을 저장했습니다.`, {
        id: `${toasterId}-feedback-${applicant.id}`,
        toasterId,
        duration: 4000,
      })
    },
  })
  const selectedApplicant = applicants.find((applicant) => applicant.id === selectedId)
  const activeApplicants = applicants.filter(isRecruiting)
  const todayInterviews = getTodayInterviews(applicants, today)
  const missingEvaluations = getMissingEvaluations(applicants)
  const todayActionable = getTodayActionableApplicants(applicants, today)
  const visibleApplicants = applicants.filter((applicant) =>
    view === 'archive' ? isArchiveOrTalentPool(applicant) : !applicant.archivedAt,
  )
  // The applicants tab: one position, the acting user's applicants by default, most urgent first.
  const positionId = getSelectedPositionId(filters, positions)
  const pipelineApplicants =
    view === 'archive'
      ? []
      : filterPipelineApplicants(visibleApplicants, filters, positionId, actor, today)
  const pagination = paginateApplicants(
    view === 'archive'
      ? sortWorkspaceApplicants(
          filterWorkspaceApplicants(
            visibleApplicants,
            // The archive holds ended records, so the "in recruiting" default reads as every stage there.
            filters.stage === 'ACTIVE' ? { ...filters, stage: 'ALL' } : filters,
            today,
          ),
          sort,
          today,
        )
      : getListApplicants(pipelineApplicants, filters),
    page,
    pageSize,
  )
  // The archive shares the page state with applicants, so only the applicants list may clamp it.
  useLayoutEffect(() => {
    if (view !== 'archive' && !applicantsPending && !applicantsError && page !== pagination.page)
      setPage(pagination.page)
  }, [view, applicantsPending, applicantsError, page, pagination.page, setPage])
  const previousSelection = useRef(selectedId)
  const latestSelectedId = useRef(selectedId)
  latestSelectedId.current = selectedId
  useLayoutEffect(() => {
    if (previousSelection.current && !selectedId && !restoreTrigger.current) {
      restoreTrigger.current = {
        trigger: detailTrigger.current,
        applicantId: previousSelection.current,
      }
      detailTrigger.current = null
    }
    previousSelection.current = selectedId
    if (!restoreTrigger.current || confirmation) return
    const { trigger, applicantId } = restoreTrigger.current
    restoreTrigger.current = null
    if (trigger?.isConnected) trigger.focus()
    else if (selectedApplicant)
      document.querySelector<HTMLButtonElement>('[aria-label="상세 패널 닫기"]')?.focus()
    else {
      // A card moved to another column while its detail was open is a new element; find it by applicant.
      const moved = applicantId
        ? [...document.querySelectorAll<HTMLElement>('[data-applicant-trigger]')].find(
            (item) => item.dataset.applicantTrigger === applicantId,
          )
        : undefined
      if (moved) moved.focus()
      else if (view === 'applicants') applicantsHeading.current?.focus({ preventScroll: true })
    }
  })
  function updateFilters(next: WorkspaceFilters) {
    setFilters(next)
    setPage(1)
  }
  function updateSort(next: ApplicantSort) {
    setSort(next)
    setPage(1)
  }
  function updatePageSize(size: ApplicantPageSize) {
    setPageSize(size)
    setPage(1)
  }
  const busyApplicantIds = new Set([...pendingIds, ...feedbackPendingIds, ...operationPendingIds])
  function selectApplicant(id: string, trigger?: HTMLElement, target?: ApplicantWorkTarget) {
    if (!canLeaveWorkspaceDraft()) return
    detailTrigger.current = trigger ?? null
    setDetailRequest((current) => ({ target, sequence: current.sequence + 1 }))
    setSelectedId(id)
  }
  function requestMove(
    applicant: Applicant,
    targetStage: ApplicantStage,
    trigger?: HTMLButtonElement,
    correction = false,
  ) {
    const issues = getTransitionIssues(applicant, targetStage, positions)
    if (issues.blockers.length) {
      toast.error(issues.blockers.join(' '), { toasterId })
      return
    }
    if (
      targetStage === 'HIRED' ||
      targetStage === 'REJECTED' ||
      correction ||
      issues.warnings.length
    )
      setConfirmation({
        applicant,
        targetStage,
        trigger: trigger ?? null,
        correction,
        warnings: correction ? [] : issues.warnings,
      })
    else move(applicant.id, targetStage, { actor })
  }
  function requestCorrection(applicant: Applicant, trigger?: HTMLButtonElement) {
    const target = STAGES.find(({ code }) => code !== applicant.stage)?.code
    if (target) requestMove(applicant, target, trigger, true)
  }
  function confirmMove(targetStage: ApplicantStage, details: MoveDetails) {
    if (!confirmation) return
    const { applicant, trigger } = confirmation
    // A card moved from the board is a new element in its new column; find it by applicant.
    restoreTrigger.current = { trigger, applicantId: applicant.id }
    setConfirmation(null)
    move(applicant.id, targetStage, { ...details, actor })
  }
  function cancelMove() {
    restoreTrigger.current = { trigger: confirmation?.trigger ?? null }
    setConfirmation(null)
  }
  function closeDetail() {
    const trigger = detailTrigger.current
    detailTrigger.current = null
    restoreTrigger.current = { trigger, applicantId: selectedId }
    setSelectedId(null)
  }
  async function operateSelected(operation: ApplicantOperation, selectedActor: ApplicantOwner) {
    if (!selectedApplicant) return '지원자를 찾을 수 없습니다.'
    const problem = await saveOperation(selectedApplicant.id, operation, selectedActor)
    // The response can arrive after another applicant was opened; only close the deleted one.
    if (
      !problem &&
      operation.kind === 'delete' &&
      latestSelectedId.current === selectedApplicant.id
    )
      closeDetail()
    return problem
  }
  function navigateToPosition(positionId: string) {
    if (!canLeaveWorkspaceDraft()) return
    navigate({
      view: 'applicants',
      // The positions tab counts every owner's applicants, so the board it opens shows them all.
      filters: { ...EMPTY_FILTERS, positionId, mine: false },
      page: 1,
      selectedId: null,
    })
  }
  async function retryApplicants() {
    await refetchApplicants({ cancelRefetch: false })
    setRetryingApplicants(false)
  }
  const tabs: Array<{ id: View; label: string; count?: number; unit?: string }> = [
    { id: 'applicants', label: '지원자', count: applicants.length, unit: '명' },
    { id: 'today', label: '오늘 할 일', count: todayActionable.length, unit: '명' },
    { id: 'calendar', label: '캘린더', count: getCalendarEvents(applicants).length, unit: '건' },
    {
      id: 'positions',
      label: '포지션',
      count: positionsPending || positionsError ? undefined : positions.length,
      unit: '개',
    },
    {
      id: 'insights',
      label: '리포트',
    },
    {
      id: 'archive',
      label: '보관·인재풀',
      count: applicants.filter(isArchiveOrTalentPool).length,
      unit: '명',
    },
  ]
  const applicantsLoading = applicantsPending && !retryingApplicants
  const applicantsFailed = !applicantsLoading && (applicantsError || retryingApplicants)
  const applicantsReady = !applicantsLoading && !applicantsFailed
  const readyView = applicantsReady ? view : null
  // On a narrow screen the tab row scrolls sideways; keep the current tab in sight, also after the badges widen it.
  useEffect(() => {
    tabsRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [view, applicantsReady])
  return (
    <main className={styles.shell}>
      <header className={styles.appHeader}>
        <h1 className="sr-only text-sm">채용 관리</h1>
        <nav className={styles.mainTabs} aria-label="주 메뉴" ref={tabsRef}>
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.id}
              className={view === tab.id ? styles.activeMainTab : ''}
              aria-current={view === tab.id ? 'page' : undefined}
              onClick={() => {
                if (canLeaveWorkspaceDraft()) setView(tab.id)
              }}
            >
              {tab.label}
              {applicantsReady && tab.count !== undefined && (
                <span>
                  {tab.count}
                  {tab.unit}
                </span>
              )}
            </button>
          ))}
        </nav>
        <label className={styles.actor}>
          <span className="sr-only">사용자</span>
          <NativeSelect
            value={actor}
            onChange={(event) => setActor(event.target.value as ApplicantOwner)}
          >
            {APPLICANT_OWNERS.map((owner) => (
              <NativeSelectOption key={owner}>{owner}</NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
      </header>
      <div className={styles.workspaceBody}>
        {applicantsLoading &&
          (view === 'applicants' ? (
            // Gray blocks where the columns and cards will be.
            <div className={styles.skeleton} aria-busy="true" role="status">
              <h2 className="sr-only text-sm">지원자 정보를 불러오는 중입니다.</h2>
              {[3, 2, 2, 0, 0].map((cards, column) => (
                <div key={column}>
                  {Array.from({ length: cards }, (_, card) => (
                    <span key={card} />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.loadingState} aria-busy="true" role="status">
              <h2>지원자 정보를 불러오는 중입니다.</h2>
            </div>
          ))}
        {applicantsFailed && (
          <div className={styles.loadError} role="alert" aria-busy={retryingApplicants}>
            <h2>불러오기 실패</h2>
            <Button
              variant="outline"
              type="button"
              disabled={retryingApplicants}
              onClick={() => {
                setRetryingApplicants(true)
                void retryApplicants()
              }}
            >
              다시 시도
            </Button>
          </div>
        )}
        {readyView === 'today' && (
          <section className={styles.metrics} aria-label="요약 지표">
            <Metric label="전체 지원자" value={applicants.length} />
            <Metric label="진행 중" value={activeApplicants.length} />
            <Metric
              label="오늘 면접"
              value={todayInterviews.length}
              detail={fullDateLabel(today)}
            />
            <Metric label="평가 대기" value={missingEvaluations.length} />
            <Metric
              label="최종합격"
              value={applicants.filter(({ stage }) => stage === 'HIRED').length}
            />
          </section>
        )}
        {readyView === 'positions' && (
          <RecruitmentManagement
            actor={actor}
            positions={positions}
            applicants={applicants}
            mode="positions"
          />
        )}
        {readyView === 'applicants' && (
          <ApplicantsView
            onIntake={(trigger) => {
              intakeTrigger.current = trigger
              setIntakeOpen(true)
            }}
            applicants={visibleApplicants}
            boardApplicants={pipelineApplicants}
            pagination={pagination}
            layout={layout}
            onLayoutChange={setLayout}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={updatePageSize}
            headingRef={applicantsHeading}
            hasOpenDialog={Boolean(selectedApplicant || confirmation)}
            filters={filters}
            setFilters={updateFilters}
            positionId={positionId}
            // 합격 n/m counts every applicant of the position, as the positions tab does.
            strip={getPositionStrip(positions, applicants, positionId)}
            actor={actor}
            onSelect={selectApplicant}
            onMove={requestMove}
            selectedId={selectedId}
            pendingIds={busyApplicantIds}
            positions={positions}
            positionsError={positionsError}
            refetchPositions={refetchPositions}
            today={today}
          />
        )}
        {readyView === 'archive' && (
          <ArchiveView
            applicants={visibleApplicants}
            pagination={pagination}
            pageSize={pageSize}
            sort={sort}
            onSortChange={updateSort}
            onPageChange={setPage}
            onPageSizeChange={updatePageSize}
            headingRef={applicantsHeading}
            hasOpenDialog={Boolean(selectedApplicant || confirmation)}
            filters={filters}
            setFilters={updateFilters}
            onSelect={selectApplicant}
            selectedId={selectedId}
            pendingIds={busyApplicantIds}
            positions={positions}
            positionsError={positionsError}
            refetchPositions={refetchPositions}
            today={today}
          />
        )}
        {readyView === 'today' && (
          <TodayView applicants={applicants} onSelect={selectApplicant} today={today} />
        )}
        {readyView === 'calendar' && (
          <CalendarView applicants={applicants} onSelect={selectApplicant} today={today} />
        )}
        {(readyView === 'positions' || readyView === 'insights') &&
          (positionsError ? (
            <div className={styles.errorState} role="alert">
              <h2>포지션 정보를 불러오지 못했습니다.</h2>
              <Button variant="outline" type="button" onClick={() => void refetchPositions()}>
                다시 시도
              </Button>
            </div>
          ) : positionsPending ? (
            <div className={styles.loadingState} role="status" aria-busy="true">
              <h2>포지션 정보를 불러오는 중입니다.</h2>
            </div>
          ) : readyView === 'positions' ? (
            <PositionsView
              positions={positions}
              applicants={applicants}
              onNavigate={navigateToPosition}
              today={today}
            />
          ) : (
            <RecruitmentInsights
              positions={positions}
              applicants={applicants}
              onNavigate={navigateToPosition}
              today={today}
            />
          ))}
      </div>
      {selectedApplicant && (
        <ApplicantDetail
          onRetryPositions={() => void refetchPositions()}
          initialTarget={detailRequest.target}
          today={today}
          key={`${selectedApplicant.id}:${detailRequest.sequence}`}
          applications={applicants}
          onRelatedSelect={(id) => selectApplicant(id)}
          actor={actor}
          onOperation={operateSelected}
          applicant={selectedApplicant}
          positions={positions}
          onClose={closeDetail}
          onMove={(stage, trigger) => requestMove(selectedApplicant, stage, trigger)}
          onCorrection={(trigger) => requestCorrection(selectedApplicant, trigger)}
          onSubmitFeedback={(evaluationId, values) => {
            setFeedbackSaveError(null)
            submitFeedback(selectedApplicant.id, evaluationId, { ...values, actor })
          }}
          isPending={busyApplicantIds.has(selectedApplicant.id)}
          feedbackPending={busyApplicantIds.has(selectedApplicant.id)}
          feedbackError={
            feedbackSaveError?.applicantId === selectedApplicant.id
              ? feedbackSaveError
              : undefined
          }
        />
      )}
      <IntakeDialog
        open={intakeOpen}
        onClose={() => {
          setIntakeOpen(false)
          queueMicrotask(() => intakeTrigger.current?.isConnected && intakeTrigger.current.focus())
        }}
      >
        <RecruitmentManagement
          actor={actor}
          positions={positions}
          applicants={applicants}
          mode="intake"
        />
      </IntakeDialog>
      {confirmation && (
        <StageConfirmationDialog
          confirmation={confirmation}
          onCancel={cancelMove}
          onConfirm={confirmMove}
        />
      )}
      <MutationToaster
        id={toasterId}
        // The drawn panel, not the address: a panel opened by URL appears only once its applicant has loaded.
        modalKey={`${selectedApplicant?.id ?? ''}:${detailRequest.sequence}:${confirmation?.applicant.id ?? ''}:${intakeOpen}`}
      />
    </main>
  )
}

export default App
