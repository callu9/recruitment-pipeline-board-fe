import { Fragment } from 'react'
import styles from '../../../App.module.css'
import { EVALUATION_RESULT_LABELS, type ApplicantEvaluation } from '../model/applicant.types'
import { RequirementList } from './RequirementList'

/** One submitted evaluation, read-only: what it left to check and its verdict on each requirement, then what it said before each correction and why it was corrected. */
export function EvaluationRecord({
  evaluation,
  nice,
}: {
  evaluation: ApplicantEvaluation
  /** The position's nice-to-have requirements: the judged ones among them go under 우대. */
  nice: string[]
}) {
  const content = ({
    judgements = [],
    result,
    nextCheck,
  }: Pick<ApplicantEvaluation, 'judgements' | 'result' | 'nextCheck'>) => {
    const names = judgements.map(({ requirement }) => requirement)
    return (
      <>
        {result === 'HOLD' && nextCheck && (
          <dl className={styles.detailList}>
            <div>
              <dt>확인할 것</dt>
              <dd>{nextCheck}</dd>
            </div>
          </dl>
        )}
        <RequirementList
          requirements={{
            must: names.filter((name) => !nice.includes(name)),
            nice: names.filter((name) => nice.includes(name)),
          }}
          latest={Object.fromEntries(
            judgements.map((item) => [item.requirement, { ...item, type: evaluation.type }]),
          )}
        />
      </>
    )
  }
  return (
    <>
      {content(evaluation)}
      {evaluation.revisions?.map((revision, index) => (
        <Fragment key={index}>
          <p>
            이전 평가:{' '}
            {[revision.result && EVALUATION_RESULT_LABELS[revision.result], revision.reviewer]
              .filter(Boolean)
              .join(' · ')}{' '}
            · 수정 사유: {revision.reason}
          </p>
          {content(revision)}
        </Fragment>
      ))}
    </>
  )
}
