import { useEffect, useMemo, useState } from 'react';
import Modal from './Modal';
import { api } from '../lib/api';
import { fmtDate, todayISO } from '../lib/utils';
import './HolidaysModal.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAY_LABELS = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function pad(n) {
  return String(n).padStart(2, '0');
}
function toISO(y, m, d) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}
function addDays(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return toISO(dt.getFullYear(), dt.getMonth(), dt.getDate());
}
function buildGrid(year, month) {
  const first = new Date(year, month, 1);
  const firstDay = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push({ year, month, day });
  return cells;
}
function sortBlocked(list) {
  return list.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
}

export default function HolidaysModal({ onClose, onChanged }) {
  const now = new Date();
  const [items, setItems] = useState([]);
  const [closedWeekdays, setClosedWeekdays] = useState([0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await api.meta();
      setItems(sortBlocked(Array.isArray(data?.blockedDates) ? data.blockedDates : []));
      const days = Array.isArray(data?.closedWeekdays) ? data.closedWeekdays : [0];
      setClosedWeekdays(days.map(Number));
    } catch (err) {
      setError(err.message || 'Could not load calendar settings.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const blockedSet = useMemo(() => new Set(items.map((i) => i.date)), [items]);
  const today = todayISO();

  async function addBlocked(d, r = '') {
    await api.blockDate({ date: d, reason: r });
  }

  async function addRange(e) {
    e.preventDefault();
    setFormError('');
    if (!date) {
      setFormError('Pick a start date.');
      return;
    }
    const end = endDate || date;
    if (end < date) {
      setFormError('End date must be on or after the start date.');
      return;
    }
    const [sy, sm, sd] = date.split('-').map(Number);
    const [ey, em, ed] = end.split('-').map(Number);
    const startDt = new Date(sy, sm - 1, sd);
    const endDt = new Date(ey, em - 1, ed);
    const days = Math.round((endDt - startDt) / 86400000) + 1;
    if (days > 60) {
      setFormError('Please block 60 days or fewer at a time.');
      return;
    }
    setBusy(true);
    try {
      let cur = date;
      for (let i = 0; i < days; i++) {
        await addBlocked(cur, reason.trim());
        cur = addDays(cur, 1);
      }
      setDate('');
      setEndDate('');
      setReason('');
      await load();
      onChanged?.();
    } catch (err) {
      setFormError(err.message || 'Could not block this date.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(d) {
    setBusy(true);
    setFormError('');
    try {
      await api.unblockDate({ date: d });
      await load();
      onChanged?.();
    } catch (err) {
      setFormError(err.message || 'Could not remove this blocked date.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleClosedWeekday(dayValue) {
    const next = closedWeekdays.includes(dayValue)
      ? closedWeekdays.filter((d) => d !== dayValue)
      : [...closedWeekdays, dayValue];
    setBusy(true);
    setFormError('');
    try {
      const res = await api.setClosedWeekdays(next);
      setClosedWeekdays(Array.isArray(res?.closedWeekdays) ? res.closedWeekdays : next);
      onChanged?.();
    } catch (err) {
      setFormError(err.message || 'Could not update weekly closed days.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleCalendarDay(cell) {
    if (!cell || busy) return;
    const iso = toISO(cell.year, cell.month, cell.day);
    const weekday = new Date(cell.year, cell.month, cell.day).getDay();
    if (closedWeekdays.includes(weekday)) return;
    if (iso < today) return;
    setBusy(true);
    setFormError('');
    try {
      if (blockedSet.has(iso)) await api.unblockDate({ date: iso });
      else await api.blockDate({ date: iso, reason: '' });
      await load();
      onChanged?.();
    } catch (err) {
      setFormError(err.message || 'Could not update this date.');
    } finally {
      setBusy(false);
    }
  }

  const cells = useMemo(() => buildGrid(view.year, view.month), [view.year, view.month]);
  const monthLabel = `${MONTHS[view.month]} ${view.year}`;

  return (
    <Modal title="Calendar" onClose={onClose} wide>
      <div className="form">
        <p className="form__hint">
          Manage studio availability. Closed weekdays and blocked dates are unavailable on the website booking calendar.
        </p>

        <div className="holidays">
          <div className="holidays__head">
            <span className="holidays__title">Weekly closed days</span>
          </div>
          <div className="weekday-toggles">
            {WEEKDAY_LABELS.map((d) => {
              const active = closedWeekdays.includes(d.value);
              return (
                <button
                  key={d.value}
                  type="button"
                  className={`weekday-toggle${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => toggleClosedWeekday(d.value)}
                  disabled={busy}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="holidays">
          <div className="holidays__head">
            <span className="holidays__title">Month view</span>
            <div className="calnav">
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setView((v) => { const d = new Date(v.year, v.month - 1, 1); return { year: d.getFullYear(), month: d.getMonth() }; })} aria-label="Previous month">‹</button>
              <span className="calnav__label">{monthLabel}</span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setView((v) => { const d = new Date(v.year, v.month + 1, 1); return { year: d.getFullYear(), month: d.getMonth() }; })} aria-label="Next month">›</button>
            </div>
          </div>

          <div className="calgrid" aria-label="Calendar month view">
            <div className="calgrid__weekdays">
              {WEEKDAYS.map((wd) => <span key={wd} className="calgrid__weekday">{wd}</span>)}
            </div>
            <div className="calgrid__days">
              {cells.map((cell, i) => {
                if (!cell) return <span key={`e-${i}`} className="calgrid__empty" aria-hidden="true" />;
                const iso = toISO(cell.year, cell.month, cell.day);
                const weekday = new Date(cell.year, cell.month, cell.day).getDay();
                const isClosed = closedWeekdays.includes(weekday);
                const isBlocked = blockedSet.has(iso);
                const isPast = iso < today;
                const reasonText = (items.find((x) => x.date === iso) || {}).reason || '';
                const title = isClosed ? 'Weekly closed day' : isBlocked ? (reasonText ? `Blocked: ${reasonText}` : 'Blocked date (click to unblock)') : isPast ? 'Past date' : 'Click to block this date';
                return (
                  <button
                    key={iso}
                    type="button"
                    className={[
                      'calgrid__day',
                      isClosed ? 'is-closed' : '',
                      isBlocked ? 'is-blocked' : '',
                      isPast ? 'is-past' : '',
                      iso === today ? 'is-today' : '',
                    ].filter(Boolean).join(' ')}
                    onClick={() => toggleCalendarDay(cell)}
                    disabled={busy || isClosed || isPast}
                    title={title}
                    aria-label={`${iso}${isClosed ? ' weekly closed' : ''}${isBlocked ? ' blocked' : ''}`}
                  >
                    <span>{cell.day}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="form__hint">Click a date to block/unblock it. Weekly closed days are managed above.</p>
        </div>

        <form className="form" onSubmit={addRange}>
          <div className="holidays__head">
            <span className="holidays__title">Block dates</span>
          </div>
          <div className="form__row">
            <label className="field">
              Start date
              <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="field">
              End date (optional)
              <input type="date" value={endDate} min={date || today} onChange={(e) => setEndDate(e.target.value)} />
            </label>
          </div>
          <label className="field">
            Reason (optional)
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Studio closed, vacation, festival…" maxLength={120} />
          </label>
          {formError && <p className="form__error">{formError}</p>}
          <div className="form__actions">
            <button type="submit" className="btn btn--solid btn--sm" disabled={busy || !date}>
              {busy ? 'Saving…' : (endDate && endDate !== date ? 'Block date range' : 'Block date')}
            </button>
          </div>
        </form>

        <div className="holidays">
          <div className="holidays__head">
            <span className="holidays__title">Blocked dates</span>
            <span className="holidays__count">{items.length}</span>
          </div>

          {loading && <p className="form__hint">Loading…</p>}
          {!loading && error && <p className="form__error">{error}</p>}
          {!loading && !error && items.length === 0 && (
            <p className="form__hint">No blocked dates.</p>
          )}
          {!loading && !error && items.length > 0 && (
            <ul className="holidays__list">
              {items.map((item) => (
                <li key={item.date} className="holidays__item">
                  <div className="holidays__meta">
                    <span className="holidays__date">{fmtDate(item.date)}</span>
                    <span className="holidays__iso">{item.date}</span>
                    {item.reason ? <span className="holidays__reason">{item.reason}</span> : null}
                  </div>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => remove(item.date)}
                    disabled={busy}
                    aria-label={`Remove blocked date ${item.date}`}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Modal>
  );
}
