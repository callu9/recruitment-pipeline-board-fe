import { type ReactNode } from 'react'
import styles from '../../../App.module.css'

export function StatusPill({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'blue' | 'green' | 'red' | 'amber'
}) {
  return (
    <span className={`${styles.pill} ${styles[`pill${tone[0].toUpperCase()}${tone.slice(1)}`]}`}>
      {children}
    </span>
  )
}
