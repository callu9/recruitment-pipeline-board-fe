import { useCallback, useEffect, useRef, useState } from 'react'
import { APPLICANT_ROLES } from './applicant.types'
import { EMPTY_FILTERS, type ApplicantPageSize, type WorkspaceFilters } from './workspaceSelectors'

export type ApplicantLayout = 'table' | 'board'
export type View = 'insights' | 'archive' | 'applicants' | 'today' | 'calendar' | 'positions'
interface NavigationState {
  view: View
  layout: ApplicantLayout
  filters: WorkspaceFilters
  page: number
  pageSize: ApplicantPageSize
  selectedId: string | null
}
const views: View[] = ['insights', 'archive', 'applicants', 'today', 'calendar', 'positions']
const ownedKeys = [
  'view',
  'layout',
  'name',
  'role',
  'position',
  'mine',
  'urgent',
  'closed',
  'page',
  'size',
  'applicant',
  // What the archive wrote before it kept its filters to itself. An old link still opens, and loses these on its first change.
  'owner',
  'stage',
  'noSchedule',
  'overdue',
  'sort',
]

// Role names of the seed before it was translated, in the order of APPLICANT_ROLES: an old ?role= link still means the same role.
const LEGACY_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Product Designer',
  'Product Manager',
  'Data Analyst',
  'QA Engineer',
]

export function readWorkspaceUrl(search: string): NavigationState {
  const p = new URLSearchParams(search)
  const role = APPLICANT_ROLES[LEGACY_ROLES.indexOf(p.get('role') ?? '')] ?? p.get('role')
  const page = Number(p.get('page'))
  const size = Number(p.get('size'))
  return {
    view: views.includes(p.get('view') as View) ? (p.get('view') as View) : 'applicants',
    // The board is the default; an old ?layout=board link still opens it.
    layout: p.get('layout') === 'table' ? 'table' : 'board',
    filters: {
      ...EMPTY_FILTERS,
      name: p.get('name') ?? '',
      role: APPLICANT_ROLES.includes(role as never) ? (role as WorkspaceFilters['role']) : 'ALL',
      positionId: p.get('position') ?? '',
      mine: p.get('mine') !== '0',
      urgent: p.get('urgent') === '1',
      closed: p.get('closed') === '1',
    },
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    pageSize: [20, 50, 100].includes(size) ? (size as ApplicantPageSize) : 20,
    selectedId: p.get('applicant') || null,
  }
}

function stateUrl(state: NavigationState) {
  const url = new URL(window.location.href)
  ownedKeys.forEach((key) => url.searchParams.delete(key))
  const put = (key: string, value: string, fallback = '') => {
    if (value !== fallback) url.searchParams.set(key, value)
  }
  put('view', state.view, 'applicants')
  put('layout', state.layout, 'board')
  put('name', state.filters.name)
  put('role', state.filters.role, 'ALL')
  put('position', state.filters.positionId)
  if (!state.filters.mine) put('mine', '0')
  if (state.filters.urgent) put('urgent', '1')
  if (state.filters.closed) put('closed', '1')
  put('page', String(state.page), '1')
  put('size', String(state.pageSize), '20')
  put('applicant', state.selectedId ?? '')
  return url
}

export function useWorkspaceNavigation(onRestore: () => void) {
  const [state, setState] = useState(() => readWorkspaceUrl(window.location.search))
  const current = useRef(state)
  const navigate = useCallback(
    (patch: Partial<NavigationState>, mode: 'push' | 'replace' = 'push') => {
      const next = { ...current.current, ...patch }
      current.current = next
      const url = stateUrl(next)
      if (url.href !== window.location.href)
        window.history[mode === 'push' ? 'pushState' : 'replaceState'](
          window.history.state,
          '',
          url,
        )
      setState(next)
    },
    [],
  )
  useEffect(() => {
    const restore = () => {
      const next = readWorkspaceUrl(window.location.search)
      if (
        document.querySelector('[data-draft-error="true"]') &&
        !window.confirm('작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?')
      ) {
        window.history.pushState(window.history.state, '', stateUrl(current.current))
        return
      }
      onRestore()
      current.current = next
      setState(next)
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [onRestore])
  const setView = useCallback((view: View) => navigate({ view, selectedId: null }), [navigate])
  const setLayout = useCallback(
    (layout: ApplicantLayout) => navigate({ layout, page: 1 }, 'replace'),
    [navigate],
  )
  const setFilters = useCallback(
    (filters: WorkspaceFilters) => navigate({ filters, page: 1 }, 'replace'),
    [navigate],
  )
  const setPage = useCallback((page: number) => navigate({ page }, 'replace'), [navigate])
  const setPageSize = useCallback(
    (pageSize: ApplicantPageSize) => navigate({ pageSize, page: 1 }, 'replace'),
    [navigate],
  )
  const setSelectedId = useCallback(
    (selectedId: string | null) => navigate({ selectedId }),
    [navigate],
  )
  return {
    ...state,
    navigate,
    setView,
    setLayout,
    setFilters,
    setPage,
    setPageSize,
    setSelectedId,
  }
}
