import type React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ApplicantOperations } from './ApplicantOperations'
import { createSeedApplicants, SEED_POSITIONS } from '../../../mocks/seedApplicants'
import { contactVersion, type ApplicantOperation } from '../model/operations'
import type { Applicant } from '../model/applicant.types'

// Only the stage's own forms are shown; the others stay mounted for their drafts, so these tests reach them hidden.
const formOf = (name: string) => screen.getByRole<HTMLFormElement>('form', { name, hidden: true })

test('G17 R2: assignment form does not carry a completed answer to another position', () => {
  const applicant = {
    ...createSeedApplicants(1, '2026-10-07')[0]!,
    stage: 'DOCUMENT_REVIEW' as const,
  }
  const other = SEED_POSITIONS.find(({ id }) => id !== applicant.positionId)!
  const positions = SEED_POSITIONS.map((position) =>
    position.id === applicant.positionId
      ? { ...position, assignment: '과제 A' }
      : position.id === other.id
        ? { ...position, assignment: '과제 B' }
        : position,
  )
  const done = {
    ...applicant,
    followUps: [
      {
        id: `assignment-${applicant.id}-${applicant.positionId}`,
        label: '과제 제출 확인 · 과제 A',
        dueDate: '2026-10-12',
        done: true,
      },
    ],
  }
  const props = { actor: '김하나' as const, pending: false, save: async () => null, positions }
  const wrap = (node: React.ReactNode) => (
    <QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>
  )
  const { rerender } = render(wrap(<ApplicantOperations {...props} applicant={done} />))
  expect(within(formOf('과제 관리')).getByLabelText<HTMLSelectElement>('제출 여부').value).toBe(
    'true',
  )
  rerender(wrap(<ApplicantOperations {...props} applicant={{ ...done, positionId: other.id }} />))
  const form = formOf('과제 관리')
  expect(within(form).getByText(/과제 B · 제출 미확인/)).toBeTruthy()
  expect(within(form).getByLabelText<HTMLSelectElement>('제출 여부').value).toBe('false')
})
test('G17 R4: the general follow-up form does not offer assignment checks', () => {
  const applicant = {
    ...createSeedApplicants(1, '2026-10-07')[0]!,
    stage: 'DOCUMENT_REVIEW' as const,
  }
  const positions = SEED_POSITIONS.map((position) =>
    position.id === applicant.positionId ? { ...position, assignment: '과제 A' } : position,
  )
  const followUps = [
    {
      id: `assignment-${applicant.id}-${applicant.positionId}`,
      label: '과제 제출 확인 · 과제 A',
      dueDate: '2026-10-12',
      done: false,
    },
    { id: 'task-1', label: '서류 보완 요청', dueDate: '2026-10-12', done: false },
  ]
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={async () => null}
        positions={positions}
        applicant={{ ...applicant, followUps }}
      />
    </QueryClientProvider>,
  )
  const options = within(within(formOf('후속 업무 관리')).getByLabelText('편집할 업무'))
    .getAllByRole('option', { hidden: true })
    .map(({ textContent }) => textContent)
  expect(options).toEqual(['새 업무', '서류 보완 요청 · 대기'])
})
test('G17 R9: the first focusable control of the assignment form is the due date', () => {
  const applicant = {
    ...createSeedApplicants(1, '2026-10-07')[0]!,
    stage: 'DOCUMENT_REVIEW' as const,
  }
  const positions = SEED_POSITIONS.map((position) =>
    position.id === applicant.positionId ? { ...position, assignment: '과제 A' } : position,
  )
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={async () => null}
        positions={positions}
        applicant={applicant}
      />
    </QueryClientProvider>,
  )
  const section = formOf('과제 관리').closest('[data-operation-title]')!
  expect(
    section.querySelector(
      'input:not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled)',
    ),
  ).toBe(screen.getByLabelText('과제 제출 기한'))
})
test('Form sync P3: a restored contact-linked task keeps its date read-only', () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  const contact = {
    id: `contact-${applicant.id}-1`,
    channel: '전화',
    content: '안내',
    date: '2026-10-10',
    status: 'PLANNED' as const,
    reply: '',
    actor: '김하나' as const,
  }
  sessionStorage.setItem(
    `recruitment-operation-draft:v3:${applicant.id}:후속 업무 관리`,
    JSON.stringify({ id: contact.id }),
  )
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={async () => null}
        positions={SEED_POSITIONS}
        applicant={{
          ...applicant,
          contacts: [contact],
          followUps: [
            { id: contact.id, label: '연락 예정: 안내', dueDate: '2026-10-10', done: false },
          ],
        }}
      />
    </QueryClientProvider>,
  )
  const form = formOf('후속 업무 관리')
  expect(within(form).getByLabelText('편집할 업무')).toHaveValue(contact.id)
  expect(within(form).getByLabelText<HTMLInputElement>('후속 업무 기한').readOnly).toBe(true)
  expect(within(form).getByLabelText('후속 업무')).toHaveValue('연락 예정: 안내')
  sessionStorage.clear()
})
test('Form sync R3: a draft pointing at a task that no longer exists returns to a new task', async () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  sessionStorage.setItem(
    `recruitment-operation-draft:v3:${applicant.id}:후속 업무 관리`,
    JSON.stringify({ id: 'contact-gone-1' }),
  )
  const saves: unknown[] = []
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={async (operation) => {
          saves.push(operation)
          return null
        }}
        positions={SEED_POSITIONS}
        applicant={{ ...applicant, followUps: [] }}
      />
    </QueryClientProvider>,
  )
  const form = formOf('후속 업무 관리')
  fireEvent.change(within(form).getByLabelText('후속 업무'), {
    target: { value: '서류 보완 요청' },
  })
  fireEvent.change(within(form).getByLabelText('후속 업무 기한'), {
    target: { value: '2026-10-21' },
  })
  fireEvent.submit(form)
  await waitFor(() =>
    expect(saves).toEqual([
      { kind: 'task', id: undefined, label: '서류 보완 요청', dueDate: '2026-10-21', done: false },
    ]),
  )
  sessionStorage.clear()
})
test('Form sync R4: an open form whose record is removed elsewhere returns to a new record', () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  const contact = {
    id: `contact-${applicant.id}-1`,
    channel: '전화',
    content: '안내',
    date: '2026-10-10',
    status: 'PLANNED' as const,
    reply: '',
    actor: '김하나' as const,
  }
  const props = {
    actor: '김하나' as const,
    pending: false,
    save: async () => null,
    positions: SEED_POSITIONS,
  }
  const client = new QueryClient()
  const { rerender } = render(
    <QueryClientProvider client={client}>
      <ApplicantOperations
        {...props}
        applicant={{
          ...applicant,
          contacts: [contact],
          followUps: [
            { id: contact.id, label: '연락 예정: 안내', dueDate: '2026-10-10', done: false },
          ],
        }}
      />
    </QueryClientProvider>,
  )
  const form = formOf('후속 업무 관리')
  fireEvent.change(within(form).getByLabelText('편집할 업무'), { target: { value: contact.id } })
  expect(within(form).getByLabelText('후속 업무')).toHaveValue('연락 예정: 안내')
  rerender(
    <QueryClientProvider client={client}>
      <ApplicantOperations
        {...props}
        applicant={{ ...applicant, contacts: [{ ...contact, status: 'DONE' }], followUps: [] }}
      />
    </QueryClientProvider>,
  )
  expect(within(form).getByLabelText('편집할 업무')).toHaveValue('')
  expect(within(form).getByLabelText('후속 업무')).toHaveValue('')
  expect(within(form).getByLabelText<HTMLInputElement>('후속 업무 기한').readOnly).toBe(false)
})
test('Form sync R5: single-record forms follow stored changes but keep fields the user is editing', () => {
  const applicant = {
    ...createSeedApplicants(1, '2026-10-07')[0]!,
    dueDate: '2026-10-30',
    nextAction: '서류 보완',
    offer: {
      conditions: '연봉',
      proposedAt: '2026-10-10',
      responseDueDate: '2026-10-12',
      status: 'SENT' as const,
      reason: '',
      active: true,
    },
  }
  const props = {
    actor: '김하나' as const,
    pending: false,
    save: async () => null,
    positions: SEED_POSITIONS,
  }
  const client = new QueryClient()
  const { rerender } = render(
    <QueryClientProvider client={client}>
      <ApplicantOperations {...props} applicant={applicant} />
    </QueryClientProvider>,
  )
  const work = formOf('담당 업무 편집')
  const offer = formOf('오퍼 관리')
  fireEvent.change(within(offer).getByLabelText('오퍼 조건'), { target: { value: '연봉 조정 중' } })
  rerender(
    <QueryClientProvider client={client}>
      <ApplicantOperations
        {...props}
        applicant={{
          ...applicant,
          dueDate: undefined,
          nextAction: '면접 일정 등록',
          offer: { ...applicant.offer, conditions: '다른 조건', status: 'ACCEPTED' as const },
        }}
      />
    </QueryClientProvider>,
  )
  expect(within(work).getByLabelText('업무 기한')).toHaveValue('')
  expect(within(offer).getByLabelText('오퍼 조건')).toHaveValue('연봉 조정 중')
  expect(within(offer).getByLabelText('오퍼 상태')).toHaveValue('ACCEPTED')
})
test('Form sync R6: the evaluation plan form starts from the selected evaluation', () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  const evaluation = {
    ...applicant.evaluations![0]!,
    reviewer: '이서준' as const,
    dueDate: '2026-10-25',
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={async () => null}
        positions={SEED_POSITIONS}
        applicant={{ ...applicant, evaluations: [evaluation] }}
      />
    </QueryClientProvider>,
  )
  const form = formOf('평가 계획·재평가')
  expect(within(form).getByLabelText('계획 평가자')).toHaveValue('이서준')
  expect(within(form).getByLabelText('평가 기한')).toHaveValue('2026-10-25')
})
test('Form sync R7: selection forms follow changes to the selected record except fields being edited and the conflict baseline', () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  const evaluation = {
    ...applicant.evaluations![0]!,
    reviewer: '이서준' as const,
    dueDate: '2026-10-20',
  }
  const contact = {
    id: `contact-${applicant.id}-1`,
    channel: '전화',
    content: '안내',
    date: '2026-10-20',
    status: 'PLANNED' as const,
    reply: '',
    actor: '김하나' as const,
  }
  const task = { id: contact.id, label: '연락 예정: 안내', dueDate: '2026-10-20', done: false }
  const props = {
    actor: '김하나' as const,
    pending: false,
    save: async () => null,
    positions: SEED_POSITIONS,
  }
  const client = new QueryClient()
  const view = (data: typeof applicant) => (
    <QueryClientProvider client={client}>
      <ApplicantOperations {...props} applicant={data} />
    </QueryClientProvider>
  )
  const { rerender } = render(
    view({ ...applicant, evaluations: [evaluation], contacts: [contact], followUps: [task] }),
  )
  const plan = formOf('평가 계획·재평가')
  const tasks = formOf('후속 업무 관리')
  const contacts = formOf('연락 기록')
  fireEvent.change(within(tasks).getByLabelText('편집할 업무'), { target: { value: task.id } })
  fireEvent.change(within(contacts).getByLabelText('편집할 연락'), {
    target: { value: contact.id },
  })
  const base = (contacts as HTMLFormElement).elements.namedItem('base') as HTMLInputElement
  const originalBase = base.value
  fireEvent.change(within(plan).getByLabelText('계획 평가자'), { target: { value: '박민지' } })
  fireEvent.change(within(contacts).getByLabelText('응답'), { target: { value: '회신 작성 중' } })
  rerender(
    view({
      ...applicant,
      evaluations: [{ ...evaluation, dueDate: '2026-10-25' }],
      contacts: [{ ...contact, date: '2026-10-25' }],
      followUps: [{ ...task, dueDate: '2026-10-25' }],
    }),
  )
  expect(within(plan).getByLabelText('평가 기한')).toHaveValue('2026-10-25')
  expect(within(plan).getByLabelText('계획 평가자')).toHaveValue('박민지')
  expect(within(tasks).getByLabelText('후속 업무 기한')).toHaveValue('2026-10-25')
  expect(within(contacts).getByLabelText('연락 날짜')).toHaveValue('2026-10-25')
  expect(within(contacts).getByLabelText('응답')).toHaveValue('회신 작성 중')
  expect(base.value).toBe(originalBase)
})
test('Form sync R7: a selected but unedited contact keeps its conflict baseline current', () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  const contact = {
    id: `contact-${applicant.id}-1`,
    channel: '전화',
    content: '안내',
    date: '2026-10-20',
    status: 'PLANNED' as const,
    reply: '',
    actor: '김하나' as const,
  }
  const props = {
    actor: '김하나' as const,
    pending: false,
    save: async () => null,
    positions: SEED_POSITIONS,
  }
  const client = new QueryClient()
  const view = (data: typeof applicant) => (
    <QueryClientProvider client={client}>
      <ApplicantOperations {...props} applicant={data} />
    </QueryClientProvider>
  )
  const { rerender } = render(view({ ...applicant, contacts: [contact] }))
  const contacts = formOf('연락 기록')
  fireEvent.change(within(contacts).getByLabelText('편집할 연락'), {
    target: { value: contact.id },
  })
  rerender(view({ ...applicant, contacts: [{ ...contact, status: 'DONE' }] }))
  expect((contacts.elements.namedItem('base') as HTMLInputElement).value).toBe(
    contactVersion({ ...contact, status: 'DONE' }),
  )
  expect(within(contacts).getByLabelText('실행 여부')).toHaveValue('DONE')
})
test('Form sync R8: a restored contact draft keeps the baseline it was edited against', () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  const contact = {
    id: `contact-${applicant.id}-1`,
    channel: '전화',
    content: '안내',
    date: '2026-10-10',
    status: 'DONE' as const,
    reply: '확인',
    followUpDate: '2026-10-15',
    actor: '김하나' as const,
  }
  const props = {
    actor: '김하나' as const,
    pending: false,
    save: async () => null,
    positions: SEED_POSITIONS,
  }
  const client = new QueryClient()
  const first = render(
    <QueryClientProvider client={client}>
      <ApplicantOperations {...props} applicant={{ ...applicant, contacts: [contact] }} />
    </QueryClientProvider>,
  )
  let form = formOf('연락 기록')
  fireEvent.change(within(form).getByLabelText('편집할 연락'), { target: { value: contact.id } })
  fireEvent.change(within(form).getByLabelText('재연락 기한'), { target: { value: '2026-10-18' } })
  first.unmount()
  render(
    <QueryClientProvider client={client}>
      <ApplicantOperations
        {...props}
        applicant={{ ...applicant, contacts: [{ ...contact, followUpDate: '' }] }}
      />
    </QueryClientProvider>,
  )
  form = formOf('연락 기록')
  expect(within(form).getByLabelText('재연락 기한')).toHaveValue('2026-10-18')
  expect((form.elements.namedItem('base') as HTMLInputElement).value).toBe(contactVersion(contact))
  sessionStorage.clear()
})
test('Form sync R11: a failed save reaches the same form reopened while it was in flight', async () => {
  const applicant = createSeedApplicants(1, '2026-10-07')[0]!
  let finish: (problem: string) => void = () => {}
  const save = () =>
    new Promise<string | null>((resolve) => {
      finish = resolve
    })
  const client = new QueryClient()
  const first = render(
    <QueryClientProvider client={client}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={save}
        positions={SEED_POSITIONS}
        applicant={applicant}
      />
    </QueryClientProvider>,
  )
  const form = formOf('담당 업무 편집')
  fireEvent.change(within(form).getByLabelText('새 메모'), { target: { value: '메모' } })
  fireEvent.submit(form)
  first.unmount()
  render(
    <QueryClientProvider client={client}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={save}
        positions={SEED_POSITIONS}
        applicant={applicant}
      />
    </QueryClientProvider>,
  )
  finish('저장하지 못했습니다. 다시 시도해 주세요.')
  const reopened = formOf('담당 업무 편집')
  await waitFor(() =>
    expect(within(reopened).getByRole('alert', { hidden: true })).toHaveTextContent(
      '저장하지 못했습니다',
    ),
  )
  expect(within(reopened).getByLabelText('새 메모')).toHaveValue('메모')
  sessionStorage.clear()
})
test('PR #40 R1: a draft saved before the reseed is not restored onto the applicant who now has that ID', () => {
  const applicant = createSeedApplicants(2, '2026-10-07')[1]!
  // The key as it was written before the storage version became part of it.
  sessionStorage.setItem(
    'recruitment-operation-draft:applicant-002:지원 정보 편집',
    JSON.stringify({ name: 'Alex Kim 초안' }),
  )
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={async () => null}
        positions={SEED_POSITIONS}
        applicant={applicant}
      />
    </QueryClientProvider>,
  )
  expect(applicant).toMatchObject({ id: 'applicant-002', name: '이하은' })
  expect(within(formOf('지원 정보 편집')).getByLabelText('이름')).toHaveValue('이하은')
  sessionStorage.clear()
})

const TODAY = '2026-10-07'
/** The forms of one applicant as the detail panel mounts them: `open` is the one shown. */
const forms = (applicant: Applicant, open: string | null = null) => (
  <QueryClientProvider client={new QueryClient()}>
    <ApplicantOperations
      actor="김하나"
      pending={false}
      save={async () => null}
      positions={SEED_POSITIONS}
      applicant={applicant}
      today={TODAY}
      open={open}
    />
  </QueryClientProvider>
)
const valueOf = (form: HTMLElement, label: string) =>
  within(form).getByLabelText<HTMLSelectElement | HTMLInputElement>(label).value

test('issue #51 5-3: 기록 보관 offers 보관 안 함 to an applicant who is not archived, and the restore to one who is', () => {
  const applicant = { ...createSeedApplicants(1, TODAY)[0]!, stage: 'REJECTED' as const }
  const options = () =>
    Array.from(
      within(formOf('보관·복원')).getByLabelText<HTMLSelectElement>('기록 보관').options,
    ).map(({ value, textContent }) => [value, textContent])
  const { rerender } = render(forms(applicant))
  expect(options()).toEqual([
    ['false', '보관 안 함'],
    ['true', '종료 기록 보관'],
  ])
  rerender(forms({ ...applicant, archivedAt: '2026-10-01' }))
  expect(options()).toEqual([
    ['false', '활성 목록으로 복원'],
    ['true', '종료 기록 보관'],
  ])
})

test('issue #51 5-6: 후속 업무 관리 opens on the follow-up that is the work to do, unless something typed is waiting', () => {
  const applicant = {
    ...createSeedApplicants(1, TODAY)[0]!,
    followUps: [
      { id: 'task-next', label: '서류 보관', dueDate: '2026-10-20', done: false },
      { id: 'task-late', label: '처우 안내 메일', dueDate: '2026-10-06', done: false },
    ],
  }
  const title = '후속 업무 관리'
  const opened = (draft?: Record<string, string>) => {
    sessionStorage.clear()
    if (draft)
      sessionStorage.setItem(
        `recruitment-operation-draft:v3:${applicant.id}:${title}`,
        JSON.stringify(draft),
      )
    const view = render(forms(applicant, title))
    const values = [valueOf(formOf(title), '편집할 업무'), valueOf(formOf(title), '후속 업무')]
    view.unmount()
    return values
  }
  expect(opened()).toEqual(['task-late', '처우 안내 메일'])
  // A draft that holds only the record saved last is not unsaved input.
  expect(opened({ id: 'task-next' })).toEqual(['task-late', '처우 안내 메일'])
  expect(opened({ id: '' })).toEqual(['task-late', '처우 안내 메일'])
  // Something typed comes first, on the record it was typed for.
  expect(opened({ id: '', label: '입사 서류 안내' })).toEqual(['', '입사 서류 안내'])
  expect(opened({ id: 'task-next', label: '서류 보관 (계약서 포함)' })).toEqual([
    'task-next',
    '서류 보관 (계약서 포함)',
  ])
  sessionStorage.clear()
})

test('issue #51 5-6: a form shown later opens on the work as it is by then, and a record the user picked stays', () => {
  const applicant = { ...createSeedApplicants(1, TODAY)[0]!, followUps: [] }
  const title = '후속 업무 관리'
  const { rerender } = render(forms(applicant))
  const form = formOf(title)
  expect(valueOf(form, '편집할 업무')).toBe('')
  // A follow-up became the work to do while another form was the open one.
  const due = {
    ...applicant,
    followUps: [
      { id: 'task-late', label: '처우 안내 메일', dueDate: '2026-10-06', done: false },
      { id: 'task-next', label: '서류 보관', dueDate: '2026-10-20', done: false },
    ],
  }
  rerender(forms(due, '담당 업무 편집'))
  rerender(forms(due, title))
  expect([valueOf(form, '편집할 업무'), valueOf(form, '후속 업무')]).toEqual([
    'task-late',
    '처우 안내 메일',
  ])
  fireEvent.change(within(form).getByLabelText('편집할 업무'), { target: { value: 'task-next' } })
  rerender(forms(due, '담당 업무 편집'))
  rerender(forms(due, title))
  expect(valueOf(form, '편집할 업무')).toBe('task-next')
  sessionStorage.clear()
})

test('issue #51 5-6: 평가 계획·재평가 opens on the evaluation to write in the current stage, not the first of the list', () => {
  const seed = createSeedApplicants(1, TODAY)[0]!
  const screening = { ...seed.evaluations![0]!, status: 'SUBMITTED' as const }
  const interview = {
    ...screening,
    id: 'evaluation-interview',
    type: 'INTERVIEW' as const,
    status: 'PENDING' as const,
    reviewer: '이서준' as const,
    dueDate: '2026-10-12',
  }
  const applicant = {
    ...seed,
    stage: 'INTERVIEW' as const,
    evaluations: [screening, interview],
  }
  const title = '평가 계획·재평가'
  const { rerender, unmount } = render(forms(applicant, title))
  const form = formOf(title)
  expect([
    valueOf(form, '대상 평가'),
    valueOf(form, '계획 평가자'),
    valueOf(form, '평가 기한'),
  ]).toEqual(['evaluation-interview', '이서준', '2026-10-12'])
  // Written: none waits, and the stage's last one is the one to plan again.
  rerender(forms(applicant))
  rerender(
    forms({ ...applicant, evaluations: [screening, { ...interview, status: 'SUBMITTED' }] }, title),
  )
  expect(valueOf(form, '대상 평가')).toBe('evaluation-interview')
  unmount()
  // The plan saved last was the screening's: it is not unsaved input, so the form still opens on the interview's.
  sessionStorage.setItem(
    `recruitment-operation-draft:v3:${applicant.id}:${title}`,
    JSON.stringify({ evaluationId: screening.id }),
  )
  render(forms(applicant, title))
  expect(valueOf(formOf(title), '대상 평가')).toBe('evaluation-interview')
  sessionStorage.clear()
})

test('issue #51 5-7: 담당 업무 편집 has no 다음 할 일 field and sends the stored one as it is', async () => {
  const applicant = { ...createSeedApplicants(1, TODAY)[0]!, nextAction: '면접 준비' }
  // A draft kept from before the field was removed.
  sessionStorage.setItem(
    `recruitment-operation-draft:v3:${applicant.id}:담당 업무 편집`,
    JSON.stringify({ nextAction: '서류 보완' }),
  )
  const saved: ApplicantOperation[] = []
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApplicantOperations
        actor="김하나"
        pending={false}
        save={async (operation) => {
          saved.push(operation)
          return null
        }}
        positions={SEED_POSITIONS}
        applicant={applicant}
        open="담당 업무 편집"
      />
    </QueryClientProvider>,
  )
  const form = formOf('담당 업무 편집')
  expect(
    Array.from(form.querySelectorAll('label')).map((label) =>
      label.firstChild?.textContent?.trim(),
    ),
  ).toEqual(['담당자', '업무 기한', '새 메모'])
  fireEvent.change(within(form).getByLabelText('업무 기한'), { target: { value: '2026-10-30' } })
  fireEvent.submit(form)
  await waitFor(() =>
    expect(saved).toEqual([
      {
        kind: 'work',
        owner: applicant.owner,
        dueDate: '2026-10-30',
        nextAction: '면접 준비',
        note: '',
      },
    ]),
  )
  sessionStorage.clear()
})

test('issue #51 5-8: 희망 연봉 names its unit', () => {
  const applicant = { ...createSeedApplicants(1, TODAY)[0]!, desiredSalary: 5400 }
  render(forms(applicant, '지원 정보 편집'))
  const form = formOf('지원 정보 편집')
  expect(within(form).getByLabelText('희망 연봉 (만 원)')).toHaveValue(5400)
  expect(within(form).queryByLabelText('희망 연봉')).not.toBeInTheDocument()
})

test('issue #51 6-1: an evaluation to plan is named by its stage, round, state and due day, with no ID', () => {
  const seed = createSeedApplicants(1, TODAY)[0]!
  const screening = {
    ...seed.evaluations![0]!,
    status: 'SUBMITTED' as const,
    dueDate: '2026-10-02',
  }
  const applicant = {
    ...seed,
    stage: 'INTERVIEW' as const,
    evaluations: [
      screening,
      {
        ...screening,
        id: 'evaluation-interview-2',
        type: 'INTERVIEW' as const,
        round: 2,
        status: 'PENDING' as const,
        dueDate: '2026-10-12',
      },
    ],
  }
  render(forms(applicant, '평가 계획·재평가'))
  expect(
    within(within(formOf('평가 계획·재평가')).getByLabelText('대상 평가'))
      .getAllByRole('option')
      .map((option) => option.textContent),
  ).toEqual(['서류검토 · 1회차 · 작성 완료 · 2026.10.02', '면접 · 2회차 · 작성 필요 · 2026.10.12'])
})
