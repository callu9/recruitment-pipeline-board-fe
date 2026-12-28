import { useMemo, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import styles from '../../../App.module.css'
import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  type Applicant,
  type ApplicantRole,
} from '../model/applicant.types'
import { shortDate } from '../model/applicantSelectors'
import { getLocalDateString } from '../model/stages'
import { accessibleApplicantName, fullDateLabel, typeLabel } from '../model/viewLabels'
import {
  getCalendarEvents,
  getUnscheduledApplicants,
  getWorkspaceWeekDays,
  type CalendarEvent,
} from '../model/workspaceSelectors'
import { FilterBox, FilterReset } from './FilterBox'
import { OwnerSwitch } from './Segments'

const TYPES = ['INTERVIEW', 'EVALUATION', 'OFFER', 'START_DATE', 'FOLLOW_UP'] as const

export function CalendarView({
  applicants,
  actor,
  mine,
  onMineChange,
  onSelect,
  today,
}: {
  applicants: Applicant[]
  /** The acting user: 내 담당 keeps this owner's applicants. */
  actor: string
  mine: boolean
  onMineChange: (mine: boolean) => void
  onSelect: (id: string, trigger?: HTMLButtonElement) => void
  today: string
}) {
  const [type, setType] = useState<'ALL' | CalendarEvent['type']>('ALL')
  const [role, setRole] = useState<ApplicantRole | 'ALL'>('ALL')
  const [owner, setOwner] = useState('ALL')
  const [start, setStart] = useState(today)
  const all = useMemo(() => getCalendarEvents(applicants), [applicants])
  // 내 담당 is the acting user's alone; the owner filter is for 전체.
  const keeps = (item: { type: CalendarEvent['type']; role: string; owner?: string }) =>
    (type === 'ALL' || item.type === type) &&
    (role === 'ALL' || item.role === role) &&
    (mine ? item.owner === actor : owner === 'ALL' || item.owner === owner)
  const events = all.filter(keeps)
  const unscheduled = getUnscheduledApplicants(applicants).filter((applicant) =>
    keeps({ type: 'INTERVIEW', role: applicant.role, owner: applicant.owner }),
  )
  const days = getWorkspaceWeekDays(start).map((day) => ({
    day,
    events: events.filter((event) => event.date === day),
  }))
  const empty = days.every((day) => day.events.length === 0)
  const changed = type !== 'ALL' || role !== 'ALL' || (!mine && owner !== 'ALL')
  const move = (by: number) => {
    const date = new Date(`${start}T12:00:00`)
    date.setDate(date.getDate() + by)
    setStart(getLocalDateString(date))
  }
  return (
    <section className={`${styles.pipeline} ${styles.tabView}`} aria-labelledby="calendar-heading">
      <h2 id="calendar-heading" className="sr-only text-sm">
        캘린더
      </h2>
      <div className={styles.toolbar}>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="이전 주"
          title="이전 주"
          onClick={() => move(-7)}
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="다음 주"
          title="다음 주"
          onClick={() => move(7)}
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
        <Button type="button" variant="outline" onClick={() => setStart(today)}>
          오늘
        </Button>
        {/* The week buttons change nothing but this, so a screen reader hears it. */}
        <p className={styles.weekRange} aria-live="polite">
          {shortDate(days[0].day)} – {shortDate(days[6].day)}
        </p>
        <div className={styles.toolbarEnd}>
          <OwnerSwitch mine={mine} onChange={onMineChange} />
          {/* Before the filter button, which so keeps its place while its box is open. */}
          {changed && (
            <FilterReset
              onClick={(event) => {
                setType('ALL')
                setRole('ALL')
                setOwner('ALL')
                // The button leaves with the last changed filter.
                event.currentTarget.parentElement
                  ?.querySelector<HTMLButtonElement>('[aria-expanded]')
                  ?.focus()
              }}
            />
          )}
          <FilterBox end>
            <label className={styles.filterField}>
              유형
              <NativeSelect
                value={type}
                onChange={(event) => setType(event.target.value as typeof type)}
              >
                <NativeSelectOption value="ALL">모든 유형</NativeSelectOption>
                {TYPES.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {typeLabel(value)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <label className={styles.filterField}>
              직무
              <NativeSelect
                value={role}
                onChange={(event) => setRole(event.target.value as typeof role)}
              >
                <NativeSelectOption value="ALL">모든 직무</NativeSelectOption>
                {APPLICANT_ROLES.map((value) => (
                  <NativeSelectOption key={value}>{value}</NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            {!mine && (
              <label className={styles.filterField}>
                담당자
                <NativeSelect value={owner} onChange={(event) => setOwner(event.target.value)}>
                  <NativeSelectOption value="ALL">모든 담당자</NativeSelectOption>
                  {APPLICANT_OWNERS.map((value) => (
                    <NativeSelectOption key={value}>{value}</NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
            )}
          </FilterBox>
        </div>
      </div>
      <div className={styles.tabCard}>
        <div className={styles.week} data-empty={empty || undefined}>
          {days.map(({ day, events }) => (
            <section
              className={styles.day}
              key={day}
              aria-label={fullDateLabel(day)}
              aria-current={day === today ? 'date' : undefined}
              data-empty={events.length === 0 || undefined}
            >
              <h3>
                <span>{Number(day.slice(8))}</span>
                <small>
                  {new Date(`${day}T00:00:00`).toLocaleDateString('ko-KR', { weekday: 'short' })}
                </small>
              </h3>
              {events.map((event) => (
                <button
                  type="button"
                  key={event.id}
                  className={styles.event}
                  data-interview={event.type === 'INTERVIEW' || undefined}
                  aria-label={`${event.applicantName} ${event.time ? `${event.time} ` : ''}${event.label} · ${event.applicantId}`}
                  aria-haspopup="dialog"
                  onClick={(clickEvent) => onSelect(event.applicantId, clickEvent.currentTarget)}
                >
                  {event.time && (
                    <small>
                      {event.time} {event.label}
                    </small>
                  )}
                  <b>{event.applicantName}</b>
                  <small>{event.time ? event.role : event.label}</small>
                </button>
              ))}
            </section>
          ))}
        </div>
        {/* A narrow screen lists only the days with something on them; with none left, it says so. */}
        {empty && <p className={`${styles.none} ${styles.narrowOnly}`}>없음</p>}
        {unscheduled.length > 0 && (
          <div className={styles.unscheduled}>
            <span>면접 일정 미정</span>
            {unscheduled.map((applicant) => (
              <Button
                variant="outline"
                type="button"
                key={applicant.id}
                aria-label={`일정 미정 상세 보기: ${accessibleApplicantName(applicant)}`}
                aria-haspopup="dialog"
                onClick={(event) => onSelect(applicant.id, event.currentTarget)}
              >
                {/* One inline run, so the role sits on the baseline of the name. */}
                <span>
                  {applicant.name} <small>{applicant.role}</small>
                </span>
              </Button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
