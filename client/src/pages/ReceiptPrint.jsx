import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, fmtDateTime, money } from '../api'
import PadSheet from './PadSheet'

// Bill / receipt, on the same pre-printed A5 pad as the prescription
export default function ReceiptPrint() {
  const { id } = useParams()
  const nav = useNavigate()
  const [b, setB] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    api.get('/bills/' + id).then(setB).catch(e => setErr(e.message))
  }, [id])
  if (err) return <div className="error">{err}</div>
  if (!b) return <p>Loading...</p>
  const due = Math.max(0, b.total - b.paidAmount)
  const actions = <>
    <button className="secondary" onClick={() => nav('/patients/' + b.patientId)}>Back to patient</button>
    <button className="secondary" onClick={() => nav('/bills')}>All bills</button>
  </>
  return (
    <PadSheet actions={actions}>
      <h2 style={{ textAlign: 'center', margin: '0 0 8px', fontSize: '12pt' }}>RECEIPT</h2>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
        <div>Patient: <strong className="pt-name">{b.patient.fullName}</strong> ({b.patient.patientCode})<br />{b.patient.phone}</div>
        <div style={{ textAlign: 'right' }}>Receipt no: <strong>{b.billNo}</strong><br />{fmtDateTime(b.billDate)}</div>
      </div>
      <table>
        <thead><tr><th>#</th><th>Description</th><th className="num">Qty</th><th className="num">Rate</th><th className="num">Amount</th></tr></thead>
        <tbody>
          {b.items.map((i, n) => <tr key={i.id}><td>{n + 1}</td><td>{i.description}</td><td className="num">{i.quantity}</td><td className="num">{money(i.rate)}</td><td className="num">{money(i.amount)}</td></tr>)}
          <tr><td colSpan="4" className="num">Sub total</td><td className="num">{money(b.subTotal)}</td></tr>
          {b.discount > 0 && <tr><td colSpan="4" className="num">Discount</td><td className="num">- {money(b.discount)}</td></tr>}
          <tr><th colSpan="4" className="num">Total</th><th className="num">{money(b.total)}</th></tr>
          <tr><td colSpan="4" className="num">Paid ({b.paymentMode})</td><td className="num">{money(b.paidAmount)}</td></tr>
          {due > 0 && <tr><td colSpan="4" className="num"><strong>Balance due</strong></td><td className="num"><strong>{money(due)}</strong></td></tr>}
        </tbody>
      </table>
      {b.notes && <p style={{ margin: '8px 0 0' }}>Note: {b.notes}</p>}
    </PadSheet>
  )
}
