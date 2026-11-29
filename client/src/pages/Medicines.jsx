import { useEffect, useState } from 'react'
import { api } from '../api'

const blank = { name: '', genericName: '', form: 'Tablet', strength: '', defaultDosage: '', defaultTiming: '', defaultDays: '', isActive: true }

export default function Medicines() {
  const [q, setQ] = useState('')
  const [list, setList] = useState([])
  const [m, setM] = useState(blank)
  const [err, setErr] = useState('')
  const load = () => api.get('/medicines?all=true&q=' + encodeURIComponent(q)).then(setList).catch(e => setErr(e.message))
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [q]) // eslint-disable-line
  const set = (k) => (e) => setM({ ...m, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault(); setErr('')
    const body = { ...m, defaultDays: m.defaultDays === '' ? null : Number(m.defaultDays) }
    try { m.id ? await api.put('/medicines/' + m.id, body) : await api.post('/medicines', body); setM(blank); load() }
    catch (ex) { setErr(ex.message) }
  }
  const toggle = async (x) => { await api.put('/medicines/' + x.id, { ...x, isActive: !x.isActive }); load() }
  return (
    <>
      <h1>Medicine list</h1>
      {err && <div className="error">{err}</div>}
      <form className="card" onSubmit={save}>
        <div className="row">
          <div style={{ flex: 2 }}><label>Brand / name *</label><input required value={m.name} onChange={set('name')} /></div>
          <div style={{ flex: 2 }}><label>Generic</label><input value={m.genericName} onChange={set('genericName')} /></div>
          <div><label>Form</label><select value={m.form} onChange={set('form')}>{['Tablet', 'Capsule', 'Syrup', 'Injection', 'Ointment', 'Drops', 'Inhaler', 'Sachet', 'Other'].map(f => <option key={f}>{f}</option>)}</select></div>
          <div><label>Strength</label><input value={m.strength} onChange={set('strength')} /></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div><label>Default dosage</label><input value={m.defaultDosage} onChange={set('defaultDosage')} placeholder="1-0-1" /></div>
          <div><label>Default timing</label><input value={m.defaultTiming} onChange={set('defaultTiming')} placeholder="After food" /></div>
          <div><label>Default days</label><input type="number" min="0" value={m.defaultDays ?? ''} onChange={set('defaultDays')} /></div>
          <div className="shrink"><button>{m.id ? 'Update' : 'Add'}</button></div>
          {m.id && <div className="shrink"><button type="button" className="secondary" onClick={() => setM(blank)}>Cancel</button></div>}
        </div>
      </form>
      <div className="card"><input placeholder="Search medicines" value={q} onChange={e => setQ(e.target.value)} /></div>
      <table>
        <thead><tr><th>Name</th><th>Generic</th><th>Form</th><th>Strength</th><th>Default</th><th>Status</th><th></th></tr></thead>
        <tbody>{list.map(x => (
          <tr key={x.id} style={{ opacity: x.isActive ? 1 : .5 }}>
            <td>{x.name}</td><td>{x.genericName}</td><td>{x.form}</td><td>{x.strength}</td>
            <td>{x.defaultDosage} {x.defaultTiming} {x.defaultDays ? `× ${x.defaultDays}d` : ''}</td>
            <td>{x.isActive ? 'Active' : 'Hidden'}</td>
            <td style={{ whiteSpace: 'nowrap' }}><button className="small secondary" onClick={() => setM({ ...x, defaultDays: x.defaultDays ?? '' })}>Edit</button>{' '}
              <button className="small secondary" onClick={() => toggle(x)}>{x.isActive ? 'Hide' : 'Show'}</button></td>
          </tr>))}
        </tbody>
      </table>
    </>
  )
}
