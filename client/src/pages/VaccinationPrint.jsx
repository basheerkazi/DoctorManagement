import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ageText, fmtDate } from '../api'
import PrintHeader from './PrintHeader'

// Printout of the vaccines given to a patient on one day, on plain A4 paper (the clinic header is printed too).
// The id is any one vaccination of that day; the others given the same day are printed with it.
// Shows only the name of each vaccine, its batch and its expiry date.
export default function VaccinationPrint() {
  const { id } = useParams()
  const nav = useNavigate()
  const [v, setV] = useState(null) // the vaccination opened (with the patient)
  const [given, setGiven] = useState(null) // all vaccines given that day
  const [s, setS] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    (async () => {
      const [one, clinic] = await Promise.all([api.get('/vaccinations/' + id), api.get('/settings')])
      const all = await api.get(`/patients/${one.patientId}/vaccinations`)
      setV(one); setS(clinic)
      setGiven(all.filter(x => x.dateGiven === one.dateGiven).sort((a, b) => a.id - b.id))
    })().catch(e => setErr(e.message))
  }, [id])
  if (err) return <div className="error">{err}</div>
  if (!v || !s || !given) return <p>Loading...</p>
  const p = v.patient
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
        <table className="vax-table">
          <thead><tr><th>Name of vaccine</th><th>Batch no</th><th>Expiry date</th></tr></thead>
          <tbody>
            {given.map(x => <tr key={x.id}><td><strong>{x.vaccineName}</strong></td><td>{x.batchNo}</td><td>{fmtDate(x.expiryDate)}</td></tr>)}
          </tbody>
        </table>
        <div className="sign">______________________<br />{s.doctorName}</div>
      </div>
    </>
  )
}
