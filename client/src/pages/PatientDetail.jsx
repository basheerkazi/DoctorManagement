import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, ageText, fmtDate, todayStr, fmtDateTime, money, RELATIONS, treatmentText } from '../api'
import PatientPicker from './PatientPicker'
import VaccinationPanel from './VaccinationPanel'
import DatePicker from './DatePicker'
import VisitSummary, { visitsBetween } from './VisitSummary'

export default function PatientDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const [h, setH] = useState(null)
  const [err, setErr] = useState('')
  const [linking, setLinking] = useState(false)
  const load = () => api.get(`/patients/${id}/history`).then(setH).catch(e => setErr(e.message))
  useEffect(() => { setLinking(false); load() }, [id]) // eslint-disable-line
  const fam = async (body, who = id) => { try { await api.put(`/patients/${who}/family`, body); setLinking(false); load() } catch (ex) { setErr(ex.message) } }
  const unlink = async () => { if (confirm('Remove this patient from the family?')) { await api.del(`/patients/${id}/family`); load() } }
  if (err) return <div className="error">{err}</div>
  if (!h) return <p>Loading...</p>
  const p = h.patient
  const remove = async () => {
    if (!confirm('Delete this patient?')) return
    try { await api.del('/patients/' + id); nav('/patients') } catch (ex) { setErr(ex.message) }
  }

  // From / To of the Visit Summary tab, kept in the address so it stays after coming back from printing
  // Both start as today. A cleared date stays in the address as empty, so it does not jump back to today.
  const from = sp.get('from') ?? todayStr(), to = sp.get('to') ?? todayStr()
  const setRange = (key, value) => setSp(prev => { const next = new URLSearchParams(prev); next.set(key, value); return next }, { replace: true })
  const inRange = visitsBetween(h.visits, from, to)

  // To add a feature later, add one entry here: its tab label and what it shows.
  const tabs = [
    { key: 'patient', label: 'Patient', render: () => <>
      <div className="card kv">
        <div>Age / Sex</div><div>{ageText(p)} {p.gender && '/ ' + p.gender}</div>
        <div>Phone</div><div>{p.phone}</div>
        <div>Address</div><div>{p.address}</div>
        <div>Blood group</div><div>{p.bloodGroup}</div>
        <div>Allergies</div><div style={{ color: p.allergies ? 'var(--danger)' : '' }}>{p.allergies}</div>
        <div>Chronic conditions</div><div>{p.chronicConditions}</div>
        <div>Notes</div><div>{p.notes}</div>
      </div>

      <div className="card">
        <div className="toolbar" style={{ marginBottom: 6 }}>
          <h2 style={{ margin: 0, flex: 1 }}>Family</h2>
          <Link className="btn small" to={'/patients/new?familyOf=' + p.id}>+ Add family member</Link>
          {!p.familyId && <button className="small secondary" onClick={() => setLinking(!linking)}>Link to existing family</button>}
          {p.familyId && !p.isFamilyHead && <button className="small secondary" onClick={() => fam({ isHead: true })}>Make family head</button>}
          {p.familyId && <button className="small secondary" onClick={unlink}>Remove from family</button>}
        </div>
        {linking && <div style={{ marginBottom: 10 }}><PatientPicker placeholder="Search any member of the family to join" onPick={o => fam({ linkToPatientId: o.id, isHead: false })} /></div>}
        {!p.familyId && !linking && <p className="muted" style={{ margin: 0 }}>Not linked to a family.</p>}
        {h.family.length > 0 && (
          <table>
            <thead><tr><th>ID</th><th>Name</th><th>Relation to head</th><th>Age / Sex</th><th>Phone</th></tr></thead>
            <tbody>{h.family.map(m => (
              <tr key={m.id} style={m.id === p.id ? { background: 'var(--primary-soft)' } : {}}>
                <td>{m.patientCode}</td>
                <td>{m.id === p.id ? <strong>{m.fullName}</strong> : <Link to={'/patients/' + m.id}>{m.fullName}</Link>} {m.isFamilyHead && <span className="badge Completed">Head</span>}</td>
                <td>{m.isFamilyHead ? 'Self'
                  : <select value={m.relationToHead} onChange={e => fam({ isHead: false, relation: e.target.value }, m.id)} style={{ width: 160 }}><option value=""></option>{RELATIONS.map(r => <option key={r}>{r}</option>)}</select>}</td>
                <td>{ageText(m)} {m.gender && '/ ' + m.gender}</td>
                <td>{m.phone}</td>
              </tr>))}
            </tbody>
          </table>
        )}
      </div>
    </> },

    { key: 'history', label: 'History', count: h.visits.length, render: () => <>
      <h2 style={{ marginTop: 0 }}>Visit history ({h.visits.length})</h2>
      {h.visits.length === 0 && <p className="muted">No visits yet.</p>}
      {h.visits.map(v => (
        <div className="card" key={v.id}>
          <div className="toolbar" style={{ marginBottom: 6 }}>
            <strong style={{ flex: 1 }}>{fmtDateTime(v.visitDate)} {v.diagnosis && '· ' + v.diagnosis}</strong>
            <Link className="btn small secondary" to={`/visits/${v.id}/edit`}>Edit</Link>
            <Link className="btn small secondary" to={`/print/prescription/${v.id}`}>Print Rx</Link>
            <Link className="btn small secondary" to={`/bills/new?patientId=${p.id}&visitId=${v.id}`}>Bill</Link>
          </div>
          {v.complaints && <div><span className="muted">Complaints:</span> {v.complaints}</div>}
          {(v.bloodPressure || v.pulse || v.temperature || v.weight || v.spO2) && (
            <div className="muted">BP {v.bloodPressure || '-'} · Pulse {v.pulse || '-'} · Temp {v.temperature || '-'} · Wt {v.weight || '-'} · SpO2 {v.spO2 || '-'}</div>
          )}
          {v.items.length > 0 && <div style={{ marginTop: 6 }}>{v.items.map(i => <div key={i.id} style={{ whiteSpace: 'pre-wrap' }}>• {i.medicineName} {treatmentText(i)}{i.days ? ` (${i.days} days)` : ''}</div>)}</div>}
          {v.advice && <div style={{ marginTop: 6 }}><span className="muted">Advice:</span> {v.advice}</div>}
          {v.followUpDate && <div><span className="muted">Follow-up:</span> {fmtDate(v.followUpDate)}</div>}
        </div>
      ))}

      <h2>Bills ({h.bills.length})</h2>
      {h.bills.length === 0 && <p className="muted">No bills yet.</p>}
      {h.bills.length > 0 && (
        <table><thead><tr><th>Bill no</th><th>Date</th><th className="num">Total</th><th className="num">Paid</th><th></th></tr></thead>
          <tbody>{h.bills.map(b => (
            <tr key={b.id}><td>{b.billNo}</td><td>{fmtDate(b.billDate)}</td><td className="num">{money(b.total)}</td><td className="num">{money(b.paidAmount)}</td>
              <td><Link to={'/print/receipt/' + b.id}>Receipt</Link></td></tr>))}
          </tbody></table>
      )}
    </> },

    { key: 'summary', label: 'Visit Summary', render: () => (
      <div className="card">
        <div className="toolbar summary-filter">
          <h2 style={{ margin: 0, flex: 1 }}>Visit summary ({inRange.length})</h2>
          <div style={{ width: 170 }}><label>From date</label><DatePicker label="From date" value={from} onChange={v => setRange('from', v)} /></div>
          <div style={{ width: 170 }}><label>To date</label><DatePicker label="To date" value={to} onChange={v => setRange('to', v)} min={from || undefined} /></div>
          {inRange.length > 0 && <Link className="btn summary-print" to={`/print/history/${p.id}?${new URLSearchParams({ from, to })}`}>Print</Link>}
        </div>
        <VisitSummary visits={inRange} />
      </div>
    ) },

    { key: 'vaccinations', label: 'Vaccinations', count: h.vaccinationCount, render: () => <VaccinationPanel patientId={p.id} onChange={load} /> },
  ]
  const active = tabs.find(t => t.key === sp.get('tab')) || tabs[0]
  const pick = (key) => setSp(key === tabs[0].key ? {} : { tab: key }, { replace: true })
  const onTabKey = (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = tabs[(tabs.indexOf(active) + step + tabs.length) % tabs.length]
    pick(next.key)
    document.getElementById('tab-' + next.key)?.focus()
  }

  return (
    <>
      <div className="toolbar">
        <h1>{p.fullName} <span className="muted" style={{ fontSize: 14 }}>{p.patientCode}</span></h1>
        <Link className="btn" to={'/visits/new?patientId=' + p.id}>+ New visit</Link>
        <Link className="btn secondary" to={'/bills/new?patientId=' + p.id}>+ New bill</Link>
        <Link className="btn secondary" to={`/patients/${p.id}/edit`}>Edit</Link>
        {h.visits.length === 0 && h.bills.length === 0 && !h.vaccinationCount && <button className="danger" onClick={remove}>Delete</button>}
      </div>
      {p.allergies && <div className="error">Allergies: {p.allergies}</div>}

      <div className="tabs" role="tablist" onKeyDown={onTabKey}>
        {tabs.map(t => (
          <button key={t.key} id={'tab-' + t.key} type="button" role="tab" aria-selected={t === active} aria-controls="tab-panel"
            tabIndex={t === active ? 0 : -1} className={t === active ? 'active' : ''} onClick={() => pick(t.key)}>
            {t.label}{t.count > 0 && <span className="tab-count">{t.count}</span>}
          </button>
        ))}
      </div>
      <div id="tab-panel" role="tabpanel" aria-labelledby={'tab-' + active.key}>{active.render()}</div>
    </>
  )
}
