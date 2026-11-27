import { useEffect, useMemo, useRef, useState } from 'react'
import './DatePicker.css'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function pad(n) {
  return String(n).padStart(2, '0')
}

function toISO(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`
}

function isoToDMY(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : ''
}

function dmyToISO(dmy) {
  const m = String(dmy || '').match(/^(\d{2})-(\d{2})-(\d{4})$/)
  if (!m) return null
  const [, dd, mm, yyyy] = m
  const d = Number(dd)
  const mo = Number(mm)
  const y = Number(yyyy)
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  const iso = `${yyyy}-${pad(mo)}-${pad(d)}`
  const check = new Date(y, mo - 1, d)
  if (check.getFullYear() !== y || check.getMonth() !== mo - 1 || check.getDate() !== d) return null
  return iso
}



function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function buildGrid(year, month) {
  const first = new Date(year, month, 1)
  // Monday-first index (0 = Mon, ... 6 = Sun)
  const firstDay = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells = []
  // Empty slots so the 1st lands on its weekday column.
  for (let i = 0; i < firstDay; i++) {
    cells.push(null)
  }
  // Current month only.
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ year, month, day })
  }
  return cells
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

function Chevron({ dir = 'left' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === 'left' ? <path d="M15 18l-6-6 6-6" /> : <path d="M9 6l6 6-6 6" />}
    </svg>
  )
}

export default function DatePicker({
  id,
  value,
  onChange,
  blockedDates = [],
  blockedWeekdays = [0],
  error,
  describedBy,
  placeholder = 'Select a date',
  loading = false,
}) {
  const rootRef = useRef(null)
  const [open, setOpen] = useState(false)

  const today = useMemo(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() }
  }, [])
  const todayISO = toISO(today.year, today.month, today.day)
  const minMonth = startOfMonth(new Date(today.year, today.month, 1))

  const selectedISO = dmyToISO(value)
  const selected = useMemo(() => {
    if (!selectedISO) return null
    const [y, m, d] = selectedISO.split('-').map(Number)
    return { year: y, month: m - 1, day: d }
  }, [selectedISO])

  const [view, setView] = useState(() => {
    if (selected) return { year: selected.year, month: selected.month }
    return { year: today.year, month: today.month }
  })

  // When opening, snap view to selected date (or today).
  const openCalendar = () => {
    const base = selected || today
    setView({ year: base.year, month: base.month })
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const blockedSet = useMemo(() => {
    const set = new Set()
    for (const b of blockedDates) {
      if (b && typeof b.date === 'string') set.add(b.date)
    }
    return set
  }, [blockedDates])

  const blockedReason = (iso) => {
    const b = blockedDates.find((x) => x && x.date === iso)
    return b?.reason || ''
  }

  const cells = useMemo(() => buildGrid(view.year, view.month), [view.year, view.month])

  const canGoPrev =
    view.year > minMonth.getFullYear() ||
    (view.year === minMonth.getFullYear() && view.month > minMonth.getMonth())

  const goPrev = () => {
    if (!canGoPrev) return
    setView((v) => {
      const d = new Date(v.year, v.month - 1, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }
  const goNext = () => {
    setView((v) => {
      const d = new Date(v.year, v.month + 1, 1)
      return { year: d.getFullYear(), month: d.getMonth() }
    })
  }

  const closedWeekdaySet = useMemo(() => new Set((blockedWeekdays || []).map(Number)), [blockedWeekdays])

  const isClosedWeekday = (year, month, day) => closedWeekdaySet.has(new Date(year, month, day).getDay())

  const handleDayClick = (cell) => {
    const iso = toISO(cell.year, cell.month, cell.day)
    if (iso < todayISO) return
    if (isClosedWeekday(cell.year, cell.month, cell.day) || blockedSet.has(iso)) return
    onChange(isoToDMY(iso))
    setOpen(false)
  }

  const monthLabel = `${MONTHS[view.month]} ${view.year}`

  return (
    <div className={`datepick${open ? ' is-open' : ''}${error ? ' is-error' : ''}`} ref={rootRef}>
      <div className="datepick__control">
        <input
          className="booking__input datepick__input"
          id={id}
          name="date"
          type="text"
          autoComplete="off"
          placeholder={loading ? 'Loading availability…' : placeholder}
          value={value}
          readOnly
          disabled={loading}
          onClick={() => {
            if (!loading && !open) openCalendar()
          }}
          onKeyDown={(e) => {
            if (loading) return
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              if (open) setOpen(false)
              else openCalendar()
            }
            if (e.key === 'ArrowDown' && !open) {
              e.preventDefault()
              openCalendar()
            }
          }}
          required
          aria-describedby={describedBy}
          aria-invalid={Boolean(error)}
          aria-busy={loading}
        />
        <button
          type="button"
          className="datepick__trigger"
          aria-label={open ? 'Close calendar' : 'Open calendar'}
          aria-expanded={open}
          aria-haspopup="dialog"
          disabled={loading}
          onClick={() => (open ? setOpen(false) : openCalendar())}
        >
          <CalendarIcon />
        </button>
      </div>

      {open && (
        <div className="datepick__popover" role="dialog" aria-label="Choose a date">
          <div className="datepick__header">
            <button
              type="button"
              className="datepick__nav"
              onClick={goPrev}
              disabled={!canGoPrev}
              aria-label="Previous month"
            >
              <Chevron dir="left" />
            </button>
            <span className="datepick__month" aria-live="polite">
              {monthLabel}
            </span>
            <button type="button" className="datepick__nav" onClick={goNext} aria-label="Next month">
              <Chevron dir="right" />
            </button>
          </div>

          <div className="datepick__weekdays" aria-hidden="true">
            {WEEKDAYS.map((wd) => (
              <span key={wd} className="datepick__weekday">
                {wd}
              </span>
            ))}
          </div>

          <div className="datepick__grid" role="grid">
            {cells.map((cell, index) => {
              if (!cell) {
                return <span key={`empty-${index}`} className="datepick__empty" aria-hidden="true" />
              }

              const iso = toISO(cell.year, cell.month, cell.day)
              const isPast = iso < todayISO
              const isClosed = isClosedWeekday(cell.year, cell.month, cell.day)
              const isHoliday = blockedSet.has(iso)
              const isBlocked = isHoliday || isClosed
              const isDisabled = isPast || isBlocked
              const isSelected = selectedISO === iso
              const isToday = todayISO === iso
              const reason = isHoliday ? blockedReason(iso) : ''
              const labelParts = [`${cell.day} ${MONTHS[cell.month]} ${cell.year}`]
              if (isToday) labelParts.push('(today)')
              if (isClosed) labelParts.push('(studio closed)')
              if (isHoliday) labelParts.push(reason ? `(blocked: ${reason})` : '(blocked date)')
              if (isPast) labelParts.push('(unavailable)')

              return (
                <button
                  key={iso}
                  type="button"
                  role="gridcell"
                  className={[
                    'datepick__day',
                    isToday ? 'is-today' : '',
                    isSelected ? 'is-selected' : '',
                    isBlocked ? 'is-blocked' : '',
                    isClosed ? 'is-closed' : '',
                    isPast ? 'is-past' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => handleDayClick(cell)}
                  disabled={isDisabled}
                  aria-label={labelParts.join(' ')}
                  aria-pressed={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                  title={isHoliday && reason ? reason : undefined}
                  tabIndex={isSelected || (!selectedISO && isToday) ? 0 : -1}
                >
                  <span className="datepick__daynum">{cell.day}</span>
                </button>
              )
            })}
          </div>

          <div className="datepick__legend">
            <span className="datepick__legend-item">
              <span className="datepick__dot datepick__dot--blocked" aria-hidden="true" />
              Closed / blocked
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
