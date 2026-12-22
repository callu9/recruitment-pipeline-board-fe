import type { Applicant, ApplicantStage } from './applicant.types'
import { STAGES } from './stages'

export const BOARD_PAGE_SIZE = 50

/** Groups applicants by stage, keeping the incoming order inside each column. */
export function groupApplicantsByStage(applicants: Applicant[]) {
  const groups = Object.fromEntries(STAGES.map(({ code }) => [code, [] as Applicant[]])) as Record<
    ApplicantStage,
    Applicant[]
  >
  applicants.forEach((applicant) => groups[applicant.stage].push(applicant))
  return groups
}
