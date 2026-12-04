import { useEffect, useState } from 'react'
import { api, fmtDate, todayStr } from '../api'
import DatePicker from './DatePicker'

const DOSES = ['Dose 1', 'Dose 2', 'Dose 3', 'Booster', 'Single dose']
const SITES = ['Left arm', 'Right arm', 'Left thigh', 'Right thigh', 'Oral', 'Other']
const VACCINE_FIELDS = ['brand', 'manufacturer', 'batchNo', 'manufactureDate', 'expiryDate']
const blank = () => ({
  vaccineName: '', brand: '', manufacturer: '', batchNo: '', manufactureDate: '', expiryDate: '',
  doseLabel: '', dateGiven: todayStr(), site: '', nextDueDate: '', notes: '',
})
const dayAfter = (date) => {
  const d = new Date(date + 'T00:00:00'); d.setDate(d.getDate() + 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Badge for the next dose date: [text, badge class] or null
const dueBadge = (date) => {
  if (!date) return null
  const days = Math.round((new Date(date) - new Date(todayStr())) / 86400000)
  if (days < 0) return ['Overdue', 'Cancelled']
  if (days <= 7) return [days === 0 ? 'Due today' : `Due in ${days} day${days === 1 ? '' : 's'}`, 'Scheduled']
  return null
}

// A patient's vaccination history, with a form to give a vaccine. Used on the patient page and in OPD.
// onChange runs after any add or delete; onGiven(record) only after a vaccine is recorded.
export default function VaccinationPanel({ patientId, onChange, onGiven }) {
  const [list, setList] = useState(null)
  const [recent, setRecent] = useState([]) // vaccines entered before, to fill in the details again
  const [adding, setAdding] = useState(false)
  const [f, setF] = useState(blank)
  const [added, setAdded] = useState(null) // vaccination just recorded, to offer printing
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api.get(`/patients/${patientId}/vaccinations`).then(setList).catch(e => setErr(e.message))
  useEffect(() => { setList(null); setAdding(false); setAdded(null); setErr(''); load() }, [patientId]) // eslint-disable-line

  const openForm = () => {
    setErr(''); setAdded(null); setF(blank()); setAdding(true)
    api.get('/vaccinations/recent').then(setRecent).catch(() => {})
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  // Picking a vaccine name used before fills in its latest brand, batch and dates, if those are still empty
  const setName = (e) => {
    const name = e.target.value
    const prev = recent.find(r => r.vaccineName.toLowerCase() === name.trim().toLowerCase())
    const empty = VACCINE_FIELDS.every(k => !f[k])
    setF(prev && empty
      ? { ...f, vaccineName: name, ...Object.fromEntries(VACCINE_FIELDS.map(k => [k, prev[k] || ''])) }
      : { ...f, vaccineName: name })
  }
  const setDate = (k) => (v) => setF(prev => {
    const next = { ...prev, [k]: v }
    if (next.nextDueDate && next.nextDueDate <= next.dateGiven) next.nextDueDate = '' // must stay after the date given
    if (next.expiryDate && next.manufactureDate && next.expiryDate <= next.manufactureDate) next.expiryDate = ''
    return next
  })
  const give = async (e) => {
    e.preventDefault(); setErr('')
    const missing = [['manufactureDate', 'Date of manufacture'], ['expiryDate', 'Expiry date'], ['dateGiven', 'Date given']].find(([k]) => !f[k])
    if (missing) { setErr(missing[1] + ' is required'); return }
    setBusy(true)
    try {
      const r = await api.post(`/patients/${patientId}/vaccinations`, { ...f, nextDueDate: f.nextDueDate || null })
      setAdded(r); setAdding(false); load(); onChange?.(); onGiven?.(r)
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const remove = async (x) => {
    if (!confirm(`Delete this vaccination record (${x.vaccineName}, ${fmtDate(x.dateGiven)})? Use this only for a mistake.`)) return
    setErr('')
    try { await api.del('/vaccinations/' + x.id); load(); onChange?.() } catch (ex) { setErr(ex.message) }
  }
  const today = todayStr()
  const minYear = `${Number(today.slice(0, 4)) - 130}-01-01`
  const names = [...new Set(recent.map(r => r.vaccineName))]

  return (
    <div className="card">
      <div className="toolbar" style={{ marginBottom: 6 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Vaccinations{list && ` (${list.length})`}</h2>
        {!adding && <button type="button" className="small" onClick={openForm}>+ Give vaccine</button>}
      </div>
      {err && <div className="error">{err}</div>}
      {added && (
        <div className="ok">Vaccination recorded: {added.vaccineName}.{' '}
          <a href={'/print/vaccination/' + added.id} target="_blank" rel="noreferrer">Print record</a></div>
      )}
      {adding && (
        <form onSubmit={give} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
          <div className="row">
            <div style={{ flex: 2 }}><label>Name of vaccine *</label>
              <input required autoFocus list="vax-names" autoComplete="off" value={f.vaccineName} onChange={setName} placeholder="e.g. Hepatitis B" /></div>
            <div><label>Brand</label><input value={f.brand} onChange={set('brand')} /></div>
            <div><label>Manufacturer</label><input value={f.manufacturer} onChange={set('manufacturer')} /></div>
            <div><label>Batch no *</label><input required value={f.batchNo} onChange={set('batchNo')} /></div>
          </div>
          <datalist id="vax-names">{names.map(n => <option key={n} value={n} />)}</datalist>
          <div className="row" style={{ marginTop: 12 }}>
            <div><label>Date of manufacture *</label><DatePicker label="Date of manufacture" value={f.manufactureDate} onChange={setDate('manufactureDate')} min={minYear} max={f.dateGiven || today} /></div>
            <div><label>Expiry date *</label><DatePicker label="Expiry date" value={f.expiryDate} onChange={setDate('expiryDate')} min={f.manufactureDate ? dayAfter(f.manufactureDate) : undefined} /></div>
            <div><label>Dose</label><input list="vax-doses" value={f.doseLabel} onChange={set('doseLabel')} placeholder="Dose 1" /></div>
            <div><label>Site</label>
              <select value={f.site} onChange={set('site')}><option value=""></option>{SITES.map(s => <option key={s}>{s}</option>)}</select></div>
          </div>
          <datalist id="vax-doses">{DOSES.map(d => <option key={d} value={d} />)}</datalist>
          <div className="row" style={{ marginTop: 12 }}>
            <div><label>Date given *</label><DatePicker label="Date given" value={f.dateGiven} onChange={setDate('dateGiven')} min={minYear} max={today} /></div>
            <div><label>Next dose due</label><DatePicker label="Next dose due" value={f.nextDueDate} onChange={setDate('nextDueDate')} min={dayAfter(f.dateGiven || today)} /></div>
            <div style={{ flex: 2 }}><label>Notes</label><input value={f.notes} onChange={set('notes')} placeholder="Reaction, remarks" /></div>
          </div>
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            <button disabled={busy}>Save vaccination</button>
            <button type="button" className="secondary" onClick={() => { setAdding(false); setErr('') }}>Cancel</button>
          </div>
        </form>
      )}
      {list && list.length === 0 && !adding && <p className="muted" style={{ margin: 0 }}>No vaccinations recorded.</p>}
      {list && list.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead><tr><th>Date given</th><th>Vaccine</th><th>Mfg / expiry</th><th>Dose / site</th><th>Next due</th><th></th></tr></thead>
            <tbody>{list.map(x => {
              const due = dueBadge(x.nextDueDate)
              return (
                <tr key={x.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(x.dateGiven)}</td>
                  <td><strong>{x.vaccineName}</strong>
                    <div className="muted">{[x.brand, x.manufacturer !== x.brand && x.manufacturer, x.batchNo && 'Batch ' + x.batchNo].filter(Boolean).join(' · ')}</div>
                    {x.notes && <div className="muted">{x.notes}</div>}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(x.manufactureDate)}<br />{fmtDate(x.expiryDate)}</td>
                  <td>{x.doseLabel}{x.doseLabel && x.site && <br />}{x.site}</td>
                  <td>{fmtDate(x.nextDueDate)}{due && <div><span className={'badge ' + due[1]}>{due[0]}</span></div>}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <a className="btn small secondary" href={'/print/vaccination/' + x.id} target="_blank" rel="noreferrer">Print</a>{' '}
                    <button type="button" className="small secondary" onClick={() => remove(x)}>Delete</button>
                  </td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}
