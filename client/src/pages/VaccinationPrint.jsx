import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ageText, fmtDate } from '../api'
import PrintHeader from './PrintHeader'

// Printout of one vaccine given to a patient, on plain A4 paper (the clinic header is printed too).
export default function VaccinationPrint() {
  const { id } = useParams()
  const nav = useNavigate()
  const [v, setV] = useState(null)
  const [s, setS] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    Promise.all([api.get('/vaccinations/' + id), api.get('/settings')]).then(([a, c]) => { setV(a); setS(c) }).catch(e => setErr(e.message))
  }, [id])
  if (err) return <div className="error">{err}</div>
  if (!v || !s) return <p>Loading...</p>
  const p = v.patient
  const rows = [
    ['Vaccine', <strong key="n">{v.vaccineName}</strong>],
    ['Brand', v.brand],
    ['Manufacturer', v.manufacturer],
    ['Batch no', v.batchNo],
    ['Date of manufacture', fmtDate(v.manufactureDate)],
    ['Expiry date', fmtDate(v.expiryDate)],
    ['Dose', v.doseLabel],
    ['Site', v.site],
    ['Date given', <strong key="d">{fmtDate(v.dateGiven)}</strong>],
    ['Next dose due', fmtDate(v.nextDueDate)],
  ].filter(r => r[1])
  return (
    <>
      <div className="print-actions">
        <button onClick={() => window.print()}>Print</button>
        <button className="secondary" onClick={() => nav('/patients/' + v.patientId + '?tab=vaccinations')}>Back to patient</button>
      </div>
      <div className="print-page" style={{ minHeight: 0 }}>
        <PrintHeader s={s} />
        <h2 style={{ textAlign: 'center', margin: '6px 0 12px' }}>VACCINATION RECORD</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
          <div>Patient: <strong>{p.fullName}</strong> ({p.patientCode})<br />{ageText(p)} {p.gender}{p.phone && <> · {p.phone}</>}</div>
          <div style={{ textAlign: 'right' }}>Date: <strong>{fmtDate(v.dateGiven)}</strong></div>
        </div>
        <table className="kv-table">
          <tbody>{rows.map(([k, val]) => <tr key={k}><th>{k}</th><td>{val}</td></tr>)}</tbody>
        </table>
        {v.notes && <p style={{ whiteSpace: 'pre-wrap' }}><strong>Notes:</strong> {v.notes}</p>}
        <div className="sign">______________________<br />{s.doctorName}</div>
      </div>
    </>
  )
}
