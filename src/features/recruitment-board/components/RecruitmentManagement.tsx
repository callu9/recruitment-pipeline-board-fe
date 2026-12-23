import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { useSyncExternalStore } from 'react'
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
import { OperationForm, type RecordSelection } from './ApplicantOperations'
import { getLocalDateString } from '../model/stages'
import { personKey } from '../model/operations'
import styles from '../../../App.module.css'

const text = (data: FormData, key: string) => String(data.get(key) ?? '')
// Saves outlive this component: leaving the positions tab unmounts the form while its request is still in flight.
const saving = new Set<string>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
// The ID the last position save returned; read right after the save, even if the form was unmounted meanwhile.
const lastSavedPosition: { id?: string } = {}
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
const setSaving = (endpoint: string, value: boolean) => {
  if (value) saving.add(endpoint)
  else saving.delete(endpoint)
  listeners.forEach((listener) => listener())
}
export function RecruitmentManagement({
  positions,
  applicants,
  actor,
  mode,
}: {
  positions: Position[]
  applicants: Applicant[]
  actor: ApplicantOwner
  mode: 'intake' | 'positions'
}) {
  const client = useQueryClient()
  const pending = useSyncExternalStore(subscribe, () =>
    saving.has(mode === 'positions' ? 'positions' : 'applicants'),
  )
  const positionSelection: RecordSelection<Position> = {
    field: 'id',
    values: (id) => {
      const defaults: Partial<Position> = {
        role: APPLICANT_ROLES[0],
        requiredCount: 1,
        deadline: getLocalDateString(),
        status: 'OPEN',
        requiredInterviewRounds: 1,
      }
      // Older stored positions lack optional fields such as requiredInterviewRounds; they edit with the same defaults as a new one.
      const position = id
        ? (client.getQueryData<Position[]>(positionsQueryKey) ?? positions).find(
            (item) => item.id === id,
          )
        : defaults
      return (
        position && {
          ...Object.fromEntries(
            POSITION_FIELDS.map((name) => [name, String(position[name] ?? defaults[name] ?? '')]),
          ),
          // One requirement per line.
          must: (position.requirements?.must ?? []).join('\n'),
          nice: (position.requirements?.nice ?? []).join('\n'),
        }
      )
    },
    savedId: () => lastSavedPosition.id,
    loaded: () => client.getQueryData(positionsQueryKey) !== undefined || positions.length > 0,
  }
  async function post(endpoint: 'applicants' | 'positions', body: unknown) {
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
      if (endpoint === 'positions') lastSavedPosition.id = result.id
      return null
    } catch (cause) {
      return cause instanceof Error ? cause.message : '저장하지 못했습니다. 다시 시도해 주세요.'
    } finally {
      setSaving(endpoint, false)
    }
  }
  if (mode === 'positions')
    return (
      <section className={styles.management} aria-label="포지션 관리">
        <OperationForm
          id="position"
          title="포지션 개설·수정"
          pending={pending}
          selection={positionSelection}
          save={(position: Position) => post('positions', position)}
          build={(data): Position => ({
            id: text(data, 'id'),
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
          <label>
            편집할 포지션
            <NativeSelect name="id">
              <NativeSelectOption value="">새 포지션</NativeSelectOption>
              {positions.map((position) => (
                <NativeSelectOption key={position.id} value={position.id}>
                  {position.title}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label>
            포지션명
            <Input name="title" required />
          </label>
          <label>
            직무
            <NativeSelect name="role">
              {APPLICANT_ROLES.map((role) => (
                <NativeSelectOption key={role}>{role}</NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label>
            부서
            <Input name="department" required />
          </label>
          <label>
            목표 인원
            <Input name="requiredCount" type="number" min="1" required defaultValue="1" />
          </label>
          <label>
            모집 기한
            <Input name="deadline" type="date" required defaultValue={getLocalDateString()} />
          </label>
          <label>
            모집 상태
            <NativeSelect name="status">
              <NativeSelectOption value="OPEN">채용 중</NativeSelectOption>
              <NativeSelectOption value="PAUSED">모집 중단</NativeSelectOption>
              <NativeSelectOption value="CLOSED">모집 마감</NativeSelectOption>
            </NativeSelect>
          </label>
          <label>
            JD
            <textarea name="description" />
          </label>
          <label>
            필수 요건
            <textarea name="must" />
          </label>
          <label>
            우대 요건
            <textarea name="nice" />
          </label>
          <label>
            과제 (입력 시 면접 진행 전 제출 확인)
            <textarea name="assignment" />
          </label>
          <label>
            필요 면접 회차
            <Input
              name="requiredInterviewRounds"
              type="number"
              min="1"
              max="20"
              defaultValue="1"
              required
            />
          </label>
          <p>
            모집 중단·마감은 신규 접수를 막습니다. 기존 지원자의 전형은 계속 진행하며 지원자별
            보류·철회는 상세에서 처리합니다.
          </p>
        </OperationForm>
      </section>
    )
  return (
    <section className={styles.management} aria-label="지원 접수 관리">
      <OperationForm
        id="intake"
        title="지원 접수"
        pending={pending}
        save={(inputs: ApplicantIntake[]) => post('applicants', { inputs, actor })}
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
                {applicant.name} · {applicant.email} · {applicant.id} · {personKey(applicant)}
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
        save={(inputs: ApplicantIntake[]) => post('applicants', { inputs, actor })}
        build={(data) => JSON.parse(text(data, 'json')) as ApplicantIntake[]}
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
