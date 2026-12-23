import type { Applicant, ApplicantStage } from './applicant.types'
import { STAGES } from './stages'

/** A column shows this many cards first and as many again each time more are asked for. */
export const BOARD_PAGE_SIZE = 6

/** Groups applicants by stage, keeping the incoming order inside each column. */
export function groupApplicantsByStage(applicants: Applicant[]) {
  const groups = Object.fromEntries(STAGES.map(({ code }) => [code, [] as Applicant[]])) as Record<
    ApplicantStage,
    Applicant[]
  >
  applicants.forEach((applicant) => groups[applicant.stage].push(applicant))
  return groups
}
