import { useEffect, useRef, useState } from 'react'
import { fmtDate, todayStr } from '../api'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const pad = (n) => String(n).padStart(2, '0')
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const yearMonth = (date) => date.split('-').slice(0, 2).map(Number)

// A calendar with Month and Year dropdowns. value, onChange, min and max use 'YYYY-MM-DD' ('' = no value).
// Without min/max the years run from 20 years back to 20 years ahead.
export default function DatePicker({ label, value, onChange, min, max }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState({ y: 0, m: 1 })
  const box = useRef(null)
  const field = useRef(null)

  useEffect(() => {
    if (!open) return
    const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  const today = todayStr()
  const thisYear = Number(today.slice(0, 4))
  const first = min || `${thisYear - 20}-01-01`
  const last = max || `${thisYear + 20}-12-31`
  const [minY, minM] = yearMonth(first)
  const [maxY, maxM] = yearMonth(last)

  // Keeps the shown month inside the allowed range
  const clamp = (y, m) => {
    if (m < 1) { y--; m = 12 } else if (m > 12) { y++; m = 1 }
    if (y < minY || (y === minY && m < minM)) return { y: minY, m: minM }
    if (y > maxY || (y === maxY && m > maxM)) return { y: maxY, m: maxM }
    return { y, m }
  }
  const goTo = (y, m) => setView(clamp(y, m))
  const show = () => { goTo(...yearMonth(value || today)); setOpen(true) }
  const close = () => { setOpen(false); field.current.focus() }
  const choose = (v) => { onChange(v); close() }

  const firstWeekday = new Date(view.y, view.m - 1, 1).getDay()
  const days = new Date(view.y, view.m, 0).getDate()

  return (
    <div className="dp" ref={box}
      onKeyDown={e => { if (open && e.key === 'Escape') close() }}
      onBlur={e => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false) }}>
      <button type="button" ref={field} className="dp-field" aria-label={`${label}: ${value ? fmtDate(value) : 'not selected'}`} aria-expanded={open} onClick={() => open ? setOpen(false) : show()}>
        <span className={value ? '' : 'muted'}>{value ? fmtDate(value) : 'Select date'}</span>
        <span aria-hidden="true">📅</span>
      </button>
      {open && (
        <div className="dp-pop" role="dialog" aria-label={`Choose ${label.toLowerCase()}`}>
          <div className="dp-head">
            <button type="button" className="small secondary" aria-label="Previous month" disabled={view.y === minY && view.m === minM} onClick={() => goTo(view.y, view.m - 1)}>‹</button>
            <select aria-label="Month" value={view.m} onChange={e => goTo(view.y, Number(e.target.value))}>
              {range(view.y === minY ? minM : 1, view.y === maxY ? maxM : 12).map(n => <option key={n} value={n}>{MONTHS[n - 1]}</option>)}
            </select>
            <select aria-label="Year" autoFocus value={view.y} onChange={e => goTo(Number(e.target.value), view.m)}>
              {range(minY, maxY).reverse().map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <button type="button" className="small secondary" aria-label="Next month" disabled={view.y === maxY && view.m === maxM} onClick={() => goTo(view.y, view.m + 1)}>›</button>
          </div>
          <div className="dp-grid">
            {WEEKDAYS.map(w => <span key={w} className="dp-weekday">{w}</span>)}
            {range(1, days).map(n => {
              const v = `${view.y}-${pad(view.m)}-${pad(n)}`
              return (
                <button key={n} type="button" disabled={v < first || v > last} aria-label={fmtDate(v)} aria-pressed={v === value}
                  className={'dp-day' + (v === value ? ' selected' : '') + (v === today ? ' today' : '')}
                  style={n === 1 ? { gridColumnStart: firstWeekday + 1 } : undefined} onClick={() => choose(v)}>{n}</button>
              )
            })}
          </div>
          {value && <button type="button" className="link" onClick={() => choose('')}>Clear date</button>}
        </div>
      )}
    </div>
  )
}
