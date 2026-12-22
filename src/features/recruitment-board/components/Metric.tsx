import styles from '../../../App.module.css'

export function Metric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <article className={styles.metric}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  )
}
