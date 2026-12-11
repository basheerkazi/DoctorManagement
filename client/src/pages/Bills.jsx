import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fmtDateTime, money, todayStr } from '../api'
import DatePicker from './DatePicker'

export default function Bills() {
  const [from, setFrom] = useState(todayStr())
  const [to, setTo] = useState(todayStr())
  const [list, setList] = useState([])
  const [err, setErr] = useState('')
  useEffect(() => { api.get(`/bills?from=${from}&to=${to}`).then(setList).catch(e => setErr(e.message)) }, [from, to])
  const total = list.reduce((s, b) => s + b.total, 0), paid = list.reduce((s, b) => s + b.paidAmount, 0)
  return (
    <>
      <div className="toolbar">
        <h1>Bills</h1>
        <div style={{ width: 170 }}><DatePicker required label="From date" value={from} onChange={v => v && setFrom(v)} /></div>
        <span>to</span>
        <div style={{ width: 170 }}><DatePicker required label="To date" value={to} onChange={v => v && setTo(v)} /></div>
        <Link className="btn" to="/bills/new">+ New bill</Link>
      </div>
      {err && <div className="error">{err}</div>}
      <table>
        <thead><tr><th>Bill no</th><th>Date</th><th>Patient</th><th>Mode</th><th className="num">Total</th><th className="num">Paid</th><th></th></tr></thead>
        <tbody>
          {list.map(b => (
            <tr key={b.id}>
              <td>{b.billNo}</td><td>{fmtDateTime(b.billDate)}</td>
              <td><Link to={'/patients/' + b.patientId}>{b.patient?.fullName}</Link></td>
              <td>{b.paymentMode}</td>
              <td className="num">{money(b.total)}</td>
              <td className="num" style={{ color: b.paidAmount < b.total ? 'var(--danger)' : '' }}>{money(b.paidAmount)}</td>
              <td style={{ whiteSpace: 'nowrap' }}><Link to={'/print/receipt/' + b.id}>Receipt</Link> · <Link to={`/bills/${b.id}/edit`}>Edit</Link></td>
            </tr>
          ))}
          {list.length === 0 && <tr><td colSpan="7" className="muted">No bills in this period.</td></tr>}
          {list.length > 0 && <tr><th colSpan="4">Total ({list.length} bills)</th><th className="num">{money(total)}</th><th className="num">{money(paid)}</th><th></th></tr>}
        </tbody>
      </table>
    </>
  )
}
