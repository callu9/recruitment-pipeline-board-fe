import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { createPortal } from 'react-dom'
import styles from '../../../App.module.css'
import {
  EVALUATION_RESULTS,
  EVALUATION_RESULT_LABELS,
  VERDICTS,
  VERDICT_LABELS,
  type ApplicantEvaluation,
  type EvaluationResult,
  type SubmitApplicantFeedbackRequest,
  type Verdict,
} from '../model/applicant.types'
import type { LatestJudgement } from '../model/applicantSelectors'
import { feedbackDraftKey } from '../model/operations'
import { EVALUATION_STEP_LABELS, stageLabelForEvaluation } from '../model/viewLabels'

interface Values {
  rows: Record<string, { verdict?: Verdict; note?: string }>
  result?: EvaluationResult
  nextCheck: string
  correctionReason: string
}

// lucide has no bare question mark; this is the one of the approved mock.
const QuestionIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8M12 17h.01" />
  </svg>
)
const VERDICT_ICONS = { MET: CheckIcon, UNMET: XIcon, UNKNOWN: QuestionIcon }

/** The evaluation of one stage: a verdict and its ground for every requirement, then the result. A requirement left unchosen is saved as 미확인. */
export function FeedbackForm({
  evaluation,
  requirements,
  latest,
  footSlot,
  onEdit,
  onCancel,
  unavailable = false,
  onRetry,
  isPending,
  error,
  onSubmit,
}: {
  /** The panel's foot, where the result and the save go. Null while the foot is the move row: the rows stay and the result waits. */
  footSlot: Element | null
  /** A change of any value: the foot comes back to the evaluation. */
  onEdit: () => void
  /** A correction can be left unsaved: 취소 comes first in the foot. A first evaluation has none. */
  onCancel?: () => void
  evaluation: ApplicantEvaluation
  requirements: { must: string[]; nice: string[] }
  /** The newest verdict on each requirement: it fills the row and names the step it came from. */
  latest: Record<string, LatestJudgement>
  /** The position did not load, so its requirements are unknown rather than none. */
  unavailable?: boolean
  onRetry?: () => void
  isPending: boolean
  error?: string
  onSubmit: (values: Omit<SubmitApplicantFeedbackRequest, 'reviewer' | 'actor'>) => void
}) {
  const formId = useId()
  const draftKey = feedbackDraftKey(evaluation.id)
  const names = [...requirements.must, ...requirements.nice]
  const [values, setValues] = useState<Values>(() => {
    let draft: Partial<Values> | null = null
    try {
      draft = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null') as Partial<Values> | null
    } catch {
      // An unreadable draft is dropped; the stored values fill the form.
    }
    // A submitted evaluation is corrected from its own values; a new one starts from the newest verdicts.
    const stored = [...Object.values(latest), ...(evaluation.judgements ?? [])]
    return {
      rows: {
        ...Object.fromEntries(
          stored.map(({ requirement, verdict, note }) => [requirement, { verdict, note }]),
        ),
        ...draft?.rows,
      },
      result: draft?.result ?? evaluation.result,
      nextCheck: draft?.nextCheck ?? evaluation.nextCheck ?? '',
      correctionReason: draft?.correctionReason ?? '',
    }
  })
  const [draftError, setDraftError] = useState(false)
  const { rows, result, nextCheck, correctionReason } = values

  function change(patch: Partial<Values>) {
    const next = { ...values, ...patch }
    setValues(next)
    onEdit()
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(next))
      setDraftError(false)
    } catch {
      setDraftError(true)
    }
  }
  const row = (name: string) => (
    <div className={`${styles.rq} ${styles.rqEdit}`} role="radiogroup" aria-label={name} key={name}>
      <span>
        {name}
        {latest[name] && <small>{EVALUATION_STEP_LABELS[latest[name].type]}</small>}
      </span>
      {VERDICTS.map((verdict) => {
        const Icon = VERDICT_ICONS[verdict]
        return (
          <label className={styles.rqOption} title={VERDICT_LABELS[verdict]} key={verdict}>
            <input
              type="radio"
              name={`${formId}:${name}`}
              value={verdict}
              aria-label={VERDICT_LABELS[verdict]}
              checked={rows[name]?.verdict === verdict}
              disabled={isPending}
              onChange={() => change({ rows: { ...rows, [name]: { ...rows[name], verdict } } })}
            />
            <span>
              <Icon aria-hidden="true" />
            </span>
          </label>
        )
      })}
      <Input
        aria-label={`${name} 근거`}
        placeholder="근거"
        value={rows[name]?.note ?? ''}
        disabled={isPending}
        onChange={(event) =>
          change({ rows: { ...rows, [name]: { ...rows[name], note: event.target.value } } })
        }
      />
    </div>
  )
  return (
    <form
      id={formId}
      className={styles.evaluationForm}
      aria-label={`${stageLabelForEvaluation(evaluation.type, evaluation.round)} 피드백`}
      data-work-target="evaluation"
      data-draft-error={draftError || undefined}
      aria-busy={isPending}
      onSubmit={(event) => {
        event.preventDefault()
        if (!result || (result === 'HOLD' && !nextCheck.trim())) return
        onSubmit({
          judgements: names.map((requirement) => ({
            requirement,
            verdict: rows[requirement]?.verdict ?? 'UNKNOWN',
            note: rows[requirement]?.note?.trim() || undefined,
          })),
          result,
          nextCheck: result === 'HOLD' ? nextCheck.trim() : undefined,
          correctionReason: correctionReason.trim() || undefined,
        })
      }}
    >
      {names.length > 0 && (
        <div className={`${styles.rq} ${styles.rqEdit} ${styles.rqHead}`}>
          <span />
          {VERDICTS.map((verdict) => (
            <span key={verdict}>{VERDICT_LABELS[verdict]}</span>
          ))}
          <span>근거</span>
        </div>
      )}
      {requirements.must.length > 0 && <div className={styles.rqKind}>필수</div>}
      {requirements.must.map(row)}
      {requirements.nice.length > 0 && (
        <details className={styles.rqNice}>
          <summary>
            우대 {requirements.nice.length}
            <ChevronDownIcon aria-hidden="true" />
          </summary>
          {requirements.nice.map(row)}
        </details>
      )}
      {evaluation.status === 'SUBMITTED' && (
        <label>
          수정 사유
          <Input
            required
            value={correctionReason}
            disabled={isPending}
            onChange={(event) => change({ correctionReason: event.target.value })}
          />
        </label>
      )}
      {draftError && <p role="alert">임시 저장에 실패했습니다. 창을 닫기 전에 저장해 주세요.</p>}
      {unavailable && (
        <p role="alert">
          포지션 평가 기준을 확인하지 못했습니다. 포지션 정보를 다시 불러온 뒤 저장해 주세요.{' '}
          <Button type="button" variant="outline" onClick={onRetry}>
            평가 기준 다시 불러오기
          </Button>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {footSlot &&
        // Outside the form in the page, so each control names it as its form.
        createPortal(
          <>
            {onCancel && (
              <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
                취소
              </Button>
            )}
            {result === 'HOLD' && (
              <Input
                form={formId}
                aria-label="다음에 확인할 것"
                placeholder="다음에 확인할 것"
                required
                value={nextCheck}
                disabled={isPending}
                onChange={(event) => change({ nextCheck: event.target.value })}
              />
            )}
            <div className={styles.resultChoice} role="radiogroup" aria-label="평가 결과">
              {EVALUATION_RESULTS.map((item) => (
                <label key={item}>
                  <input
                    form={formId}
                    type="radio"
                    name={`${formId}:result`}
                    value={item}
                    required
                    checked={result === item}
                    disabled={isPending}
                    onChange={() => change({ result: item })}
                  />
                  <span>{EVALUATION_RESULT_LABELS[item]}</span>
                </label>
              ))}
            </div>
            <Button form={formId} type="submit" disabled={isPending || unavailable}>
              {isPending ? '저장 중' : '평가 저장'}
            </Button>
          </>,
          footSlot,
        )}
    </form>
  )
}
