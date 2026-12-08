import { useEffect, useState } from 'react'
import { api } from '../api'

// Search box that lets you pick a patient by name, phone or ID.
// Keyboard: ↑ ↓ move through the matches, Enter or Tab picks, Esc closes the list.
// Enter never submits the surrounding form.
export default function PatientPicker({ onPick, placeholder = 'Search patient by name, phone or ID' }) {
  const [q, setQ] = useState('')
  const [list, setList] = useState([])
  const [active, setActive] = useState(0)
  useEffect(() => {
    if (q.trim().length < 2) { setList([]); return }
    const t = setTimeout(() => api.get('/patients?take=15&q=' + encodeURIComponent(q)).then(r => { setList(r); setActive(0) }).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [q])

  const pick = (p) => { onPick(p); setQ(''); setList([]) }
  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault() // keep Enter from submitting the form this box sits in
      if (list[active]) pick(list[active])
    } else if (e.key === 'Tab' && list[active] && !e.shiftKey) {
      e.preventDefault(); pick(list[active])
    } else if (e.key === 'ArrowDown' && list.length) {
      e.preventDefault(); setActive((active + 1) % list.length)
    } else if (e.key === 'ArrowUp' && list.length) {
      e.preventDefault(); setActive((active - 1 + list.length) % list.length)
    } else if (e.key === 'Escape' && list.length) {
      e.preventDefault(); setList([])
    }
  }

  return (
    <div className="suggest">
      <input value={q} placeholder={placeholder} onChange={e => setQ(e.target.value)} onKeyDown={onKeyDown}
        role="combobox" aria-expanded={list.length > 0} aria-autocomplete="list" autoComplete="off" />
      {list.length > 0 && (
        <ul role="listbox">
          {list.map((p, i) => (
            <li key={p.id} role="option" aria-selected={i === active} className={i === active ? 'active' : ''}
              ref={i === active ? el => el?.scrollIntoView({ block: 'nearest' }) : undefined}
              onMouseEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => pick(p)}>
              {p.fullName} <span className="muted">{p.patientCode} {p.phone && '· ' + p.phone}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
