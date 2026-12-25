import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fmtDate, todayStr } from '../api'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
const pad = (n) => String(n).padStart(2, '0')
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const yearMonth = (date) => date.split('-').slice(0, 2).map(Number)

const toText = (iso) => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : ''
// "04122026" / "04-12-2026" / "4/12/2026" typed or pasted -> "04/12/2026" as far as it goes
const maskText = (raw) => {
  const d = raw.replace(/\D/g, '').slice(0, 8)
  return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}
// While typing, the slashes always show and the empty places are '_': "09/1_/____"
const MASK = '__/__/____'
const SLOTS = [0, 1, 3, 4, 6, 7, 8, 9] // where the 8 digits go in the mask
const fillMask = (digits) => { const m = MASK.split(''); [...digits].forEach((d, i) => { m[SLOTS[i]] = d }); return m.join('') }
const caretAt = (n) => n < 8 ? SLOTS[n] : MASK.length

// Full "DD/MM/YYYY" -> 'YYYY-MM-DD' if it is a real calendar date, else ''
const fromText = (t) => {
  if (!/^\d\d\/\d\d\/\d{4}$/.test(t)) return ''
  const [d, m, y] = t.split('/').map(Number)
  const dt = new Date(y, m - 1, d)
  return y >= 1900 && dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? `${y}-${pad(m)}-${pad(d)}` : ''
}

// A calendar with Month and Year dropdowns. value, onChange, min and max use 'YYYY-MM-DD' ('' = no value).
// Without min/max the years run from 20 years back to 20 years ahead.
// The date can be typed as DD/MM/YYYY or picked from the calendar (typeable={false}: calendar only).
// required: a date must stay chosen, so the calendar has no "Clear date".
export default function DatePicker({ label, value, onChange, min, max, typeable = true, required }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState({ y: 0, m: 1 })
  const [text, setText] = useState(() => toText(value))
  const box = useRef(null)
  const field = useRef(null)
  const input = useRef(null)
  const pop = useRef(null)
  const [focused, setFocused] = useState(false)

  // Follow outside changes to the value (e.g. cleared by the form), but not our own typing
  useEffect(() => { if (typeable && value !== fromText(text)) setText(toText(value)) }, [value]) // eslint-disable-line

  useEffect(() => {
    if (!open) return
    const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  // A field near the right edge of the window: line the calendar up with the field's right side, so it is not cut off
  useLayoutEffect(() => {
    const el = pop.current
    if (!el) return
    const place = () => {
      el.style.left = '0'; el.style.right = 'auto'
      if (el.getBoundingClientRect().right > document.documentElement.clientWidth - 8) { el.style.left = 'auto'; el.style.right = '0' }
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [open])
  // A date typed while the calendar is open: show its month
  useEffect(() => { if (open && value) goTo(...yearMonth(value)) }, [value]) // eslint-disable-line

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
  const choose = (v) => { onChange(v); setText(toText(v)); close() }

  // Typed text: tell the form the date once it is complete and inside the allowed range
  const iso = fromText(text)
  const problem = !typeable || text.length < 10 ? '' : !iso ? 'Not a valid date' : iso < first ? `On or after ${fmtDate(first)}` : iso > last ? `On or before ${fmtDate(last)}` : ''
  const digits = text.replace(/\D/g, '')
  const setDigits = (d) => {
    const t = maskText(d)
    setText(t)
    const v = fromText(t)
    onChange(v && v >= first && v <= last ? v : '')
  }
  // Keep the cursor just after the last digit typed
  const placeCaret = () => { const el = input.current; if (el && document.activeElement === el) { const p = caretAt(digits.length); el.setSelectionRange(p, p) } }
  useLayoutEffect(placeCaret, [text, focused]) // eslint-disable-line
  const selectedAll = (el) => el.selectionEnd - el.selectionStart > 0
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); show(); return }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (/^\d$/.test(e.key)) {
      e.preventDefault()
      const d = selectedAll(e.target) ? '' : digits
      if (d.length < 8) setDigits(d + e.key)
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault()
      setDigits(selectedAll(e.target) ? '' : digits.slice(0, -1))
    } else if (e.key.length === 1) e.preventDefault() // letters and other characters are not part of a date
  }
  // Paste, or typing on a phone keyboard: take the digits from what is there
  const type = (e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 8))
  const paste = (e) => { e.preventDefault(); setDigits(e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8)) }

  const firstWeekday = new Date(view.y, view.m - 1, 1).getDay()
  const days = new Date(view.y, view.m, 0).getDate()

  return (
    <div className="dp" ref={box}
      onKeyDown={e => { if (open && e.key === 'Escape') close() }}
      onBlur={e => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) setOpen(false) }}>
      {typeable ? (
        <div className={'dp-field dp-typed' + (problem ? ' invalid' : '')}>
          <input ref={input} inputMode="numeric" autoComplete="off" placeholder="DD/MM/YYYY"
            value={focused || digits ? fillMask(digits) : ''} onChange={type} onPaste={paste} onKeyDown={onKey}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onMouseUp={placeCaret}
            aria-label={label} aria-invalid={!!problem} />
          <button type="button" ref={field} className="dp-icon" aria-label={`Open calendar for ${label.toLowerCase()}`} aria-expanded={open} onClick={() => open ? setOpen(false) : show()}>📅</button>
        </div>
      ) : (
        <button type="button" ref={field} className="dp-field" aria-label={`${label}: ${value ? fmtDate(value) : 'not selected'}`} aria-expanded={open} onClick={() => open ? setOpen(false) : show()}>
          <span className={value ? '' : 'muted'}>{value ? fmtDate(value) : 'Select date'}</span>
          <span aria-hidden="true">📅</span>
        </button>
      )}
      {problem && <div className="dp-problem" role="alert">{problem}</div>}
      {open && (
        <div ref={pop} className="dp-pop" role="dialog" aria-label={`Choose ${label.toLowerCase()}`}>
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
          {value && !required && <button type="button" className="link" onClick={() => choose('')}>Clear date</button>}
        </div>
      )}
    </div>
  )
}
