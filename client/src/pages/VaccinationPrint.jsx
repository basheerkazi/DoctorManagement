import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ageText, fmtDate } from '../api'
import PadSheet from './PadSheet'

// Printout of the vaccines given to a patient on one day, on the same pre-printed A5 pad as the prescription.
// The id is any one vaccination of that day; the others given the same day are printed with it.
// Shows only the name of each vaccine, its batch and its expiry date.
export default function VaccinationPrint() {
  const { id } = useParams()
  const nav = useNavigate()
  const [v, setV] = useState(null) // the vaccination opened (with the patient)
  const [given, setGiven] = useState(null) // all vaccines given that day
  const [err, setErr] = useState('')
  useEffect(() => {
    (async () => {
      const one = await api.get('/vaccinations/' + id)
      const all = await api.get(`/patients/${one.patientId}/vaccinations`)
      setV(one)
      setGiven(all.filter(x => x.dateGiven === one.dateGiven).sort((a, b) => a.id - b.id))
    })().catch(e => setErr(e.message))
  }, [id])
  if (err) return <div className="error">{err}</div>
  if (!v || !given) return <p>Loading...</p>
  const p = v.patient
  const actions = <button className="secondary" onClick={() => nav('/patients/' + v.patientId + '?tab=vaccinations')}>Back to patient</button>
  return (
    <PadSheet actions={actions}>
      <h2 style={{ textAlign: 'center', margin: '0 0 8px', fontSize: '12pt' }}>VACCINATION RECORD</h2>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
        <div>Patient: <strong className="pt-name">{p.fullName}</strong> ({p.patientCode})<br />{ageText(p)} {p.gender}{p.phone && <> · {p.phone}</>}</div>
        <div style={{ whiteSpace: 'nowrap' }}>Date: <strong>{fmtDate(v.dateGiven)}</strong></div>
      </div>
      <table className="vax-table">
        <thead><tr><th>Name of vaccine</th><th>Batch no</th><th>Expiry date</th></tr></thead>
        <tbody>
          {given.map(x => <tr key={x.id}><td><strong>{x.vaccineName}</strong></td><td>{x.batchNo}</td><td>{fmtDate(x.expiryDate)}</td></tr>)}
        </tbody>
      </table>
    </PadSheet>
  )
}
