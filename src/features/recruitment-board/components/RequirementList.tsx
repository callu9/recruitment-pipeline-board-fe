import { ChevronDownIcon, CircleCheckIcon, CircleQuestionMarkIcon, CircleXIcon } from 'lucide-react'
import styles from '../../../App.module.css'
import { VERDICT_LABELS } from '../model/applicant.types'
import type { LatestJudgement } from '../model/applicantSelectors'
import { EVALUATION_STEP_LABELS } from '../model/viewLabels'
const VERDICT_ICONS = { MET: CircleCheckIcon, UNMET: CircleXIcon, UNKNOWN: CircleQuestionMarkIcon }

/** The position's requirements with the newest verdict on each: 필수 first, 우대 folded under its count. */
export function RequirementList({
  requirements,
  latest,
}: {
  requirements: { must: string[]; nice: string[] }
  latest: Record<string, LatestJudgement>
}) {
  const row = (name: string) => {
    const judgement = latest[name]
    const Icon = judgement && VERDICT_ICONS[judgement.verdict]
    return (
      <div className={`${styles.rq} ${styles.rqRead}`} key={name}>
        <span>{name}</span>
        {judgement ? (
          <>
            <span className={styles.rqVerdict} data-verdict={judgement.verdict}>
              <Icon aria-hidden="true" />
              {EVALUATION_STEP_LABELS[judgement.type]} · {VERDICT_LABELS[judgement.verdict]}
            </span>
            {judgement.note && <span className={styles.rqWhy}>{judgement.note}</span>}
          </>
        ) : (
          <span className={styles.rqVerdict} role="img" aria-label="미평가">
            —
          </span>
        )}
      </div>
    )
  }
  return (
    // One block, so the rows sit on their own lines without the section's gap between them.
    <div className={styles.rqList}>
      {requirements.must.length > 0 && <div className={styles.rqKind}>필수</div>}
      {requirements.must.map(row)}
      {requirements.nice.length > 0 && (
        <details className={styles.rqNice} open>
          <summary>
            우대 {requirements.nice.length}
            <ChevronDownIcon aria-hidden="true" />
          </summary>
          {requirements.nice.map(row)}
        </details>
      )}
    </div>
  )
}
