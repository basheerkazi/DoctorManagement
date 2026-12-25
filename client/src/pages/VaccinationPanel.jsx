import { useEffect, useState } from 'react'
import { api, fmtDate, todayStr } from '../api'
import DatePicker from './DatePicker'
import useConfirm from './ConfirmDialog'

const DOSES = ['Dose 1', 'Dose 2', 'Dose 3', 'Booster', 'Single dose']
const VACCINE_FIELDS = ['brand', 'manufacturer', 'batchNo', 'expiryDate']
let nextKey = 1
const blankItem = () => ({ key: nextKey++, vaccineName: '', brand: '', manufacturer: '', batchNo: '', expiryDate: '', doseLabel: '' })

// A patient's vaccination history, with a form to give one or more vaccines at a time.
// Vaccines given on the same day are one visit: they are listed together and printed on one page.
// Used on the patient page and in OPD. onChange runs after any add or delete; onGiven(records) after vaccines are recorded.
export default function VaccinationPanel({ patientId, onChange, onGiven }) {
  const [list, setList] = useState(null)
  const [recent, setRecent] = useState([]) // vaccines entered before, to fill in the details again
  const [adding, setAdding] = useState(false) // the form is open, to add or to edit
  const [editing, setEditing] = useState(null) // the record being corrected, or null when adding
  const [dateGiven, setDateGiven] = useState(todayStr)
  const [notes, setNotes] = useState('')
  const [items, setItems] = useState(() => [blankItem()])
  const [added, setAdded] = useState(null) // vaccines just recorded, to offer printing
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [ask, dialog] = useConfirm()

  const load = () => api.get(`/patients/${patientId}/vaccinations`).then(setList).catch(e => setErr(e.message))
  useEffect(() => { setList(null); setAdding(false); setAdded(null); setErr(''); load() }, [patientId]) // eslint-disable-line

  const openForm = () => {
    setErr(''); setAdded(null); setEditing(null); setDateGiven(todayStr()); setNotes(''); setItems([blankItem()]); setAdding(true)
    api.get('/vaccinations/recent').then(setRecent).catch(() => {})
  }
  const openEdit = (x) => {
    setErr(''); setAdded(null); setEditing(x); setDateGiven(x.dateGiven); setNotes(x.notes || '')
    const item = blankItem()
    for (const k of ['vaccineName', 'brand', 'manufacturer', 'batchNo', 'expiryDate', 'doseLabel']) item[k] = x[k] || ''
    setItems([item]); setAdding(true)
    api.get('/vaccinations/recent').then(setRecent).catch(() => {})
  }
  const patchItem = (key, patch) => setItems(prev => prev.map(it => it.key === key ? { ...it, ...patch } : it))
  const field = (key, k) => (e) => patchItem(key, { [k]: e.target.value })
  // Picking a vaccine name used before fills in its latest brand, batch and expiry, if those are still empty
  const setName = (key) => (e) => {
    const name = e.target.value
    const prev = recent.find(r => r.vaccineName.toLowerCase() === name.trim().toLowerCase())
    setItems(all => all.map(it => {
      if (it.key !== key) return it
      const empty = VACCINE_FIELDS.every(k => !it[k])
      return prev && empty
        ? { ...it, vaccineName: name, ...Object.fromEntries(VACCINE_FIELDS.map(k => [k, prev[k] || ''])) }
        : { ...it, vaccineName: name }
    }))
  }
  const setExpiry = (key) => (v) => patchItem(key, { expiryDate: v })
  const addRow = () => setItems(prev => [...prev, blankItem()])
  const removeRow = (key) => setItems(prev => prev.filter(it => it.key !== key))

  const give = async (e) => {
    e.preventDefault(); setErr('')
    if (!dateGiven) { setErr('Date given is required'); return }
    for (const [i, it] of items.entries()) {
      const missing = [['vaccineName', 'Name of vaccine'], ['batchNo', 'Batch no'], ['expiryDate', 'Expiry date']].find(([k]) => !it[k].trim())
      if (missing) { setErr((items.length > 1 ? `Vaccine ${i + 1}: ` : '') + missing[1] + ' is required'); return }
    }
    setBusy(true)
    try {
      const body = { dateGiven, notes, items: items.map(({ key, ...rest }) => rest) } // eslint-disable-line no-unused-vars
      if (editing) {
        await api.put('/vaccinations/' + editing.id, body)
        setAdding(false); load(); onChange?.()
      } else {
        const r = await api.post(`/patients/${patientId}/vaccinations`, body)
        setAdded(r); setAdding(false); load(); onChange?.(); onGiven?.(r)
      }
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  const remove = async (x) => {
    const ok = await ask({
      title: 'Delete vaccination record?',
      message: <><strong>{x.vaccineName}</strong> (batch {x.batchNo}) given on {fmtDate(x.dateGiven)} will be deleted. Use this only for a mistake.</>,
      confirmText: 'Delete',
    })
    if (!ok) return
    setErr('')
    try { await api.del('/vaccinations/' + x.id); if (editing?.id === x.id) setAdding(false); load(); onChange?.() } catch (ex) { setErr(ex.message) }
  }

  const today = todayStr()
  const minYear = `${Number(today.slice(0, 4)) - 130}-01-01`
  const names = [...new Set(recent.map(r => r.vaccineName))]
  // One group per day given; vaccines in the order they were added
  const groups = []
  for (const x of list || []) {
    const g = groups.find(g => g.date === x.dateGiven)
    if (g) g.items.push(x); else groups.push({ date: x.dateGiven, items: [x] })
  }
  groups.forEach(g => g.items.sort((a, b) => a.id - b.id))

  return (
    <div className="card">
      <div className="toolbar" style={{ marginBottom: 6 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Vaccinations{list && ` (${list.length})`}</h2>
        {!adding && <button type="button" className="small" onClick={openForm}>+ Give vaccine</button>}
      </div>
      {err && <div className="error">{err}</div>}
      {added && (
        <div className="ok">Vaccination recorded: {added.map(a => a.vaccineName).join(', ')}.{' '}
          <a href={'/print/vaccination/' + added[0].id} target="_blank" rel="noreferrer">Print record</a></div>
      )}
      {adding && (
        <form key={editing?.id || 'new'} onSubmit={give} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
          {editing && <h3 style={{ margin: '0 0 8px' }}>Edit {editing.vaccineName}</h3>}
          <div className="row">
            <div className="shrink"><label>Date given *</label><DatePicker label="Date given" value={dateGiven} onChange={setDateGiven} min={minYear} /></div>
            <div style={{ flex: 3 }}><label>Notes (for all vaccines {editing ? 'of this day' : 'below'})</label><input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Reaction, remarks" /></div>
          </div>
          <datalist id="vax-names">{names.map(n => <option key={n} value={n} />)}</datalist>
          <datalist id="vax-doses">{DOSES.map(d => <option key={d} value={d} />)}</datalist>
          {items.map((it, i) => (
            <div className="vax-row" key={it.key}>
              <div className="vax-row-head">
                <strong>{editing ? 'Vaccine' : `Vaccine ${i + 1}`}</strong>
                {items.length > 1 && <button type="button" className="link" onClick={() => removeRow(it.key)}>Remove</button>}
              </div>
              <div className="row">
                <div style={{ flex: 2 }}><label>Name of vaccine *</label>
                  <input required autoFocus list="vax-names" autoComplete="off" value={it.vaccineName} onChange={setName(it.key)} placeholder="e.g. Hepatitis B" /></div>
                <div><label>Brand</label><input value={it.brand} onChange={field(it.key, 'brand')} /></div>
                <div><label>Manufacturer</label><input value={it.manufacturer} onChange={field(it.key, 'manufacturer')} /></div>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <div><label>Batch no *</label><input required value={it.batchNo} onChange={field(it.key, 'batchNo')} /></div>
                <div><label>Expiry date *</label><DatePicker label={`Expiry date of vaccine ${i + 1}`} value={it.expiryDate} onChange={setExpiry(it.key)} /></div>
                <div><label>Dose</label><input list="vax-doses" value={it.doseLabel} onChange={field(it.key, 'doseLabel')} placeholder="Dose 1" /></div>
              </div>
            </div>
          ))}
          <div className="toolbar" style={{ marginTop: 12, marginBottom: 0 }}>
            {!editing && <button type="button" className="secondary" onClick={addRow}>+ Add another vaccine</button>}
            <span style={{ flex: 1 }} />
            <button disabled={busy}>{editing ? 'Save changes' : items.length > 1 ? `Save ${items.length} vaccinations` : 'Save vaccination'}</button>
            <button type="button" className="secondary" onClick={() => { setAdding(false); setErr('') }}>Cancel</button>
          </div>
        </form>
      )}
      {list && list.length === 0 && !adding && <p className="muted" style={{ margin: 0 }}>No vaccinations recorded.</p>}
      {groups.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead><tr><th>Date given</th><th>Vaccines</th><th></th></tr></thead>
            <tbody>{groups.map(g => {
              const notesText = [...new Set(g.items.map(x => x.notes).filter(Boolean))].join('; ')
              return (
                <tr key={g.date}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(g.date)}</td>
                  <td>
                    {g.items.map(x => (
                      <div key={x.id} className="vax-line">
                        <div>
                          <strong>{x.vaccineName}</strong>
                          <div className="muted">{[x.brand, x.manufacturer !== x.brand && x.manufacturer, 'Batch ' + x.batchNo, x.expiryDate && 'Expires ' + fmtDate(x.expiryDate), x.doseLabel].filter(Boolean).join(' · ')}</div>
                        </div>
                        <div className="row-actions" style={{ flexWrap: 'nowrap' }}>
                          <button type="button" className="small secondary" onClick={() => openEdit(x)} title="Edit this vaccine" aria-label={`Edit ${x.vaccineName}`}>Edit</button>
                          <button type="button" className="small secondary" onClick={() => remove(x)} title="Delete this vaccine" aria-label={`Delete ${x.vaccineName}`}>Delete</button>
                        </div>
                      </div>
                    ))}
                    {notesText && <div className="muted" style={{ marginTop: 4 }}>Notes: {notesText}</div>}
                  </td>
                  <td className="vax-print">
                    <a className="btn small secondary" href={'/print/vaccination/' + g.items[0].id} target="_blank" rel="noreferrer">Print</a>
                  </td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
      {dialog}
    </div>
  )
}
