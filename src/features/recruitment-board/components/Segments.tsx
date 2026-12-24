import styles from '../../../App.module.css'

/** A row of buttons, one of them pressed. */
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /** The group's name for a screen reader. */
  label: string
  options: ReadonlyArray<{ value: T; label: string; count?: number }>
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div className={styles.segments} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {option.count !== undefined && <small>{option.count}</small>}
        </button>
      ))}
    </div>
  )
}

/** 내 담당 | 전체 of the today tab and the calendar: the same value as the applicants tab's 내 담당만. */
export function OwnerSwitch({
  mine,
  onChange,
  counts,
}: {
  mine: boolean
  onChange: (mine: boolean) => void
  counts?: { mine: number; all: number }
}) {
  return (
    <Segments
      label="담당자"
      value={mine ? 'mine' : 'all'}
      onChange={(value) => onChange(value === 'mine')}
      options={[
        { value: 'mine', label: '내 담당', count: counts?.mine },
        { value: 'all', label: '전체', count: counts?.all },
      ]}
    />
  )
}
