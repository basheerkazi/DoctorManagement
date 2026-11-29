import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, fmtDateTime, money } from '../api'
import PrintHeader from './PrintHeader'

export default function ReceiptPrint() {
  const { id } = useParams()
  const nav = useNavigate()
  const [b, setB] = useState(null)
  const [s, setS] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    Promise.all([api.get('/bills/' + id), api.get('/settings')]).then(([a, c]) => { setB(a); setS(c) }).catch(e => setErr(e.message))
  }, [id])
  if (err) return <div className="error">{err}</div>
  if (!b || !s) return <p>Loading...</p>
  const due = Math.max(0, b.total - b.paidAmount)
  return (
    <>
      <div className="print-actions">
        <button onClick={() => window.print()}>Print</button>
        <button className="secondary" onClick={() => nav('/patients/' + b.patientId)}>Back to patient</button>
        <button className="secondary" onClick={() => nav('/bills')}>All bills</button>
      </div>
      <div className="print-page" style={{ minHeight: 0 }}>
        <PrintHeader s={s} />
        <h2 style={{ textAlign: 'center', margin: '6px 0 12px' }}>RECEIPT</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>Patient: <strong>{b.patient.fullName}</strong> ({b.patient.patientCode})<br />{b.patient.phone}</div>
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
        {b.notes && <p>Note: {b.notes}</p>}
        <div className="sign">______________________<br />Authorised signatory</div>
      </div>
    </>
  )
}
