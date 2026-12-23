import { type ReactNode } from 'react'
import styles from '../../../App.module.css'

/** With a tone it is the status band of a card or list row; without one, the plain pill of the other tabs. */
export function StatusPill({
  children,
  tone,
}: {
  children: ReactNode
  tone?: 'late' | 'today' | 'plain'
}) {
  return (
    <span className={tone ? styles.status : styles.pill} data-tone={tone}>
      {children}
    </span>
  )
}
