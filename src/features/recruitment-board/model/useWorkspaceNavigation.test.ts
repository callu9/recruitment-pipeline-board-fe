import { expect, test } from 'vitest'
import { EMPTY_FILTERS } from './workspaceSelectors'
import { readWorkspaceUrl } from './useWorkspaceNavigation'

test('the applicants tab opens on the board with only my own applicants', () => {
  expect(readWorkspaceUrl('')).toMatchObject({
    view: 'applicants',
    layout: 'board',
    filters: EMPTY_FILTERS,
  })
  expect(EMPTY_FILTERS).toMatchObject({ mine: true, urgent: false, closed: false })
})

test('the three filter values are read from the address', () => {
  expect(readWorkspaceUrl('?mine=0&urgent=1&closed=1&layout=table').filters).toMatchObject({
    mine: false,
    urgent: true,
    closed: true,
  })
  expect(readWorkspaceUrl('?mine=1&urgent=0&closed=yes').filters).toMatchObject({
    mine: true,
    urgent: false,
    closed: false,
  })
})

test('an old role link keeps its role, also under the English name it had before', () => {
  expect(readWorkspaceUrl('?role=Frontend%20Developer').filters.role).toBe('프론트엔드 개발자')
  expect(readWorkspaceUrl('?role=QA%20Engineer').filters.role).toBe('QA 엔지니어')
  expect(readWorkspaceUrl(`?role=${encodeURIComponent('백엔드 개발자')}`).filters.role).toBe(
    '백엔드 개발자',
  )
  expect(readWorkspaceUrl('?role=Astronaut').filters.role).toBe('ALL')
})
