import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ageText, fmtDate } from '../api'
import PadSheet from './PadSheet'

export default function PrescriptionPrint() {
  const { id } = useParams()
  const nav = useNavigate()
  const [v, setV] = useState(null)
  const [footer, setFooter] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => {
    Promise.all([api.get('/visits/' + id), api.get('/settings')]).then(([a, s]) => { setV(a); setFooter(s.prescriptionFooter) }).catch(e => setErr(e.message))
  }, [id])
  if (err) return <div className="error">{err}</div>
  if (!v) return <p>Loading...</p>
  const p = v.patient
  const vitals = [['BP', v.bloodPressure], ['Pulse', v.pulse], ['Temp', v.temperature], ['Wt', v.weight], ['SpO2', v.spO2]].filter(x => x[1])
  const actions = <>
    <button className="secondary" onClick={() => nav('/patients/' + v.patientId)}>Back to patient</button>
    <button className="secondary" onClick={() => nav(`/bills/new?patientId=${v.patientId}&visitId=${v.id}`)}>Make bill</button>
  </>
  return (
    <PadSheet actions={actions}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <div><strong>{p.fullName}</strong> ({p.patientCode}) · {ageText(p)} {p.gender}</div>
        <div style={{ whiteSpace: 'nowrap' }}>Date: {fmtDate(v.visitDate)}</div>
      </div>
      {vitals.length > 0 && <div style={{ marginTop: 4 }}>{vitals.map(([k, val]) => <span key={k} style={{ marginRight: 12 }}>{k}: {val}</span>)}</div>}
      {p.allergies && <div style={{ marginTop: 4 }}><strong>Allergies:</strong> {p.allergies}</div>}
      {v.complaints && <div style={{ marginTop: 4 }}><strong>Complaints:</strong> {v.complaints}</div>}
      {v.examination && <div style={{ marginTop: 4 }}><strong>Findings:</strong> {v.examination}</div>}
      {v.diagnosis && <div style={{ marginTop: 4 }}><strong>Diagnosis:</strong> {v.diagnosis}</div>}
      <div className="rx">℞</div>
      {v.items.length > 0 ? (
        <table>
          <thead><tr><th>#</th><th>Medicine</th><th>Dosage</th><th>When</th><th>Days</th><th>Qty</th></tr></thead>
          <tbody>{v.items.map((i, n) => (
            <tr key={i.id}><td>{n + 1}</td><td><strong>{i.medicineName}</strong>{i.instructions && <div className="muted">{i.instructions}</div>}</td>
              <td>{i.dosage}</td><td>{i.timing}</td><td>{i.days}</td><td>{i.quantity}</td></tr>))}
          </tbody>
        </table>
      ) : <p className="muted">No medicines prescribed.</p>}
      {v.investigations && <div style={{ marginTop: 8 }}><strong>Investigations:</strong> {v.investigations}</div>}
      {v.advice && <div style={{ marginTop: 6, whiteSpace: 'pre-wrap' }}><strong>Advice:</strong> {v.advice}</div>}
      {v.followUpDate && <div style={{ marginTop: 6 }}><strong>Next visit:</strong> {fmtDate(v.followUpDate)}</div>}
      <div className="sign">______________________<br />Signature</div>
      {footer && <div style={{ marginTop: 8, textAlign: 'center' }} className="muted">{footer}</div>}
    </PadSheet>
  )
}
