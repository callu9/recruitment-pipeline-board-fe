import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { createSeedApplicants, createSeedPositions } from '../../../mocks/seedApplicants'
import type { Applicant } from '../model/applicant.types'
import { RecruitmentInsights } from './RecruitmentInsights'

const TODAY = '2026-12-24'
const positions = createSeedPositions(TODAY)
const show = (applicants: Applicant[], shown = positions) => {
  const onNavigate = vi.fn()
  render(
    <RecruitmentInsights
      positions={shown}
      applicants={applicants}
      onNavigate={onNavigate}
      today={TODAY}
    />,
  )
  return onNavigate
}
/** The text of each cell of the position table, row by row, as a screen reader gets it: `4명최장 42일` is 4 people, the longest stay 42 days. 명 is not drawn. */
const positionRows = () =>
  within(screen.getByRole('table', { name: '포지션' }))
    .getAllByRole('row')
    .map((row) => [...row.children].map((cell) => cell.textContent))
/** Each row of the stage table: name, the bar as a screen reader hears it, the pieces drawn, rate, average and reasons. */
const stageRows = () =>
  within(screen.getByRole('table', { name: '단계' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => {
      const [bar, rate, average, reasons] = within(row).getAllByRole('cell')
      return [
        within(row).getByRole('rowheader').textContent,
        bar!.querySelector('.sr-only')!.textContent,
        [...bar!.querySelectorAll('[data-part]')].map(
          (piece) => `${piece.getAttribute('data-part')} ${piece.textContent}`,
        ),
        rate!.textContent,
        average!.textContent,
        within(reasons!)
          .queryAllByRole('listitem')
          .map((item) => item.textContent),
      ]
    })
const seats = (title: string) =>
  [...screen.getByRole('button', { name: title }).closest('tr')!.querySelectorAll('td i')].map(
    (seat) => seat.hasAttribute('data-filled'),
  )

test('shows the seed applicants as the two tables of the approved mock', () => {
  show(createSeedApplicants(30, TODAY))
  // The tab already names the page: its heading is left for screen readers.
  expect(screen.getByRole('heading', { name: '리포트' })).toHaveClass('sr-only')
  // The team line also carries the deadline, which a phone shows in place of the 마감 column.
  expect(positionRows()).toEqual([
    ['포지션', '마감', '합격 / 목표', '서류검토', '면접', '처우협의'],
    ['QA 엔지니어품질팀 · 마감', '마감', '0 / 1', '4명최장 42일', '–', '–'],
    ['데이터 분석가데이터팀 · 01.03', '01.03', '0 / 1', '1명53일', '1명6일', '1명9일'],
    ['프로덕트 디자이너디자인팀 · 01.07', '01.07', '0 / 1', '3명최장 55일', '1명20일', '1명7일'],
    ['백엔드 개발자플랫폼팀 · 01.14', '01.14', '0 / 2', '–', '2명최장 24일', '2명최장 14일'],
    ['프론트엔드 개발자웹플랫폼팀 · 01.23', '01.23', '0 / 3', '1명7일', '2명최장 25일', '–'],
    ['프로덕트 매니저제품팀 · 일시 중지', '일시 중지', '3 / 2', '–', '1명10일', '–'],
  ])
  // Late is a stay of more than 30 days.
  expect([...document.querySelectorAll('[data-late]')].map((badge) => badge.textContent)).toEqual([
    '최장 42일',
    '53일',
    '최장 55일',
  ])
  // A seat per person of the goal; three hired of two fills both.
  expect(seats('프론트엔드 개발자')).toEqual([false, false, false])
  expect(seats('프로덕트 매니저')).toEqual([true, true])

  expect(screen.getByText('지원부터 합격까지 평균 21일')).toBeInTheDocument()
  expect(
    within(screen.getByRole('table', { name: '단계' }))
      .getAllByRole('columnheader')
      .map((heading) => heading.textContent),
  ).toEqual(['단계', '지원자 수', '통과율', '평균 기간', '종료 사유'])
  // 통과 and 평균 lead the two numbers on a phone, where the headings are not drawn.
  expect(stageRows()).toEqual([
    [
      '서류검토',
      '통과 18명, 진행 9명, 종료 3명',
      ['passed 18', 'active 9', 'ended 3'],
      '통과 86%',
      '평균 12일',
      ['직무 적합도 부족 3'],
    ],
    [
      '면접',
      '통과 8명, 진행 7명, 종료 3명',
      ['passed 8', 'active 7', 'ended 3'],
      '통과 73%',
      '평균 9일',
      ['면접 평가 미흡 3'],
    ],
    [
      '처우협의',
      '통과 3명, 진행 4명, 종료 1명',
      ['passed 3', 'active 4', 'ended 1'],
      '통과 75%',
      '평균 6일',
      ['처우 조건 불일치 1'],
    ],
  ])
  // The bar of the fullest stage is the whole width; 면접 had 18 of its 30.
  expect(
    [...document.querySelectorAll<HTMLElement>('[aria-hidden="true"]')]
      .map((bar) => bar.style.getPropertyValue('--share'))
      .filter(Boolean),
  ).toEqual(['1', '0.6', String(8 / 30)])
})

test('draws a seat each up to a goal of ten, and above it the number alone', () => {
  const [ten, eleven, huge] = positions
  show(
    [],
    [
      { ...ten!, requiredCount: 10 },
      { ...eleven!, requiredCount: 11 },
      // A goal has no upper limit: a seat each would be more than an array can hold.
      { ...huge!, requiredCount: 4294967296 },
    ],
  )
  const fill = (title: string) =>
    screen.getByRole('button', { name: title }).closest('tr')!.children[2]!
  expect(seats(ten!.title)).toEqual(Array(10).fill(false))
  expect(seats(eleven!.title)).toEqual([])
  expect(seats(huge!.title)).toEqual([])
  expect([ten, eleven, huge].map((position) => fill(position!.title).textContent)).toEqual([
    '0 / 10',
    '0 / 11',
    '0 / 4294967296',
  ])
  // Nothing but the text in the cell: no empty box of seats beside the number, which can then wrap.
  expect(fill(huge!.title).childElementCount).toBe(0)
})

test('a position name opens that position', () => {
  const onNavigate = show(createSeedApplicants(30, TODAY))
  fireEvent.click(screen.getByRole('button', { name: '프로덕트 매니저' }))
  expect(onNavigate.mock.calls).toEqual([
    [positions.find(({ title }) => title === '프로덕트 매니저')!.id],
  ])
})

test('says – where there is nobody, draws no piece for nobody and leaves out the days it cannot know', () => {
  // In 면접 with no record of the move there.
  show([{ ...createSeedApplicants(1, TODAY)[0]!, stage: 'INTERVIEW', timeline: [] }])
  expect(positionRows().at(-2)).toEqual([
    '프론트엔드 개발자웹플랫폼팀 · 01.23',
    '01.23',
    '0 / 3',
    '–',
    '1명',
    '–',
  ])
  expect(stageRows()).toEqual([
    ['서류검토', '통과 1명, 진행 0명, 종료 0명', ['passed 1'], '통과 100%', '평균 –', []],
    ['면접', '통과 0명, 진행 1명, 종료 0명', ['active 1'], '통과 –', '평균 –', []],
    ['처우협의', '통과 0명, 진행 0명, 종료 0명', [], '통과 –', '평균 –', []],
  ])
  // Nobody hired: no average to give.
  expect(screen.queryByText(/지원부터 합격까지/)).not.toBeInTheDocument()
})
