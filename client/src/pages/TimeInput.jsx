// 12-hour time picker: hour, minute and AM / PM. value and onChange use 24-hour "HH:mm" ('' = no time).
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1)
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

const split = (v) => {
  if (!v) return { h: '', m: '', ap: '' }
  const [hh, mm] = v.split(':').map(Number)
  return { h: String(hh % 12 || 12), m: String(mm).padStart(2, '0'), ap: hh < 12 ? 'AM' : 'PM' }
}

export default function TimeInput({ value, onChange, label = 'Time' }) {
  const t = split(value)
  const change = (part) => (e) => {
    const next = { ...t, [part]: e.target.value }
    if (!next.h) { onChange(''); return } // no hour = no time
    const h12 = Number(next.h) % 12
    // First pick of an hour: guess clinic hours (8–11 morning, 12–7 afternoon / evening)
    const ap = next.ap || (h12 >= 8 ? 'AM' : 'PM')
    onChange(`${String(ap === 'PM' ? h12 + 12 : h12).padStart(2, '0')}:${next.m || '00'}`)
  }
  // Minutes not on a 5-minute step (e.g. saved earlier) stay selectable
  const minutes = t.m && !MINUTES.includes(t.m) ? [...MINUTES, t.m].sort() : MINUTES
  return (
    <div className="time-input" role="group" aria-label={label}>
      <select aria-label={label + ' hour'} value={t.h} onChange={change('h')}>
        <option value="">--</option>
        {HOURS.map(h => <option key={h} value={h}>{h}</option>)}
      </select>
      <span>:</span>
      <select aria-label={label + ' minutes'} value={t.m} onChange={change('m')} disabled={!t.h}>
        {!t.h && <option value="">--</option>}
        {minutes.map(m => <option key={m} value={m}>{m}</option>)}
      </select>
      <select aria-label={label + ' AM or PM'} value={t.ap} onChange={change('ap')} disabled={!t.h}>
        {!t.h && <option value="">--</option>}
        <option>AM</option><option>PM</option>
      </select>
      {t.h && <button type="button" className="link" onClick={() => onChange('')} title="Clear time" aria-label="Clear time">✕</button>}
    </div>
  )
}
