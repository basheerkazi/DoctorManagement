import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, ageText, fmtDate, todayStr } from '../api'
import PatientPicker from './PatientPicker'
import { VisitEditor } from './VisitForm'

// OPD screen: today's queue on the left, patient summary and consultation on the right.
export default function Opd() {
  const [sp, setSp] = useSearchParams()
  const [queue, setQueue] = useState([])
  const [showAll, setShowAll] = useState(false)
  const [selectedId, setSelectedId] = useState(Number(sp.get('appt')) || null)
  const [history, setHistory] = useState(null)
  const [saved, setSaved] = useState(null) // visit just saved
  const [err, setErr] = useState('')

  const loadQueue = () => api.get('/appointments?date=' + todayStr()).then(setQueue).catch(e => setErr(e.message))
  useEffect(() => { loadQueue(); const t = setInterval(loadQueue, 30000); return () => clearInterval(t) }, [])

  const selected = queue.find(a => a.id === selectedId)
  useEffect(() => {
    setHistory(null)
    if (selected) api.get(`/patients/${selected.patientId}/history`).then(setHistory).catch(e => setErr(e.message))
  }, [selected?.patientId, selectedId]) // eslint-disable-line

  const select = (a) => { setSaved(null); setSelectedId(a.id); setSp(a ? { appt: a.id } : {}) }
  const waiting = queue.filter(a => a.status === 'Scheduled')
  const shown = showAll ? queue : waiting

  const addWalkIn = async (p) => {
    setErr('')
    try {
      const a = await api.post('/appointments', { patientId: p.id, date: todayStr(), reason: 'Walk-in' })
      await loadQueue(); select(a)
    } catch (ex) { setErr(ex.message) }
  }
  const onSaved = async (visit, andPrint) => {
    setSaved(visit)
    if (andPrint) window.open('/print/prescription/' + visit.id, '_blank')
    await loadQueue()
  }
  const nextPatient = () => {
    const next = queue.find(a => a.status === 'Scheduled' && a.id !== selectedId)
    if (next) select(next); else { setSaved(null); setSelectedId(null); setSp({}) }
  }

  const p = history?.patient
  return (
    <div className="opd">
      <div className="opd-queue">
        <div className="toolbar" style={{ marginBottom: 8 }}>
          <h1 style={{ fontSize: 18 }}>OPD queue</h1>
          <span className="muted">{waiting.length} waiting</span>
        </div>
        <div style={{ marginBottom: 8 }}><PatientPicker placeholder="Walk-in: search patient" onPick={addWalkIn} /></div>
        <div className="toolbar" style={{ fontSize: 13 }}>
          <Link to="/patients/new">+ New patient</Link>
          <span style={{ flex: 1 }} />
          <button className="link" onClick={() => setShowAll(!showAll)}>{showAll ? 'Show waiting only' : 'Show all today'}</button>
        </div>
        {err && <div className="error">{err}</div>}
        {shown.length === 0 && <p className="muted">{showAll ? 'No appointments today.' : 'No one waiting.'}</p>}
        {shown.map(a => (
          <div key={a.id} className={'opd-item' + (a.id === selectedId ? ' active' : '')} onClick={() => select(a)}>
            <div className="tok">#{a.tokenNo}</div>
            <div style={{ flex: 1 }}>
              <div><strong>{a.patient?.fullName}</strong></div>
              <div className="muted" style={{ fontSize: 12 }}>{a.patient?.patientCode} {a.reason && '· ' + a.reason}</div>
            </div>
            {a.status !== 'Scheduled' && <span className={'badge ' + a.status}>{a.status}</span>}
          </div>
        ))}
      </div>

      <div className="opd-main">
        {!selected && <div className="card"><p className="muted" style={{ margin: 0 }}>Pick a patient from the queue, or search a walk-in patient on the left.</p></div>}

        {selected && p && (
          <div className="card opd-summary">
            <div className="toolbar" style={{ marginBottom: 4 }}>
              <h1 style={{ fontSize: 20 }}>#{selected.tokenNo} · {p.fullName} <span className="muted" style={{ fontSize: 14 }}>{p.patientCode} · {ageText(p)} {p.gender} {p.bloodGroup && '· ' + p.bloodGroup}</span></h1>
              <Link className="btn small secondary" to={'/patients/' + p.id} target="_blank">Full history</Link>
            </div>
            {p.allergies && <div className="error" style={{ margin: '6px 0' }}>Allergies: {p.allergies}</div>}
            {p.chronicConditions && <div><span className="muted">Chronic:</span> {p.chronicConditions}</div>}
            {history.family.length > 1 && <div><span className="muted">Family:</span> {history.family.filter(m => m.id !== p.id).map(m => m.fullName + (m.relationToHead ? ` (${m.isFamilyHead ? 'Head' : m.relationToHead})` : m.isFamilyHead ? ' (Head)' : '')).join(', ')}</div>}
            {history.visits.length > 0 && (
              <details style={{ marginTop: 6 }}>
                <summary className="muted" style={{ cursor: 'pointer' }}>Previous visits ({history.visits.length}). Last: {fmtDate(history.visits[0].visitDate)}, {history.visits[0].diagnosis || 'no diagnosis'}</summary>
                {history.visits.slice(0, 5).map(v => (
                  <div key={v.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <strong>{fmtDate(v.visitDate)}</strong> {v.diagnosis && '· ' + v.diagnosis} {v.bloodPressure && <span className="muted"> · BP {v.bloodPressure}</span>}
                    {v.items.length > 0 && <div className="muted" style={{ fontSize: 13 }}>{v.items.map(i => `${i.medicineName} ${i.dosage}`).join(', ')}</div>}
                  </div>
                ))}
              </details>
            )}
          </div>
        )}

        {selected && p && saved && (
          <div className="card">
            <div className="ok">Consultation saved for {p.fullName}.</div>
            <div className="toolbar" style={{ marginBottom: 0 }}>
              <a className="btn" href={'/print/prescription/' + saved.id} target="_blank" rel="noreferrer">Print prescription</a>
              <Link className="btn secondary" to={`/bills/new?patientId=${p.id}&visitId=${saved.id}`}>Make bill</Link>
              <Link className="btn secondary" to={`/visits/${saved.id}/edit`}>Edit consultation</Link>
              <button onClick={nextPatient}>Next patient →</button>
            </div>
          </div>
        )}

        {selected && p && !saved && selected.status === 'Scheduled' && (
          <VisitEditor key={selected.id} patientId={p.id} appointmentId={selected.id} hideHeader onSaved={onSaved} />
        )}
        {selected && p && !saved && selected.status !== 'Scheduled' && (
          <div className="card">
            <p style={{ marginTop: 0 }}>This token is marked <span className={'badge ' + selected.status}>{selected.status}</span>.</p>
            {history.visits[0] && fmtDate(history.visits[0].visitDate) === fmtDate(new Date().toISOString()) && <>
              <a className="btn small" href={'/print/prescription/' + history.visits[0].id} target="_blank" rel="noreferrer">Print today's prescription</a>{' '}
              <Link className="btn small secondary" to={`/visits/${history.visits[0].id}/edit`}>Edit today's visit</Link>
            </>}
          </div>
        )}
      </div>
    </div>
  )
}
