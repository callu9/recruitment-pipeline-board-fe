import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import styles from '../../../App.module.css'
import {
  APPLICANT_OWNERS,
  type ApplicantEvaluation,
  type ApplicantOwner,
  type SubmitApplicantFeedbackRequest,
} from '../model/applicant.types'
import { stageLabelForEvaluation } from '../model/viewLabels'

export function FeedbackForm({
  evaluation,
  criteria,
  criteriaUnavailable = false,
  onRetryCriteria,
  isPending,
  error,
  onSubmit,
}: {
  evaluation: ApplicantEvaluation
  criteria: string[]
  criteriaUnavailable?: boolean
  onRetryCriteria?: () => void
  isPending: boolean
  error?: string
  onSubmit: (values: SubmitApplicantFeedbackRequest) => void
}) {
  const draftKey = `recruitment-feedback-draft:${evaluation.id}`
  const [draft] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(draftKey) ?? 'null') as {
        reviewer?: ApplicantOwner
        plannedReviewer?: ApplicantOwner
        score?: string
        comment?: string
        correctionReason?: string
        criteriaScores?: Record<string, string>
      } | null
    } catch {
      return null
    }
  })
  const [draftError, setDraftError] = useState(false)
  const [editing, setEditing] = useState(evaluation.status === 'PENDING')
  const [correctionReason, setCorrectionReason] = useState(draft?.correctionReason ?? '')
  // A draft written before the evaluation plan reassigned the reviewer must not bring the old reviewer back.
  const [reviewer, setReviewer] = useState<ApplicantOwner>(
    draft?.reviewer && (draft.plannedReviewer ?? evaluation.reviewer) === evaluation.reviewer
      ? draft.reviewer
      : evaluation.reviewer,
  )
  // A reviewer reassigned by the evaluation plan replaces the form's reviewer; score and comment drafts stay.
  const [plannedReviewer, setPlannedReviewer] = useState(evaluation.reviewer)
  if (plannedReviewer !== evaluation.reviewer) {
    setPlannedReviewer(evaluation.reviewer)
    setReviewer(evaluation.reviewer)
  }
  const [score, setScore] = useState(draft?.score ?? evaluation.score?.toString() ?? '')
  const [comment, setComment] = useState(draft?.comment ?? evaluation.comment ?? '')
  const [criteriaScores, setCriteriaScores] = useState<Record<string, string>>(
    () =>
      draft?.criteriaScores ??
      Object.fromEntries(
        (evaluation.criteriaScores ?? []).map(({ criterion, score }) => [criterion, String(score)]),
      ),
  )

  function persistDraft(
    values: { reviewer: ApplicantOwner; score: string; comment: string; correctionReason: string },
    scores = criteriaScores,
  ) {
    const next = { ...values, criteriaScores: scores, plannedReviewer: evaluation.reviewer }
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(next))
      setDraftError(false)
    } catch {
      setDraftError(true)
    }
  }
  if (!editing)
    return (
      <button type="button" disabled={isPending} onClick={() => setEditing(true)}>
        평가 정정
      </button>
    )
  return (
    <form
      className={styles.feedbackForm}
      aria-label={`${stageLabelForEvaluation(evaluation.type, evaluation.round)} 피드백`}
      data-draft-error={draftError || undefined}
      aria-busy={isPending}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({
          reviewer,
          score: Number(score),
          comment,
          correctionReason: correctionReason.trim() || undefined,
          criteriaScores: criteria.length
            ? criteria.map((criterion) => ({ criterion, score: Number(criteriaScores[criterion]) }))
            : undefined,
        })
      }}
    >
      <label>
        평가자
        <NativeSelect
          value={reviewer}
          disabled={isPending}
          onChange={(event) => {
            setReviewer(event.target.value as ApplicantOwner)
            persistDraft({
              reviewer: event.target.value as ApplicantOwner,
              score,
              comment,
              correctionReason,
            })
          }}
        >
          {APPLICANT_OWNERS.map((owner) => (
            <NativeSelectOption key={owner}>{owner}</NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <label>
        점수
        <Input
          type="number"
          min="0"
          max="100"
          required
          value={score}
          disabled={isPending}
          onChange={(event) => {
            setScore(event.target.value)
            persistDraft({ reviewer, score: event.target.value, comment, correctionReason })
          }}
        />
      </label>
      {criteria.length > 0 && (
        <fieldset>
          <legend>포지션 평가 기준별 점수 (1–5)</legend>
          {criteria.map((criterion) => (
            <label key={criterion}>
              {criterion}
              <Input
                type="number"
                min="1"
                max="5"
                step="1"
                required
                value={criteriaScores[criterion] ?? ''}
                disabled={isPending}
                onChange={(event) => {
                  const next = { ...criteriaScores, [criterion]: event.target.value }
                  setCriteriaScores(next)
                  persistDraft({ reviewer, score, comment, correctionReason }, next)
                }}
              />
            </label>
          ))}
        </fieldset>
      )}
      <label>
        코멘트
        <textarea
          required
          value={comment}
          disabled={isPending}
          onChange={(event) => {
            setComment(event.target.value)
            persistDraft({ reviewer, score, comment: event.target.value, correctionReason })
          }}
        />
      </label>
      {evaluation.status === 'SUBMITTED' && (
        <label>
          평가 정정 사유
          <Input
            required
            value={correctionReason}
            onChange={(event) => {
              setCorrectionReason(event.target.value)
              persistDraft({ reviewer, score, comment, correctionReason: event.target.value })
            }}
          />
        </label>
      )}
      {draftError && (
        <p role="alert">초안 저장 공간이 부족합니다. 창을 닫기 전에 평가를 저장해 주세요.</p>
      )}
      <small>초안은 이 탭에 보관되어 상세를 다시 열면 이어서 작성할 수 있습니다.</small>
      {criteriaUnavailable && (
        <p role="alert">
          포지션 평가 기준을 확인하지 못했습니다. 포지션 정보를 다시 불러온 뒤 저장해 주세요.{' '}
          <Button type="button" variant="outline" onClick={onRetryCriteria}>
            평가 기준 다시 불러오기
          </Button>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={isPending || criteriaUnavailable}>
        {isPending ? '저장 중' : '피드백 저장'}
      </Button>
    </form>
  )
}
