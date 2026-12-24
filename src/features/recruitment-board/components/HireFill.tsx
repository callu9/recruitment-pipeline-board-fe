import styles from '../../../App.module.css'

/** 합격 / 목표 as the report and the positions tab show it: a seat per person of the goal, then the numbers. A goal too large for seats shows the numbers alone, which wrap like other text. */
export function HireFill({
  hiredCount,
  requiredCount,
  seats,
}: {
  hiredCount: number
  requiredCount: number
  seats: boolean[]
}) {
  const hired = (
    <>
      {hiredCount} / {requiredCount}
    </>
  )
  return seats.length ? (
    <div className={styles.reportFill}>
      <span aria-hidden="true">
        {seats.map((filled, seat) => (
          <i key={seat} data-filled={filled || undefined} />
        ))}
      </span>
      {hired}
    </div>
  ) : (
    hired
  )
}
