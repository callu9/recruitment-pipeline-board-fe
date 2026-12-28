import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { PositionsView } from './PositionsView'
import type { Applicant, Position } from '../model/applicant.types'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'

const TODAY = '2026-12-24'
const seed = SEED_POSITIONS[0]!
const person = createSeedApplicants(1, TODAY)[0]!
const positions: Position[] = [
  {
    ...seed,
    id: 'closed',
    title: '마감한 포지션',
    status: 'CLOSED',
    deadline: '2026-12-14',
    requirements: { must: [], nice: ['우대만 있음'] },
  },
  { ...seed, id: 'paused', title: '멈춘 포지션', status: 'PAUSED', deadline: '2026-12-01' },
  { ...seed, id: 'later', title: '나중 포지션', status: 'OPEN', deadline: '2027-01-03' },
  { ...seed, id: 'late', title: '지난 포지션', status: 'OPEN', deadline: '2026-12-23' },
  {
    ...seed,
    id: 'same-day',
    title: '가나다 포지션',
    status: 'OPEN',
    deadline: '2027-01-03',
    requiredCount: 2,
    requirements: { must: ['SQL', '실험 설계', '대시보드 구축'], nice: [] },
  },
]
const applicants: Applicant[] = [
  {
    ...person,
    id: 'started',
    positionId: 'same-day',
    stage: 'HIRED',
    employment: { plannedStartDate: '2026-12-20', actualStartDate: '2026-12-21' },
  },
  { ...person, id: 'waiting', positionId: 'same-day', stage: 'INTERVIEW' },
  { ...person, id: 'hired', positionId: 'later', stage: 'HIRED' },
]
const view = (onNavigate = vi.fn()) => {
  render(
    <PositionsView
      positions={positions}
      applicants={applicants}
      onNavigate={onNavigate}
      today={TODAY}
    />,
  )
  const rows = within(screen.getByRole('table', { name: '포지션 목록' }))
    .getAllByRole('row')
    .slice(1)
  return {
    onNavigate,
    rows,
    cells: (title: string) =>
      within(rows.find((row) => row.textContent!.startsWith(title))!).getAllByRole('cell'),
  }
}

test('positions table: hiring first, then paused, then closed, and in one status by deadline, then title', () => {
  const { rows } = view()
  expect(rows.map((row) => within(row).getAllByRole('button')[0]!.textContent)).toEqual([
    '지난 포지션',
    '가나다 포지션',
    '나중 포지션',
    '멈춘 포지션',
    '마감한 포지션',
  ])
  const headings = within(screen.getByRole('table', { name: '포지션 목록' })).getAllByRole(
    'columnheader',
  )
  expect(headings.map((heading) => heading.textContent)).toEqual([
    '포지션',
    '상태',
    '마감',
    '필수 요건',
    '진행 중',
    '합격 / 목표',
    '',
  ])
  // The last heading holds only the + button: the column is named for the pencils under it, the button for what it opens.
  const edit = within(screen.getByRole('table', { name: '포지션 목록' })).getByRole(
    'columnheader',
    { name: '수정' },
  )
  expect(edit).toBe(headings.at(-1))
  expect(within(edit).getByRole('button', { name: '새 포지션' })).toHaveAttribute(
    'title',
    '새 포지션',
  )
})
test('positions table: 채용 중 is plain text and the other statuses a gray badge; only a hiring position past its deadline is red, one not hiring is faint', () => {
  const { cells } = view()
  const [, lateStatus, lateDue] = cells('지난 포지션')
  expect(lateStatus).toHaveTextContent('채용 중')
  expect(lateStatus!.querySelector('[data-tone]')).toBeNull()
  expect(lateDue).toHaveTextContent('12.23')
  expect(lateDue).toHaveAttribute('data-late', 'true')
  expect(cells('나중 포지션')[2]).not.toHaveAttribute('data-late')
  const [pausedName, pausedStatus, pausedDue] = cells('멈춘 포지션')
  expect(pausedStatus!.querySelector('[data-tone="plain"]')).toHaveTextContent('일시 중지')
  // Past, but not hiring: no red.
  expect(pausedDue).toHaveTextContent('12.01')
  expect(pausedDue).not.toHaveAttribute('data-late')
  expect(cells('마감한 포지션')[1]!.querySelector('[data-tone="plain"]')).toHaveTextContent('마감')
  // What a narrow screen shows under the name instead of the two columns.
  expect(pausedName).toHaveTextContent(`멈춘 포지션${seed.department} · 일시 중지`)
  expect(cells('지난 포지션')[0]).toHaveTextContent(`지난 포지션${seed.department} · 12.23 마감`)
  expect(cells('마감한 포지션')[0]).toHaveTextContent(`마감한 포지션${seed.department} · 마감`)
})
test('positions table: the must requirements on one line with the whole of it as the title, – without any, and 입사 only once someone started', () => {
  const { cells } = view()
  const [, , , must, active, hired] = cells('가나다 포지션')
  expect(must).toHaveTextContent('SQL, 실험 설계, 대시보드 구축')
  expect(must).toHaveAttribute('title', 'SQL, 실험 설계, 대시보드 구축')
  expect(active).toHaveTextContent('1')
  expect(hired).toHaveTextContent('1 / 2입사 1')
  expect([...hired!.querySelectorAll('i')].map((seat) => seat.hasAttribute('data-filled'))).toEqual(
    [true, false],
  )
  // Hired without a start date yet: no 입사 line.
  expect(cells('나중 포지션')[5]!.textContent).toBe(`1 / ${seed.requiredCount}`)
  const none = cells('마감한 포지션')[3]!
  expect(none).toHaveTextContent('–')
  expect(none).not.toHaveAttribute('title')
})
test('positions table: the name opens the applicants of the position, and nothing reads 지원자 보기', () => {
  const { onNavigate, rows } = view()
  expect(screen.queryByText('지원자 보기')).not.toBeInTheDocument()
  fireEvent.click(within(rows[3]!).getByRole('button', { name: '멈춘 포지션' }))
  expect(onNavigate).toHaveBeenCalledWith('paused')
  // The row itself is not a button.
  fireEvent.click(rows[3]!)
  expect(onNavigate).toHaveBeenCalledTimes(1)
})
