import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, ageText, fmtDate } from '../api'

const blankItem = () => ({ medicineName: '', dosage: '', timing: '', days: '', quantity: '', instructions: '' })
const empty = { complaints: '', examination: '', bloodPressure: '', pulse: '', temperature: '', weight: '', spO2: '', diagnosis: '', investigations: '', advice: '', followUpDate: '', items: [blankItem()] }

function MedicineInput({ value, onChange, onPick }) {
  const [list, setList] = useState([])
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1) // highlighted suggestion, -1 = none
  const listRef = useRef(null)
  useEffect(() => {
    setActive(-1)
    if (!open || value.trim().length < 1) { setList([]); return }
    let stale = false
    const t = setTimeout(() => api.get('/medicines?q=' + encodeURIComponent(value)).then(r => { if (!stale) { setList(r); setActive(-1) } }).catch(() => {}), 200)
    return () => { stale = true; clearTimeout(t) }
  }, [value, open])
  useEffect(() => { listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])
  const showing = open && list.length > 0
  const choose = (m) => { onPick(m); setOpen(false) }
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!showing) { if (value.trim()) { e.preventDefault(); setOpen(true) } return }
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive(a => a < 0 ? (step > 0 ? 0 : list.length - 1) : (a + step + list.length) % list.length)
    } else if ((e.key === 'Enter' || e.key === 'Tab') && showing && list[active]) {
      if (e.key === 'Enter') e.preventDefault() // Tab still moves on to Dosage
      choose(list[active])
    } else if (e.key === 'Escape' && open) {
      e.preventDefault(); setOpen(false)
    }
  }
  return (
    <div className="suggest">
      <input value={value} onChange={e => { onChange(e.target.value); setOpen(true) }} onKeyDown={onKeyDown} onBlur={() => setTimeout(() => setOpen(false), 150)} placeholder="Medicine" autoComplete="off" />
      {showing && (
        <ul ref={listRef}>{list.map((m, i) => <li key={m.id} className={i === active ? 'active' : undefined} onMouseEnter={() => setActive(i)} onMouseDown={() => choose(m)}>{m.name} <span className="muted">{m.form} {m.strength}</span></li>)}</ul>
      )}
    </div>
  )
}

// Route page: /visits/new?patientId=..&appointmentId=..  and  /visits/:id/edit
export default function VisitForm() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  return <VisitEditor visitId={id} patientId={Number(sp.get('patientId')) || null} appointmentId={sp.get('appointmentId')}
    onSaved={(r, andPrint) => nav(andPrint ? '/print/prescription/' + r.id : '/patients/' + r.patientId)}
    onCancel={() => nav(-1)} />
}

// Consultation form, also used inside the OPD screen.
export function VisitEditor({ visitId, patientId: initialPatientId, appointmentId, onSaved, onCancel, hideHeader }) {
  const id = visitId
  const [patientId, setPatientId] = useState(initialPatientId)
  const [patient, setPatient] = useState(null)
  const [lastVisit, setLastVisit] = useState(null)
  const [v, setV] = useState(empty)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (id) api.get('/visits/' + id).then(x => {
      setPatientId(x.patientId)
      setV({ ...empty, ...x, followUpDate: x.followUpDate || '', items: x.items.length ? x.items.map(i => ({ ...i, days: i.days ?? '' })) : [blankItem()] })
    }).catch(e => setErr(e.message))
  }, [id])
  useEffect(() => {
    if (!patientId) return
    api.get(`/patients/${patientId}/history`).then(h => {
      setPatient(h.patient)
      setLastVisit(h.visits.find(x => String(x.id) !== id) || null)
    }).catch(e => setErr(e.message))
  }, [patientId, id])

  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const setItem = (idx, patch) => setV({ ...v, items: v.items.map((it, i) => i === idx ? { ...it, ...patch } : it) })
  const addItem = () => setV({ ...v, items: [...v.items, blankItem()] })
  const removeItem = (idx) => setV({ ...v, items: v.items.filter((_, i) => i !== idx) })
  const copyLast = () => lastVisit && setV({ ...v, items: lastVisit.items.map(i => ({ ...i, id: 0, days: i.days ?? '' })) })

  const save = async (andPrint) => {
    setErr(''); setBusy(true)
    const body = {
      ...v, patientId, followUpDate: v.followUpDate || null,
      items: v.items.map(i => ({ ...i, days: i.days === '' ? null : Number(i.days) })),
    }
    if (!id) delete body.visitDate
    try {
      const r = id ? await api.put('/visits/' + id, body) : await api.post('/visits' + (appointmentId ? '?appointmentId=' + appointmentId : ''), body)
      onSaved(r, andPrint)
    } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  if (!patientId) return <div className="error">No patient selected. Open a patient and click "New visit".</div>
  return (
    <>
      {!hideHeader && <h1>{id ? 'Edit visit' : 'New visit'}{patient && <> · <Link to={'/patients/' + patient.id}>{patient.fullName}</Link> <span className="muted" style={{ fontSize: 14 }}>{ageText(patient)} {patient.gender}</span></>}</h1>}
      {err && <div className="error">{err}</div>}
      {!hideHeader && patient?.allergies && <div className="error">Allergies: {patient.allergies}</div>}
      {!hideHeader && lastVisit && <p className="muted">Last visit {fmtDate(lastVisit.visitDate)}: {lastVisit.diagnosis || 'no diagnosis noted'}</p>}

      <div className="card">
        <div className="row">
          <div><label>BP</label><input value={v.bloodPressure} onChange={set('bloodPressure')} placeholder="120/80" /></div>
          <div><label>Pulse</label><input value={v.pulse} onChange={set('pulse')} /></div>
          <div><label>Temp</label><input value={v.temperature} onChange={set('temperature')} placeholder="98.6 F" /></div>
          <div><label>Weight (kg)</label><input value={v.weight} onChange={set('weight')} /></div>
          <div><label>SpO2</label><input value={v.spO2} onChange={set('spO2')} /></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div><label>Complaints</label><textarea value={v.complaints} onChange={set('complaints')} autoFocus /></div>
          <div><label>Examination findings</label><textarea value={v.examination} onChange={set('examination')} /></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div><label>Diagnosis</label><input value={v.diagnosis} onChange={set('diagnosis')} /></div>
          <div><label>Investigations advised</label><input value={v.investigations} onChange={set('investigations')} placeholder="CBC, X-ray..." /></div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar"><h2 style={{ margin: 0, flex: 1 }}>Prescription</h2>
          {lastVisit?.items?.length > 0 && <button type="button" className="small secondary" onClick={copyLast}>Copy last prescription</button>}
        </div>
        <table>
          <thead><tr><th style={{ width: '30%' }}>Medicine</th><th>Dosage</th><th>When</th><th style={{ width: 70 }}>Days</th><th style={{ width: 80 }}>Qty</th><th>Instructions</th><th></th></tr></thead>
          <tbody>
            {v.items.map((it, idx) => (
              <tr key={idx}>
                <td><MedicineInput value={it.medicineName} onChange={val => setItem(idx, { medicineName: val })}
                  onPick={m => setItem(idx, { medicineName: m.name, dosage: it.dosage || m.defaultDosage, timing: it.timing || m.defaultTiming, days: it.days || (m.defaultDays ?? '') })} /></td>
                <td><input list="dosages" value={it.dosage} onChange={e => setItem(idx, { dosage: e.target.value })} placeholder="1-0-1" /></td>
                <td><input list="timings" value={it.timing} onChange={e => setItem(idx, { timing: e.target.value })} /></td>
                <td><input type="number" min="0" value={it.days} onChange={e => setItem(idx, { days: e.target.value })} /></td>
                <td><input value={it.quantity} onChange={e => setItem(idx, { quantity: e.target.value })} /></td>
                <td><input value={it.instructions} onChange={e => setItem(idx, { instructions: e.target.value })} /></td>
                <td><button type="button" className="small secondary" onClick={() => removeItem(idx)}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <datalist id="dosages">{['1-0-0', '0-1-0', '0-0-1', '1-0-1', '1-1-1', '1-1-1-1', 'SOS', 'Once a week'].map(x => <option key={x} value={x} />)}</datalist>
        <datalist id="timings">{['After food', 'Before food', 'Empty stomach', 'At bedtime', 'With food'].map(x => <option key={x} value={x} />)}</datalist>
        <div style={{ marginTop: 8 }}><button type="button" className="small secondary" onClick={addItem}>+ Add medicine</button></div>
      </div>

      <div className="card">
        <div className="row">
          <div style={{ flex: 3 }}><label>Advice</label><textarea value={v.advice} onChange={set('advice')} placeholder="Diet, rest, precautions..." /></div>
          <div><label>Follow-up date</label><input type="date" value={v.followUpDate} onChange={set('followUpDate')} /></div>
        </div>
      </div>

      <div className="toolbar">
        <button disabled={busy} onClick={() => save(true)}>Save and print prescription</button>
        <button disabled={busy} className="secondary" onClick={() => save(false)}>Save only</button>
        {onCancel && <button className="secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </>
  )
}
