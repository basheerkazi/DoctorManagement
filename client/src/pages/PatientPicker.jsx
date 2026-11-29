import { useEffect, useState } from 'react'
import { api } from '../api'

// Search box that lets you pick a patient by name, phone or ID.
export default function PatientPicker({ onPick, placeholder = 'Search patient by name, phone or ID' }) {
  const [q, setQ] = useState('')
  const [list, setList] = useState([])
  useEffect(() => {
    if (q.trim().length < 2) { setList([]); return }
    const t = setTimeout(() => api.get('/patients?take=15&q=' + encodeURIComponent(q)).then(setList).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [q])
  return (
    <div className="suggest">
      <input value={q} placeholder={placeholder} onChange={e => setQ(e.target.value)} />
      {list.length > 0 && (
        <ul>
          {list.map(p => (
            <li key={p.id} onClick={() => { onPick(p); setQ(''); setList([]) }}>
              {p.fullName} <span className="muted">{p.patientCode} {p.phone && '· ' + p.phone}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
