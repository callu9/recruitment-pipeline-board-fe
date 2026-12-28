import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { XIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  APPLICANT_ROLES,
  type Applicant,
  type ApplicantIntake,
  type ApplicantOwner,
  type Position,
} from '../model/applicant.types'
import { applicantsQueryKey } from '../api/useApplicantsQuery'
import { positionsQueryKey } from '../api/usePositionsQuery'
import { OperationForm } from './ApplicantOperations'
import { Segments } from './Segments'
import { getLocalDateString } from '../model/stages'
import { parseIntakeList, positionTitle } from '../model/operations'
import { POSITION_STATUS_LABELS } from '../model/viewLabels'
import styles from '../../../App.module.css'

const text = (data: FormData, key: string) => String(data.get(key) ?? '')
// Saves outlive their form: closing the position panel or leaving its tab unmounts the form while its request is still in flight.
const saving = new Set<string>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
const POSITION_FIELDS = [
  'title',
  'role',
  'department',
  'requiredCount',
  'deadline',
  'status',
  'description',
  'assignment',
  'requiredInterviewRounds',
] as const
const POSITION_STATUSES = Object.entries(POSITION_STATUS_LABELS).map(([value, label]) => ({
  value: value as Position['status'],
  label,
}))
const setSaving = (endpoint: string, value: boolean) => {
  if (value) saving.add(endpoint)
  else saving.delete(endpoint)
  listeners.forEach((listener) => listener())
}
/** Whether a save to the endpoint is in flight, and the save: one at a time, and its result reaches the cache whatever was closed meanwhile. */
function useSave(endpoint: 'applicants' | 'positions') {
  const client = useQueryClient()
  const pending = useSyncExternalStore(subscribe, () => saving.has(endpoint))
  async function post(body: unknown) {
    if (saving.has(endpoint)) return '저장 중입니다.'
    setSaving(endpoint, true)
    try {
      await client.cancelQueries({
        queryKey: endpoint === 'applicants' ? applicantsQueryKey : positionsQueryKey,
      })
      const response = await fetch(`/api/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.message ?? '저장 실패')
      if (endpoint === 'applicants')
        client.setQueryData<Applicant[]>(applicantsQueryKey, (current = []) => [
          ...current,
          ...result,
        ])
      // Without a loaded list, caching only the saved position would hide the others and the retry state.
      else if (!client.getQueryData(positionsQueryKey))
        void client.invalidateQueries({ queryKey: positionsQueryKey })
      else
        client.setQueryData<Position[]>(positionsQueryKey, (current = []) =>
          current.some(({ id }) => id === result.id)
            ? current.map((item) => (item.id === result.id ? result : item))
            : [...current, result],
        )
      return null
    } catch (cause) {
      return cause instanceof Error ? cause.message : '저장하지 못했습니다. 다시 시도해 주세요.'
    } finally {
      setSaving(endpoint, false)
    }
  }
  return [pending, post] as const
}
export function RecruitmentManagement({
  positions,
  applicants,
  actor,
}: {
  positions: Position[]
  applicants: Applicant[]
  actor: ApplicantOwner
}) {
  const [pending, post] = useSave('applicants')
  return (
    <section className={styles.management} aria-label="지원 접수 관리">
      <OperationForm
        id="intake"
        title="지원 접수"
        pending={pending}
        // The next applicant starts from an empty form.
        clearAfterSave={['name', 'email', 'phone', 'source', 'positionId', 'linkedApplicationId']}
        save={(inputs: ApplicantIntake[]) => post({ inputs, actor })}
        build={(data) => [
          {
            name: text(data, 'name'),
            email: text(data, 'email'),
            phone: text(data, 'phone'),
            source: text(data, 'source'),
            positionId: text(data, 'positionId'),
            linkedApplicationId: text(data, 'linkedApplicationId') || undefined,
          },
        ]}
      >
        <label>
          지원자 이름
          <Input name="name" required />
        </label>
        <label>
          지원자 이메일
          <Input name="email" type="email" required />
        </label>
        <label>
          지원자 연락처
          <Input name="phone" required />
        </label>
        <label>
          접수 경로
          <Input name="source" required placeholder="채용 사이트 / 추천 / 직접 지원" />
        </label>
        <label>
          접수 포지션
          <NativeSelect name="positionId" required>
            <NativeSelectOption value="">선택</NativeSelectOption>
            {positions
              .filter(({ status }) => status === 'OPEN')
              .map((position) => (
                <NativeSelectOption key={position.id} value={position.id}>
                  {position.title}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        </label>
        <label>
          기존 지원 내역 연결
          <NativeSelect name="linkedApplicationId">
            <NativeSelectOption value="">새 지원자</NativeSelectOption>
            {applicants.map((applicant) => (
              <NativeSelectOption key={applicant.id} value={applicant.id}>
                {applicant.name} · {applicant.email} ·{' '}
                {positionTitle(positions, applicant.positionId)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
        <p>
          같은 이메일의 지원자가 있으면 기존 지원 내역과 연결해 주세요. 연결해도 이번 지원은 따로
          기록됩니다.
        </p>
      </OperationForm>
      <OperationForm
        id="import"
        title="지원 일괄 가져오기"
        pending={pending}
        save={(inputs: ApplicantIntake[]) => post({ inputs, actor })}
        build={(data) => parseIntakeList(text(data, 'json'))}
      >
        <label>
          지원자 데이터 (JSON)
          <textarea
            name="json"
            required
            placeholder={
              '[{"name":"이름","email":"name@example.com","phone":"010","source":"추천","positionId":"position-frontend"}]'
            }
          />
        </label>
        <p>
          한 번에 500건까지 등록할 수 있습니다. 오류가 한 건이라도 있으면 전체를 저장하지 않습니다.
        </p>
      </OperationForm>
    </section>
  )
}

/** The panel a position is added or edited in: a sheet from the right, the whole screen on a phone. Each position has its own draft. */
export function PositionPanel({
  position,
  onClose,
}: {
  /** The position to edit; none for a new one. */
  position?: Position
  onClose: () => void
}) {
  const [pending, post] = useSave('positions')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const statusField = useRef<HTMLSelectElement>(null)
  const [status, setStatus] = useState<Position['status']>('OPEN')
  const pressedBackdrop = useRef(false)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const titleId = useId()
  const defaults: Partial<Position> = {
    role: APPLICANT_ROLES[0],
    requiredCount: 1,
    deadline: getLocalDateString(),
    status: 'OPEN',
    requiredInterviewRounds: 1,
  }
  // Older stored positions lack optional fields such as requiredInterviewRounds; they edit with the same defaults as a new one.
  const source = position ?? defaults
  const stored = {
    ...Object.fromEntries(
      POSITION_FIELDS.map((name) => [name, String(source[name] ?? defaults[name] ?? '')]),
    ),
    // One requirement per line.
    must: (source.requirements?.must ?? []).join('\n'),
    nice: (source.requirements?.nice ?? []).join('\n'),
  }
  const storedKey = JSON.stringify(stored)
  useEffect(() => {
    const dialog = dialogRef.current!
    const closed = () => closeRef.current()
    dialog.showModal()
    dialog.addEventListener('close', closed)
    dialog.querySelector<HTMLInputElement>('input')?.focus()
    return () => dialog.removeEventListener('close', closed)
  }, [])
  // The form fills its fields in its own effects, from the stored position and the draft, and fires no event: the pressed status is read once they have run, here and whenever the stored position changes.
  useEffect(() => {
    setStatus(statusField.current!.value as Position['status'])
  }, [storedKey])
  function leave() {
    const dialog = dialogRef.current
    if (!dialog || dialog.hasAttribute('data-closing')) return
    dialog.setAttribute('data-closing', '')
    // Close once the leave animation ends; none runs under reduced motion.
    const leaving = dialog.getAnimations?.() ?? []
    if (leaving.length)
      void Promise.allSettled(leaving.map((animation) => animation.finished)).then(() =>
        dialog.close(),
      )
    else dialog.close()
  }
  /** Asks first, as the intake dialog does, when what was typed could not be kept as a draft. */
  function close() {
    if (
      !dialogRef.current?.querySelector('[data-draft-error="true"]') ||
      window.confirm('작성 중인 내용이 저장되지 않았습니다. 버리고 이동할까요?')
    )
      leave()
  }
  return (
    <dialog
      ref={dialogRef}
      className={`${styles.pipeline} ${styles.positionPanel}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          close()
        }
      }}
      // A press on the backdrop reaches the dialog itself; one that only ends there (a text selection) must not close the panel.
      onMouseDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) close()
      }}
    >
      <header>
        <h2 id={titleId}>{position?.title ?? '새 포지션'}</h2>
        <Button
          variant="ghost"
          size="icon"
          type="button"
          aria-label="닫기"
          title="닫기"
          onClick={close}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </header>
      <OperationForm
        // A draft key per position: what was typed for one never shows in another.
        id={`position:${position?.id ?? ''}`}
        title="포지션"
        pending={pending}
        sheet={{ submit: position ? '저장' : '등록', onSaved: leave }}
        stored={stored}
        save={(next: Position) => post(next)}
        build={(data): Position => ({
          id: position?.id ?? '',
          title: text(data, 'title'),
          role: text(data, 'role') as Position['role'],
          department: text(data, 'department'),
          requiredCount: Number(text(data, 'requiredCount')),
          deadline: text(data, 'deadline'),
          status: text(data, 'status') as Position['status'],
          description: text(data, 'description'),
          requirements: {
            must: text(data, 'must').split('\n'),
            nice: text(data, 'nice').split('\n'),
          },
          assignment: text(data, 'assignment'),
          requiredInterviewRounds: Number(text(data, 'requiredInterviewRounds')),
        })}
      >
        <label className={styles.wide}>
          포지션명
          <Input name="title" required />
        </label>
        <label>
          팀
          <Input name="department" required />
        </label>
        <label>
          직무
          <NativeSelect name="role">
            {APPLICANT_ROLES.map((role) => (
              <NativeSelectOption key={role}>{role}</NativeSelectOption>
            ))}
          </NativeSelect>
        </label>
        <div className={styles.wide}>
          <span>상태</span>
          <Segments
            label="상태"
            options={POSITION_STATUSES}
            value={status}
            onChange={(value) => {
              const field = statusField.current!
              field.value = value
              // The form keeps a draft of what a change event reports.
              field.dispatchEvent(new Event('change', { bubbles: true }))
              setStatus(value)
            }}
          />
          {/* The value the form saves and restores. A select, not a hidden input: the form takes a hidden input for a record's baseline, and React reports no change of one. */}
          <select ref={statusField} name="status" hidden>
            {POSITION_STATUSES.map(({ value }) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
        <label>
          목표 인원
          <Input name="requiredCount" type="number" min="1" required />
        </label>
        <label>
          마감일
          <Input name="deadline" type="date" required />
        </label>
        <hr />
        <label className={styles.wide}>
          필수 요건
          <textarea name="must" rows={3} />
        </label>
        <label className={styles.wide}>
          우대 요건
          <textarea name="nice" rows={2} />
        </label>
        <hr />
        <label>
          면접 회차
          <Input name="requiredInterviewRounds" type="number" min="1" max="20" required />
        </label>
        <label className={styles.wide}>
          과제
          <textarea name="assignment" rows={2} />
        </label>
        <label className={styles.wide}>
          JD
          <textarea name="description" rows={3} />
        </label>
      </OperationForm>
    </dialog>
  )
}
