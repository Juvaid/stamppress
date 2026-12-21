import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseIso(iso) {
  if (!iso) return new Date();
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplay(iso) {
  const d = parseIso(iso);
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${String(d.getDate()).padStart(2, '0')} ${shortMonths[d.getMonth()]} ${d.getFullYear()}`;
}

export default function DatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const selectedDate = useMemo(() => parseIso(value), [value]);
  const [viewYear, setViewYear] = useState(selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDate.getMonth());
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setViewYear(selectedDate.getFullYear());
    setViewMonth(selectedDate.getMonth());

    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, selectedDate]);

  const todayIso = toIso(new Date());

  const cells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    // Monday = 0 .. Sunday = 6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const list = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, prevMonthDays - i);
      list.push({ date: d, iso: toIso(d), outside: true });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewYear, viewMonth, day);
      list.push({ date: d, iso: toIso(d), outside: false });
    }
    while (list.length % 7 !== 0) {
      const nextDay = list.length - startOffset - daysInMonth + 1;
      const d = new Date(viewYear, viewMonth + 1, nextDay);
      list.push({ date: d, iso: toIso(d), outside: true });
    }
    return list;
  }, [viewYear, viewMonth]);

  const stepMonth = (delta) => {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  return (
    <div className="dp-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`dp-trigger ${open ? 'open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>{formatDisplay(value)}</span>
        <Calendar size={13} className="dp-icon" />
      </button>

      {open && (
        <div className="dp-popover" role="dialog" aria-label="Choose date">
          <div className="dp-head">
            <span className="dp-month-label">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <div className="dp-nav">
              <button type="button" className="icon-btn-xs" onClick={() => stepMonth(-1)} title="Previous month">
                <ChevronLeft size={14} />
              </button>
              <button type="button" className="icon-btn-xs" onClick={() => stepMonth(1)} title="Next month">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <div className="dp-weekdays">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="dp-grid">
            {cells.map((cell) => {
              const isSelected = cell.iso === value;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  className={`dp-day ${cell.outside ? 'outside' : ''} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                  onClick={() => {
                    onChange(cell.iso);
                    setOpen(false);
                  }}
                >
                  {cell.date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="dp-foot">
            <button
              type="button"
              className="dp-foot-btn"
              onClick={() => {
                onChange(todayIso);
                setOpen(false);
              }}
            >
              Today
            </button>
            <button type="button" className="dp-foot-btn muted" onClick={() => setOpen(false)}>
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
