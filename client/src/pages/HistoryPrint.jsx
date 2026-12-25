import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, ageText, fmtDate } from '../api'
import PadSheet from './PadSheet'
import VisitSummary, { visitsBetween } from './VisitSummary'

// A patient's visits between two dates (date, complaint, findings), on the same pre-printed A5 pad as the prescription
export default function HistoryPrint() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const [h, setH] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api.get(`/patients/${id}/history`).then(setH).catch(e => setErr(e.message)) }, [id])
  if (err) return <div className="error">{err}</div>
  if (!h) return <p>Loading...</p>
  const p = h.patient
  const from = sp.get('from') || '', to = sp.get('to') || ''
  const back = new URLSearchParams({ tab: 'summary', from, to })
  const actions = <button className="secondary" onClick={() => nav(`/patients/${id}?${back}`)}>Back to patient</button>
  return (
    <PadSheet actions={actions}>
      <h2 style={{ textAlign: 'center', margin: '0 0 8px', fontSize: '12pt' }}>VISIT SUMMARY</h2>
      <div style={{ marginBottom: 8 }}>
        Patient: <strong className="pt-name">{p.fullName}</strong> ({p.patientCode})<br />{ageText(p)} {p.gender}{p.phone && <> · {p.phone}</>}
        {(from || to) && <div>{from && <>From <strong>{fmtDate(from)}</strong> </>}{to && <>{from ? 'to' : 'Up to'} <strong>{fmtDate(to)}</strong></>}</div>}
      </div>
      <VisitSummary visits={visitsBetween(h.visits, from, to)} />
    </PadSheet>
  )
}
