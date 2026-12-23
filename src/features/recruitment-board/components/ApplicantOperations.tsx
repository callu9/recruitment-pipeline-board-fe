import { formatWorkspaceDate } from '../model/workspaceSelectors'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { EVALUATION_TYPE_LABELS, EVALUATION_STATUS_LABELS } from '../model/stages'
import { Button } from '@/components/ui/button'
import { ChevronDownIcon } from 'lucide-react'
import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  getApplicantWork,
  getOperationSection,
  getPrimaryOperationTitles,
  type OperationSection,
} from '../model/applicantWork'
import { useQueryClient } from '@tanstack/react-query'
import { applicantsQueryKey } from '../api/useApplicantsQuery'
import {
  APPLICANT_OWNERS,
  SCHEDULE_STATUS_LABELS,
  OFFER_STATUS_LABELS,
  type Applicant,
  type ApplicantOwner,
  type Position,
} from '../model/applicant.types'
import {
  contactVersion,
  getAssignmentStatus,
  operationDraftKey,
  type ApplicantOperation,
} from '../model/operations'
import styles from '../../../App.module.css'

/** A form that edits one stored record chosen in a select; '' in that select means a new record. */
export interface RecordSelection<T> {
  field: string
  /** Stored field values of a record (defaults for ''); undefined while the record is not loaded yet. */
  values: (id: string) => Record<string, string> | undefined
  /** The record the form edits after a successful save, e.g. the ID a create returned; '' when the saved record no longer exists. */
  savedId?: (operation: T) => string | undefined
  /** Whether the records' source has loaded; a missing record then means it was removed, not that it is still loading. Defaults to true. */
  loaded?: () => boolean
  /** The record selected when there is no draft, if the select has no '' (new record) option. */
  initial?: () => string
  /** Fields that the selected record does not allow editing here. */
  locked?: (id: string) => string[]
}
// Save results by draft key, for a form instance remounted while its save was in flight. The key scopes it to one applicant's form.
const savedResults = new Map<string, { id?: string; clear: string[]; error?: string }>()
const resultListeners = new Set<(key: string) => void>()
function publishResult(key: string, result: { id?: string; clear: string[]; error?: string }) {
  savedResults.set(key, result)
  resultListeners.forEach((listener) => listener(key))
}
type Field = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
const isField = (value: unknown): value is Field =>
  value instanceof HTMLInputElement ||
  value instanceof HTMLTextAreaElement ||
  value instanceof HTMLSelectElement

export function OperationForm<T>({
  id,
  title,
  pending,
  build,
  save,
  children,
  clearAfterSave = [],
  selection,
  stored,
}: {
  id: string
  title: string
  pending: boolean
  build: (data: FormData) => T
  save: (operation: T) => Promise<string | null>
  children: ReactNode
  clearAfterSave?: string[]
  selection?: RecordSelection<T>
  stored?: Record<string, string>
}) {
  const ref = useRef<HTMLFormElement>(null)
  const [error, setError] = useState('')
  const [draftError, setDraftError] = useState(false)
  const [saved, setSaved] = useState(false)
  const key = operationDraftKey(id, title)
  // Record fields always come from stored data; a draft only overrides what the user typed. Filling waits until the record is loaded.
  const waiting = useRef<{ id: string; draft: Record<string, string> } | null>(null)
  const selectionRef = useRef(selection)
  selectionRef.current = selection
  const selected = useRef('')
  const synced = useRef('')
  // A restored select value whose option has not loaded yet (e.g. intake position before the position list arrives).
  const pendingSelects = useRef<Record<string, string>>({})
  // Fields the user changed since the last sync or save; every other field follows the stored record (single-record forms).
  const dirty = useRef(new Set<string>())
  const storedRef = useRef(stored)
  storedRef.current = stored
  const syncStored = useCallback(() => {
    for (const [name, value] of Object.entries(storedRef.current ?? {})) {
      const field = ref.current?.elements.namedItem(name)
      if (isField(field) && !dirty.current.has(name)) field.value = value
    }
  }, [])
  // Uses refs only, so it is stable across renders.
  const fill = useCallback(function fill(recordId: string, draft: Record<string, string>): boolean {
    const current = selectionRef.current!
    const stored = current.values(recordId)
    // A removed record (e.g. a contact-linked task completed elsewhere) returns the form to a new record instead of waiting forever.
    if (recordId && !stored && (current.loaded?.() ?? true)) return fill('', {})
    const form = ref.current
    const select = form?.elements.namedItem(current.field)
    // The record's option renders after the parent receives the saved data; until then the select could not hold its ID.
    if (
      !stored ||
      !form ||
      (recordId &&
        !(
          select instanceof HTMLSelectElement &&
          Array.from(select.options).some(({ value }) => value === recordId)
        ))
    )
      return false
    const locked = current.locked?.(recordId) ?? []
    for (const [name, value] of Object.entries({
      ...stored,
      ...draft,
      [current.field]: recordId,
    })) {
      const field = form.elements.namedItem(name)
      if (isField(field)) field.value = value
    }
    for (const element of Array.from(form.elements))
      if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)
        element.readOnly = locked.includes(element.name)
    selected.current = recordId
    synced.current = JSON.stringify(stored)
    return true
  }, [])

  useEffect(() => {
    // A fresh mount restores the saved ID from the draft; the registry only serves instances that lived through the save.
    savedResults.delete(key)
    let values: Record<string, string> = {}
    try {
      values = JSON.parse(sessionStorage.getItem(key) ?? '{}') as Record<string, string>
    } catch {
      /* A corrupt draft does not prevent editing the saved record. */
    }
    const current = selectionRef.current
    if (current) {
      const { [current.field]: recordId = current.initial?.() ?? '', ...draft } = values
      for (const name of Object.keys(draft)) dirty.current.add(name)
      if (!fill(recordId, draft)) waiting.current = { id: recordId, draft }
      return
    }
    for (const [name, value] of Object.entries(values)) {
      const field = ref.current?.elements.namedItem(name)
      if (isField(field)) {
        field.value = value
        dirty.current.add(name)
      }
      if (field instanceof HTMLSelectElement && value && field.value !== value)
        pendingSelects.current[name] = value
    }
  }, [key, fill])
  const storedKey = JSON.stringify(stored ?? null)
  useEffect(() => {
    syncStored()
  }, [storedKey, syncStored])
  // Applies a save result published for this form key, including by an instance that was unmounted during the save.
  const consumeResult = useRef(() => {})
  consumeResult.current = () => {
    const result = savedResults.get(key)
    if (!result) return
    savedResults.delete(key)
    if (result.error) {
      setError(result.error)
      return
    }
    dirty.current.clear()
    syncStored()
    let cleared = false
    for (const name of result.clear) {
      const field = ref.current?.elements.namedItem(name)
      if (
        (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) &&
        field.value
      ) {
        field.value = ''
        cleared = true
      }
    }
    if (cleared) persistDraft()
    if (result.id !== undefined && selectionRef.current && !fill(result.id, {}))
      waiting.current = { id: result.id, draft: {} }
  }
  useEffect(() => {
    const listener = (changed: string) => {
      if (changed === key) consumeResult.current()
    }
    resultListeners.add(listener)
    return () => {
      resultListeners.delete(listener)
    }
  }, [key])
  useEffect(() => {
    if (waiting.current && fill(waiting.current.id, waiting.current.draft)) waiting.current = null
    for (const [name, value] of Object.entries(pendingSelects.current)) {
      const field = ref.current?.elements.namedItem(name)
      if (
        field instanceof HTMLSelectElement &&
        Array.from(field.options).some((option) => option.value === value)
      ) {
        field.value = value
        delete pendingSelects.current[name]
      }
    }
    // The record being edited was removed by another form (e.g. its contact was completed): start a new record rather than save stale fields.
    const current = selectionRef.current
    if (
      !waiting.current &&
      current &&
      selected.current &&
      !current.values(selected.current) &&
      (current.loaded?.() ?? true)
    ) {
      fill('', {})
      persistDraft()
    }
    // The selected record changed through another save: untouched fields follow it. Hidden baselines (conflict checks) only move while nothing is being edited.
    const latest = !waiting.current && current ? current.values(selected.current) : undefined
    if (latest && JSON.stringify(latest) !== synced.current) {
      synced.current = JSON.stringify(latest)
      const editing = Array.from(dirty.current).some((name) => name !== current!.field)
      for (const [name, value] of Object.entries(latest)) {
        const field = ref.current?.elements.namedItem(name)
        if (isField(field) && !dirty.current.has(name) && !(field.type === 'hidden' && editing))
          field.value = value
      }
      const locked = current!.locked?.(selected.current) ?? []
      for (const element of Array.from(ref.current?.elements ?? []))
        if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)
          element.readOnly = locked.includes(element.name)
    }
  })
  // Changed fields plus the selected record; hidden baselines (conflict checks) travel with any edit so a restored draft is still checked against what it was based on.
  function draftValues() {
    const editing = Array.from(dirty.current).some((name) => name !== selection?.field)
    return {
      ...Object.fromEntries(
        Array.from(new FormData(ref.current!)).filter(([name]) => {
          const field = ref.current!.elements.namedItem(name)
          return (
            dirty.current.has(name) ||
            name === selection?.field ||
            (editing && field instanceof HTMLInputElement && field.type === 'hidden')
          )
        }),
      ),
      ...pendingSelects.current,
    }
  }
  function persistDraft() {
    try {
      // A draft holds only what the user changed (plus the selected record), so untouched fields keep following the stored data.
      // While the record is still loading the fields are not filled yet, so the draft is the restored draft plus what was typed since.
      const values =
        waiting.current && selection
          ? { ...waiting.current.draft, [selection.field]: waiting.current.id }
          : draftValues()
      sessionStorage.setItem(key, JSON.stringify(values))
      setDraftError(false)
    } catch {
      setDraftError(true)
      setError('임시 저장에 실패했습니다. 창을 닫기 전에 저장해 주세요.')
    }
  }
  return (
    <details data-operation-title={title} className={styles.detailSection}>
      <summary className={styles.operationSummary}>
        {title}
        <ChevronDownIcon aria-hidden="true" />
      </summary>
      <form
        ref={ref}
        className={styles.feedbackForm}
        aria-label={title}
        data-draft-error={draftError || undefined}
        aria-busy={pending}
        onChange={(event) => {
          setSaved(false)
          if (selection && isField(event.target) && event.target.name === selection.field) {
            waiting.current = null
            dirty.current.clear()
            fill(event.target.value, {})
          } else if (waiting.current && isField(event.target))
            waiting.current.draft = {
              ...waiting.current.draft,
              [event.target.name]: event.target.value,
            }
          if (isField(event.target)) {
            dirty.current.add(event.target.name)
            delete pendingSelects.current[event.target.name]
          }
          persistDraft()
        }}
        onSubmit={async (event) => {
          event.preventDefault()
          const formElement = event.currentTarget
          setError('')
          setSaved(false)
          if (waiting.current || Object.keys(pendingSelects.current).length) {
            setError('편집할 대상을 불러온 뒤 저장해 주세요.')
            return
          }
          try {
            const operation = build(new FormData(event.currentTarget))
            const problem = await save(operation)
            // A form reopened while the save was in flight shows the failure too; its restored draft stays for the retry.
            if (problem) {
              setError(problem)
              publishResult(key, { clear: [], error: problem })
            } else {
              for (const name of clearAfterSave) {
                const field = formElement.elements.namedItem(name)
                if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)
                  field.value = ''
              }
              // Only this form's own draft key changes: a late response never touches another applicant's or form's fields.
              const savedId = selection?.savedId?.(operation)
              publishResult(key, { id: savedId, clear: clearAfterSave })
              dirty.current.clear()
              try {
                if (savedId && selection)
                  sessionStorage.setItem(key, JSON.stringify({ [selection.field]: savedId }))
                else sessionStorage.removeItem(key)
              } catch {
                setError('저장은 됐지만 작성 중이던 초안을 지우지 못했습니다.')
              }
              setDraftError(false)
              setSaved(true)
            }
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : '입력을 확인해 주세요.')
          }
        }}
      >
        <fieldset disabled={pending}>{children}</fieldset>
        <small>작성 중인 내용은 자동 저장됩니다.</small>
        {error && <p role="alert">{error}</p>}
        {saved && <p role="status">저장했습니다.</p>}
        <Button disabled={pending} type="submit">
          {pending ? '저장 중' : `${title} 저장`}
        </Button>
      </form>
    </details>
  )
}
const text = (data: FormData, key: string) => String(data.get(key) ?? '')

export function ApplicantOperations({
  applicant,
  actor,
  pending,
  save,
  positions,
  today,
  sections,
  othersOpen: othersOpenProp,
  children,
}: {
  today?: string
  /** What the detail panel shows in each section, ahead of that section's forms. */
  sections?: Partial<Record<OperationSection, ReactNode>>
  /** The detail panel has the "다른 작업" toggle in its header, so it owns this state. */
  othersOpen?: boolean
  /** The detail panel places the forms and the stored records itself; without it everything renders in one run. */
  children?: (forms: ReactNode, records: ReactNode, hasOthers: boolean) => ReactNode
  positions: Position[]
  applicant: Applicant
  actor: ApplicantOwner
  pending: boolean
  save: (operation: ApplicantOperation, actor: ApplicantOwner) => Promise<string | null>
}) {
  const [ownOthersOpen, setOthersOpen] = useState(false)
  const othersOpen = othersOpenProp ?? ownOthersOpen
  const primaryTitles = getPrimaryOperationTitles(applicant, getApplicantWork(applicant, today))
  const primaryItems: Record<OperationSection, ReactNode[]> = {
    info: [],
    evaluation: [],
    schedule: [],
    record: [],
  }
  const otherItems: ReactNode[] = []
  // The panel writes a contact where it lists the stored ones: in its collapsed records.
  const contactInRecords = Boolean(children)
  let contactForm: ReactNode = null
  // scope separates remounts and drafts when the same form edits a different record (e.g. another position's assignment).
  const form = (
    title: string,
    build: (data: FormData) => ApplicantOperation,
    children: ReactNode,
    scope?: string,
    selection?: RecordSelection<ApplicantOperation>,
    stored?: Record<string, string>,
  ) => {
    const primary = primaryTitles.has(title)
    const item = (
      <div
        key={`${title}:${scope ?? ''}`}
        data-operation-group={primary ? undefined : 'other'}
        hidden={!primary && !othersOpen}
      >
        <OperationForm
          clearAfterSave={title === '담당 업무 편집' ? ['note'] : undefined}
          id={scope ? `${applicant.id}:${scope}` : applicant.id}
          title={title}
          pending={pending}
          build={build}
          save={(operation) => save(operation, actor)}
          selection={selection}
          stored={stored}
        >
          {children}
        </OperationForm>
      </div>
    )
    // Same-parent keys let a form move between the sections and the other group without remounting its draft.
    if (!primary) otherItems.push(item)
    else if (contactInRecords && title === '연락 기록') contactForm = item
    else primaryItems[getOperationSection(title)].push(item)
    return null
  }
  const client = useQueryClient()
  // Read from the Query cache so a save's result is visible before this component re-renders.
  const latest = () =>
    client.getQueryData<Applicant[]>(applicantsQueryKey)?.find(({ id }) => id === applicant.id) ??
    applicant
  const contactSelection: RecordSelection<ApplicantOperation> = {
    field: 'id',
    values: (id) => {
      if (!id)
        return {
          channel: '',
          content: '',
          date: '',
          status: 'PLANNED',
          reply: '',
          followUpDate: '',
          base: '',
        }
      const contact = latest().contacts?.find((item) => item.id === id)
      return (
        contact && {
          channel: contact.channel,
          content: contact.content,
          date: contact.date,
          status: contact.status,
          reply: contact.reply,
          followUpDate: contact.followUpDate ?? '',
          base: contactVersion(contact),
        }
      )
    },
    savedId: (operation) =>
      operation.kind === 'contact' ? (operation.id ?? latest().contacts?.at(-1)?.id) : undefined,
  }
  const evaluationSelection: RecordSelection<ApplicantOperation> = {
    field: 'evaluationId',
    initial: () => latest().evaluations?.[0]?.id ?? '',
    values: (id) => {
      if (!id) return { reviewer: actor, dueDate: '' }
      const evaluation = latest().evaluations?.find((item) => item.id === id)
      return evaluation && { reviewer: evaluation.reviewer, dueDate: evaluation.dueDate }
    },
    savedId: (operation) =>
      operation.kind === 'evaluation-plan' ? operation.evaluationId : undefined,
  }
  const taskSelection: RecordSelection<ApplicantOperation> = {
    field: 'id',
    values: (id) => {
      if (!id) return { label: '', dueDate: '', done: 'false', base: '' }
      const task = latest().followUps?.find((item) => item.id === id)
      // A contact-linked task carries its contact's baseline, so a completion chosen before the contact changed is rejected.
      const contact = latest().contacts?.find((item) => item.id === id)
      return (
        task && {
          label: task.label,
          dueDate: task.dueDate,
          done: String(task.done),
          base: contact ? contactVersion(contact) : '',
        }
      )
    },
    // Completing a contact-linked task can remove it; the form then returns to a new task instead of waiting for it.
    savedId: (operation) =>
      operation.kind !== 'task'
        ? undefined
        : !operation.id
          ? latest().followUps?.at(-1)?.id
          : latest().followUps?.some(({ id }) => id === operation.id)
            ? operation.id
            : '',
    // Dates of contact-linked tasks belong to the contact record.
    locked: (id) => (latest().contacts?.some((contact) => contact.id === id) ? ['dueDate'] : []),
  }
  const {
    assignment,
    task: assignmentTask,
    id: assignmentId,
    label: assignmentLabel,
  } = getAssignmentStatus(applicant, positions) ?? {}
  // The form() calls only register their form; what this fragment renders is the stored records.
  const records = (
    <>
      {form(
        '포지션 배정 변경',
        (data) => ({
          kind: 'transfer',
          positionId: text(data, 'positionId'),
          reason: text(data, 'reason'),
        }),
        <>
          <label>
            배정 포지션
            <NativeSelect name="positionId" required defaultValue={applicant.positionId}>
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
            배정 변경 사유
            <Input name="reason" required />
          </label>
        </>,
        undefined,
        undefined,
        { positionId: applicant.positionId ?? '' },
      )}
      {form(
        '지원 정보 편집',
        (data) => ({
          kind: 'profile',
          name: text(data, 'name'),
          email: text(data, 'email'),
          phone: text(data, 'phone'),
          resumeUrl: text(data, 'resumeUrl'),
          portfolioUrl: text(data, 'portfolioUrl'),
          source: text(data, 'source'),
        }),
        <>
          <label>
            이름
            <Input name="name" required defaultValue={applicant.name} />
          </label>
          <label>
            이메일
            <Input name="email" type="email" required defaultValue={applicant.email} />
          </label>
          <label>
            연락처
            <Input name="phone" required defaultValue={applicant.phone} />
          </label>
          <label>
            접수 경로
            <Input name="source" required defaultValue={applicant.source ?? '기존 접수'} />
          </label>
          <label>
            이력서 링크
            <Input name="resumeUrl" type="url" defaultValue={applicant.resumeUrl} />
          </label>
          <label>
            포트폴리오 링크
            <Input name="portfolioUrl" type="url" defaultValue={applicant.portfolioUrl} />
          </label>
        </>,
        undefined,
        undefined,
        {
          name: applicant.name,
          email: applicant.email,
          phone: applicant.phone,
          source: applicant.source ?? '기존 접수',
          resumeUrl: applicant.resumeUrl ?? '',
          portfolioUrl: applicant.portfolioUrl ?? '',
        },
      )}
      {form(
        '담당 업무 편집',
        (data) => ({
          kind: 'work',
          owner: text(data, 'owner') as ApplicantOwner,
          dueDate: text(data, 'dueDate'),
          nextAction: text(data, 'nextAction'),
          note: text(data, 'note'),
        }),
        <>
          <label>
            담당자
            <NativeSelect name="owner" defaultValue={applicant.owner ?? actor}>
              {APPLICANT_OWNERS.map((owner) => (
                <NativeSelectOption key={owner}>{owner}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label>
            업무 기한
            <Input name="dueDate" type="date" defaultValue={applicant.dueDate} />
          </label>
          <label>
            다음 할 일
            <Input name="nextAction" defaultValue={applicant.nextAction} />
          </label>
          <label>
            새 메모
            <textarea name="note" />
          </label>
        </>,
        undefined,
        undefined,
        {
          owner: applicant.owner ?? actor,
          dueDate: applicant.dueDate ?? '',
          nextAction: applicant.nextAction ?? '',
        },
      )}
      {form(
        '면접 일정 관리',
        (data) => ({
          kind: 'schedule',
          schedule: {
            date: text(data, 'date'),
            startTime: text(data, 'startTime'),
            endTime: text(data, 'endTime'),
            format: text(data, 'format') as 'VIDEO' | 'ONSITE',
            interviewer: text(data, 'interviewer'),
            status: text(data, 'status') as NonNullable<Applicant['schedule']>['status'],
            round: Number(text(data, 'round')),
          },
        }),
        <>
          <label>
            면접 날짜
            <Input name="date" type="date" required defaultValue={applicant.schedule?.date} />
          </label>
          <label>
            시작 시간
            <Input
              name="startTime"
              type="time"
              required
              defaultValue={applicant.schedule?.startTime ?? '10:00'}
            />
          </label>
          <label>
            종료 시간
            <Input
              name="endTime"
              type="time"
              required
              defaultValue={applicant.schedule?.endTime ?? '11:00'}
            />
          </label>
          <label>
            면접 형식
            <NativeSelect name="format" defaultValue={applicant.schedule?.format ?? 'VIDEO'}>
              <NativeSelectOption value="VIDEO">화상</NativeSelectOption>
              <NativeSelectOption value="ONSITE">대면</NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            면접관
            <Input
              name="interviewer"
              required
              defaultValue={applicant.schedule?.interviewer ?? actor}
            />
          </label>
          <label>
            면접 회차
            <Input
              name="round"
              type="number"
              min="1"
              max="20"
              required
              defaultValue={applicant.schedule?.round ?? 1}
            />
          </label>
          <label>
            면접 상태
            <NativeSelect name="status" defaultValue={applicant.schedule?.status ?? 'PLANNED'}>
              {Object.entries(SCHEDULE_STATUS_LABELS).map(([value, label]) => (
                <NativeSelectOption key={value} value={value}>
                  {label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        </>,
        undefined,
        undefined,
        {
          date: applicant.schedule?.date ?? '',
          startTime: applicant.schedule?.startTime ?? '10:00',
          endTime: applicant.schedule?.endTime ?? '11:00',
          format: applicant.schedule?.format ?? 'VIDEO',
          interviewer: applicant.schedule?.interviewer ?? actor,
          round: String(applicant.schedule?.round ?? 1),
          status: applicant.schedule?.status ?? 'PLANNED',
        },
      )}
      {form(
        '평가 계획·재평가',
        (data) => ({
          kind: 'evaluation-plan',
          evaluationId: text(data, 'evaluationId'),
          reviewer: text(data, 'reviewer') as ApplicantOwner,
          dueDate: text(data, 'dueDate'),
          reassess: text(data, 'reassess') === 'true',
          reason: text(data, 'reason'),
        }),
        <>
          <label>
            대상 평가
            <NativeSelect name="evaluationId" required>
              {applicant.evaluations?.map((evaluation) => (
                <NativeSelectOption key={evaluation.id} value={evaluation.id}>
                  {EVALUATION_TYPE_LABELS[evaluation.type]} · {evaluation.round ?? 1}회차 ·{' '}
                  {EVALUATION_STATUS_LABELS[evaluation.status]} · {evaluation.id}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label>
            계획 평가자
            <NativeSelect name="reviewer">
              {APPLICANT_OWNERS.map((owner) => (
                <NativeSelectOption key={owner}>{owner}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label>
            평가 기한
            <Input name="dueDate" type="date" required />
          </label>
          <label>
            평가 계획 작업
            <NativeSelect name="reassess">
              <NativeSelectOption value="false">대기 평가 기한·담당 변경</NativeSelectOption>
              <NativeSelectOption value="true">
                제출된 평가를 보존하고 재평가 등록
              </NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            평가 계획 사유
            <Input name="reason" required />
          </label>
        </>,
        undefined,
        evaluationSelection,
      )}
      {form(
        '연락 기록',
        (data) => ({
          kind: 'contact',
          id: text(data, 'id') || undefined,
          base: text(data, 'id') ? text(data, 'base') : undefined,
          channel: text(data, 'channel'),
          content: text(data, 'content'),
          date: text(data, 'date'),
          status: text(data, 'status') as 'PLANNED' | 'DONE',
          reply: text(data, 'reply'),
          followUpDate: text(data, 'followUpDate'),
        }),
        <>
          <label>
            편집할 연락
            <NativeSelect name="id">
              <NativeSelectOption value="">새 연락</NativeSelectOption>
              {applicant.contacts?.map((contact) => (
                <NativeSelectOption key={contact.id} value={contact.id}>
                  {formatWorkspaceDate(contact.date)} · {contact.content}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label>
            연락 채널
            <Input name="channel" required placeholder="이메일 / 전화 / 문자" />
          </label>
          <label>
            연락 날짜
            <Input name="date" type="date" required />
          </label>
          <label>
            연락 내용
            <textarea name="content" required />
          </label>
          <label>
            실행 여부
            <NativeSelect name="status">
              <NativeSelectOption value="PLANNED">연락 예정</NativeSelectOption>
              <NativeSelectOption value="DONE">연락 완료</NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            응답
            <textarea name="reply" />
          </label>
          <label>
            재연락 기한
            <Input name="followUpDate" type="date" />
          </label>
          <input type="hidden" name="base" />
        </>,
        undefined,
        contactSelection,
      )}
      {applicant.contacts?.map((contact) => (
        <p key={contact.id}>
          {formatWorkspaceDate(contact.date)} · {contact.channel} ·{' '}
          {contact.status === 'DONE' ? '실행 완료' : '예정'} · {contact.content} · 응답{' '}
          {contact.reply || '대기'}
        </p>
      ))}
      {form(
        '오퍼 관리',
        (data) => ({
          kind: 'offer',
          conditions: text(data, 'conditions'),
          proposedAt: text(data, 'proposedAt'),
          responseDueDate: text(data, 'responseDueDate'),
          status: text(data, 'status') as NonNullable<Applicant['offer']>['status'],
          reason: text(data, 'reason'),
        }),
        <>
          <label>
            오퍼 조건
            <textarea name="conditions" required defaultValue={applicant.offer?.conditions} />
          </label>
          <label>
            제안 날짜
            <Input
              name="proposedAt"
              type="date"
              required
              defaultValue={applicant.offer?.proposedAt}
            />
          </label>
          <label>
            응답 기한
            <Input
              name="responseDueDate"
              type="date"
              required
              defaultValue={applicant.offer?.responseDueDate}
            />
          </label>
          <label>
            오퍼 상태
            <NativeSelect name="status" defaultValue={applicant.offer?.status ?? 'DRAFT'}>
              <NativeSelectOption value="DRAFT">작성 중</NativeSelectOption>
              <NativeSelectOption value="SENT">제안 완료</NativeSelectOption>
              <NativeSelectOption value="ACCEPTED">지원자 수락</NativeSelectOption>
              <NativeSelectOption value="DECLINED">지원자 거절</NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            변경·거절 사유
            <Input name="reason" defaultValue={applicant.offer?.reason} />
          </label>
        </>,
        undefined,
        undefined,
        {
          conditions: applicant.offer?.conditions ?? '',
          proposedAt: applicant.offer?.proposedAt ?? '',
          responseDueDate: applicant.offer?.responseDueDate ?? '',
          status: applicant.offer?.status ?? 'DRAFT',
          reason: applicant.offer?.reason ?? '',
        },
      )}
      {applicant.offer && (
        <p>
          {applicant.offer.active === false ? '종료된 오퍼 이력' : '오퍼'}:{' '}
          {applicant.offer.conditions} · {OFFER_STATUS_LABELS[applicant.offer.status]} · 응답 기한{' '}
          {applicant.offer.responseDueDate}
        </p>
      )}
      {applicant.offer?.history?.map((offer, index) => (
        <p key={index}>
          이전 오퍼: {offer.conditions} ·{' '}
          {OFFER_STATUS_LABELS[offer.status as keyof typeof OFFER_STATUS_LABELS] ?? offer.status} ·{' '}
          {offer.reason}
        </p>
      ))}
      {form(
        '지원 상태 관리',
        (data) => ({
          kind: 'lifecycle',
          status: text(data, 'status') as NonNullable<Applicant['lifecycle']>,
          reason: text(data, 'reason'),
        }),
        <>
          <p>
            철회·거절 후 재개해도 이전 오퍼와 입사 계획은 종료 기록으로 남습니다. 새 오퍼 수락과
            입사 계획을 저장해 주세요. 실제 입사 후에는 지원 상태·단계와 실제 입사일을 변경할 수
            없습니다.
          </p>
          <label>
            지원 상태
            <NativeSelect name="status" defaultValue={applicant.lifecycle ?? 'ACTIVE'}>
              <NativeSelectOption value="ACTIVE">진행·재개</NativeSelectOption>
              <NativeSelectOption value="ON_HOLD">보류</NativeSelectOption>
              <NativeSelectOption value="WITHDRAWN">철회</NativeSelectOption>
              <NativeSelectOption value="OFFER_DECLINED">오퍼 거절 종료</NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            상태 변경 사유
            <Input name="reason" required />
          </label>
        </>,
        undefined,
        undefined,
        { status: applicant.lifecycle ?? 'ACTIVE' },
      )}
      {form(
        '입사 관리',
        (data) => ({
          kind: 'employment',
          plannedStartDate: text(data, 'plannedStartDate'),
          actualStartDate: text(data, 'actualStartDate'),
        }),
        <>
          <p>
            회사 최종 합격({applicant.stage === 'HIRED' ? '완료' : '미완료'}) · 오퍼 수락(
            {applicant.offer?.status === 'ACCEPTED' ? '완료' : '미완료'})
          </p>
          <label>
            입사 예정일
            <Input
              name="plannedStartDate"
              type="date"
              required
              defaultValue={applicant.employment?.plannedStartDate}
            />
          </label>
          <label>
            실제 입사일
            <Input
              name="actualStartDate"
              type="date"
              defaultValue={applicant.employment?.actualStartDate}
            />
          </label>
        </>,
        undefined,
        undefined,
        {
          plannedStartDate: applicant.employment?.plannedStartDate ?? '',
          actualStartDate: applicant.employment?.actualStartDate ?? '',
        },
      )}
      {applicant.employment && (
        <p>
          {applicant.employment.active === false ? '종료된 입사 계획' : '입사 예정'}{' '}
          {formatWorkspaceDate(applicant.employment.plannedStartDate)} · 실제{' '}
          {applicant.employment.actualStartDate
            ? formatWorkspaceDate(applicant.employment.actualStartDate)
            : '미입사'}
        </p>
      )}
      {applicant.employment?.history?.map((record, index) => (
        <p key={index}>
          이전 입사 계획 {formatWorkspaceDate(record.plannedStartDate)} · 실제{' '}
          {record.actualStartDate ? formatWorkspaceDate(record.actualStartDate) : '미입사'}
        </p>
      ))}
      {assignment &&
        form(
          '과제 관리',
          (data) => ({
            kind: 'assignment',
            assignment: text(data, 'assignment'),
            dueDate: text(data, 'dueDate'),
            submitted: text(data, 'submitted') === 'true',
          }),
          <>
            <p>
              과제: {assignment} · {assignmentTask?.done ? '제출 확인' : '제출 미확인'}
            </p>
            <label>
              과제 제출 기한
              <Input name="dueDate" type="date" required defaultValue={assignmentTask?.dueDate} />
            </label>
            <label>
              제출 여부
              <NativeSelect name="submitted" defaultValue={String(assignmentTask?.done ?? false)}>
                <NativeSelectOption value="false">안내·제출 대기</NativeSelectOption>
                <NativeSelectOption value="true">제출 확인</NativeSelectOption>
              </NativeSelect>
            </label>
            <input type="hidden" name="assignment" value={assignment} />
          </>,
          `${assignmentId}:${assignmentLabel}`,
          undefined,
          {
            dueDate: assignmentTask?.dueDate ?? '',
            submitted: String(assignmentTask?.done ?? false),
          },
        )}
      {form(
        '후속 업무 관리',
        (data) => ({
          kind: 'task',
          id: text(data, 'id') || undefined,
          base: text(data, 'base') || undefined,
          label: text(data, 'label'),
          dueDate: text(data, 'dueDate'),
          done: text(data, 'done') === 'true',
        }),
        <>
          <label>
            편집할 업무
            <NativeSelect name="id">
              <NativeSelectOption value="">새 업무</NativeSelectOption>
              {applicant.followUps
                ?.filter(({ id }) => !id.startsWith('assignment-'))
                .map((task) => (
                  <NativeSelectOption key={task.id} value={task.id}>
                    {task.label} · {task.done ? '완료' : '대기'}
                  </NativeSelectOption>
                ))}
            </NativeSelect>
          </label>
          <label>
            후속 업무
            <Input name="label" required />
          </label>
          <label>
            후속 업무 기한
            <Input name="dueDate" type="date" required />
          </label>
          <small>연락에서 만든 업무의 날짜는 '연락 기록'에서 바꿉니다.</small>
          <label>
            완료 상태
            <NativeSelect name="done">
              <NativeSelectOption value="false">대기</NativeSelectOption>
              <NativeSelectOption value="true">완료</NativeSelectOption>
            </NativeSelect>
          </label>
          <input type="hidden" name="base" />
        </>,
        undefined,
        taskSelection,
      )}
      {applicant.followUps?.map((task) => (
        <p key={task.id}>
          {task.label} · {formatWorkspaceDate(task.dueDate)} ·{' '}
          {task.active === false ? '종료된 업무 이력' : task.done ? '완료' : '대기'}
        </p>
      ))}
      {form(
        '보관·복원',
        (data) => ({
          kind: 'archive',
          archived: text(data, 'archived') === 'true',
          talentPool: text(data, 'talentPool') === 'true',
          reconnectDate: text(data, 'reconnectDate'),
          reason: text(data, 'reason'),
        }),
        <>
          <label>
            기록 보관
            <NativeSelect name="archived" defaultValue={applicant.archivedAt ? 'true' : 'false'}>
              <NativeSelectOption value="false">활성 목록으로 복원</NativeSelectOption>
              <NativeSelectOption value="true">종료 기록 보관</NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            인재풀
            <NativeSelect name="talentPool" defaultValue={applicant.talentPool ? 'true' : 'false'}>
              <NativeSelectOption value="false">미등록</NativeSelectOption>
              <NativeSelectOption value="true">인재풀 등록</NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            재연락 예정일
            <Input name="reconnectDate" type="date" defaultValue={applicant.reconnectDate} />
          </label>
          <label>
            보관·복원 사유
            <Input name="reason" required />
          </label>
        </>,
        undefined,
        undefined,
        {
          archived: applicant.archivedAt ? 'true' : 'false',
          talentPool: applicant.talentPool ? 'true' : 'false',
          reconnectDate: applicant.reconnectDate ?? '',
        },
      )}
      {form(
        '지원 건 삭제',
        (data) => ({
          kind: 'delete',
          confirmation: text(data, 'confirmation'),
          reason: text(data, 'reason'),
        }),
        <>
          <p>
            보관된 지원 건 {applicant.id}와 그 연락·평가 기록을 영구 삭제합니다. 다른 지원 건은
            남습니다.
          </p>
          <label>
            삭제할 지원 건 ID 확인
            <Input name="confirmation" required />
          </label>
          <label>
            삭제 사유
            <Input name="reason" required />
          </label>
        </>,
      )}
    </>
  )
  // One array, so a form keeps its draft when a save moves it between the stage's forms and the other ones.
  if (children)
    return children(
      [
        <Fragment key="evaluation">{sections?.evaluation}</Fragment>,
        ...primaryItems.evaluation,
        <Fragment key="schedule">{sections?.schedule}</Fragment>,
        ...primaryItems.schedule,
        ...primaryItems.info,
        ...primaryItems.record,
        ...otherItems,
      ],
      <>
        {records}
        {contactForm}
      </>,
      otherItems.length > 0,
    )
  return (
    <>
      {[
        <Fragment key="info">{sections?.info}</Fragment>,
        ...primaryItems.info,
        <Fragment key="evaluation">{sections?.evaluation}</Fragment>,
        ...primaryItems.evaluation,
        <Fragment key="schedule">{sections?.schedule}</Fragment>,
        ...primaryItems.schedule,
        <Fragment key="record">{sections?.record}</Fragment>,
        <Fragment key="records">{records}</Fragment>,
        ...primaryItems.record,
        otherItems.length > 0 && (
          <Button
            key="others-toggle"
            type="button"
            variant="ghost"
            className="-ml-2.5 justify-self-start"
            aria-expanded={othersOpen}
            data-others-toggle
            onClick={() => setOthersOpen(!othersOpen)}
          >
            다른 작업
            <ChevronDownIcon aria-hidden="true" className={othersOpen ? 'rotate-180' : undefined} />
          </Button>
        ),
        ...otherItems,
      ]}
    </>
  )
}
