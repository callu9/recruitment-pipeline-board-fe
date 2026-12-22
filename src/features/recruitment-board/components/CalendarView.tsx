import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Button } from '@/components/ui/button'
import { useMemo, useState } from 'react'
import styles from '../../../App.module.css'
import {
  APPLICANT_OWNERS,
  APPLICANT_ROLES,
  type Applicant,
  type ApplicantRole,
} from '../model/applicant.types'
import { getLocalDateString } from '../model/stages'
import {
  getCalendarEvents,
  getUnscheduledApplicants,
  getWorkspaceWeekDays,
  type CalendarEvent,
} from '../model/workspaceSelectors'
import { StatusPill } from './StatusPill'
import { dateLabel, fullDateLabel, typeLabel, accessibleApplicantName } from '../model/viewLabels'

export function CalendarView({
  applicants,
  onSelect,
  today,
}: {
  applicants: Applicant[]
  onSelect: (id: string, trigger?: HTMLButtonElement) => void
  today: string
}) {
  const [type, setType] = useState<'ALL' | CalendarEvent['type']>('ALL')
  const [role, setRole] = useState<ApplicantRole | 'ALL'>('ALL')
  const [owner, setOwner] = useState('ALL')
  const events = useMemo(
    () =>
      getCalendarEvents(applicants).filter(
        (event) =>
          (type === 'ALL' || event.type === type) &&
          (role === 'ALL' || event.role === role) &&
          (owner === 'ALL' || event.owner === owner),
      ),
    [applicants, owner, role, type],
  )
  const [calendarStart, setCalendarStart] = useState(today)
  const weekDays = getWorkspaceWeekDays(calendarStart)
  const unscheduled = getUnscheduledApplicants(applicants).filter(
    (applicant) =>
      (type === 'ALL' || type === 'INTERVIEW') &&
      (role === 'ALL' || applicant.role === role) &&
      (owner === 'ALL' || applicant.owner === owner),
  )
  return (
    <section className={styles.view} aria-labelledby="calendar-heading">
      <div className={styles.viewHeader}>
        <div>
          <span className={styles.eyebrow}>SCHEDULE</span>
          <h2 id="calendar-heading">캘린더</h2>
          <p>
            {fullDateLabel(weekDays[0])}–{fullDateLabel(weekDays[6])} 인터뷰, 평가, 처우 일정입니다.
          </p>
        </div>
        <div className={styles.calendarFilters}>
          <div>
            <Button
              variant="outline"
              type="button"
              onClick={() => {
                const date = new Date(`${calendarStart}T12:00:00`)
                date.setDate(date.getDate() - 7)
                setCalendarStart(getLocalDateString(date))
              }}
            >
              이전 주
            </Button>
            <Button variant="outline" type="button" onClick={() => setCalendarStart(today)}>
              오늘
            </Button>
            <Button
              variant="outline"
              type="button"
              onClick={() =>
                setCalendarStart(
                  getLocalDateString(
                    new Date(
                      new Date(`${calendarStart}T12:00:00`).setDate(
                        new Date(`${calendarStart}T12:00:00`).getDate() + 7,
                      ),
                    ),
                  ),
                )
              }
            >
              다음 주
            </Button>
            <label>
              표시 시작일
              <Input
                className="h-9 max-sm:h-11"
                type="date"
                value={calendarStart}
                onChange={(event) => {
                  if (event.target.value) setCalendarStart(event.target.value)
                }}
              />
            </label>
          </div>
          <div>
            <NativeSelect
              aria-label="이벤트 유형 필터"
              value={type}
              onChange={(event) => setType(event.target.value as typeof type)}
            >
              <NativeSelectOption value="ALL">모든 유형</NativeSelectOption>
              {(['INTERVIEW', 'EVALUATION', 'OFFER', 'START_DATE', 'FOLLOW_UP'] as const).map(
                (value) => (
                  <NativeSelectOption key={value} value={value}>
                    {typeLabel(value)}
                  </NativeSelectOption>
                ),
              )}
            </NativeSelect>
            <NativeSelect
              aria-label="캘린더 직무 필터"
              value={role}
              onChange={(event) => setRole(event.target.value as typeof role)}
            >
              <NativeSelectOption value="ALL">모든 직무</NativeSelectOption>
              {APPLICANT_ROLES.map((value) => (
                <NativeSelectOption key={value}>{value}</NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="캘린더 담당자 필터"
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
            >
              <NativeSelectOption value="ALL">모든 담당자</NativeSelectOption>
              {APPLICANT_OWNERS.map((value) => (
                <NativeSelectOption key={value}>{value}</NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </div>
      </div>
      <div className={styles.calendarGrid}>
        {weekDays.map((day) => (
          <section className={styles.calendarDay} key={day} aria-label={fullDateLabel(day)}>
            <header>
              <strong>{dateLabel(day)}</strong>
              <span>
                {new Date(`${day}T00:00:00`).toLocaleDateString('ko-KR', { weekday: 'short' })}
              </span>
            </header>
            {events
              .filter((event) => event.date === day)
              .map((event) => (
                <button
                  type="button"
                  key={event.id}
                  className={`${styles.calendarEvent} ${styles[`event${event.type}`]}`}
                  aria-label={`${event.applicantName} ${event.label} · ${event.applicantId}`}
                  onClick={(clickEvent) => onSelect(event.applicantId, clickEvent.currentTarget)}
                >
                  <strong>{event.time}</strong>
                  <span>{event.applicantName}</span>
                  <small>{event.label}</small>
                </button>
              ))}
          </section>
        ))}
      </div>
      <section className={styles.unscheduled}>
        <div className={styles.sectionHeading}>
          <h3>일정 미정</h3>
          <StatusPill>{unscheduled.length}</StatusPill>
        </div>
        <div className={styles.chipList}>
          {unscheduled.map((applicant) => (
            <Button
              variant="outline"
              type="button"
              key={applicant.id}
              aria-label={`일정 미정 상세 보기: ${accessibleApplicantName(applicant)}`}
              onClick={(event) => onSelect(applicant.id, event.currentTarget)}
            >
              {applicant.name} · {applicant.role}
            </Button>
          ))}
        </div>
      </section>
    </section>
  )
}
