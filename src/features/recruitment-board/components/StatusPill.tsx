import { type ReactNode } from 'react'
import styles from '../../../App.module.css'
import { getDueTag } from '../model/applicantSelectors'

/** The status band of a card or a table row: red for late, amber for today, gray otherwise. */
export function StatusPill({
  children,
  tone,
}: {
  children: ReactNode
  tone: 'late' | 'today' | 'plain'
}) {
  return (
    <span className={styles.status} data-tone={tone}>
      {children}
    </span>
  )
}

/** A date as the today tab and the archive show it: red when it has passed, amber today. */
export function DueTag({ date, today }: { date: string; today: string }) {
  const { label, tone } = getDueTag(date, today)
  return <StatusPill tone={tone}>{label}</StatusPill>
}
