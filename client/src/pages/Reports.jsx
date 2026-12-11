import { useEffect, useState } from 'react'
import { api, fmtDate, money, todayStr } from '../api'
import DatePicker from './DatePicker'

const monthStart = () => todayStr().slice(0, 8) + '01'

export default function Reports() {
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(todayStr())
  const [r, setR] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { api.get(`/reports/summary?from=${from}&to=${to}`).then(setR).catch(e => setErr(e.message)) }, [from, to])
  return (
    <>
      <div className="toolbar no-print">
        <h1>Reports</h1>
        <div style={{ width: 170 }}><DatePicker required label="From date" value={from} onChange={v => v && setFrom(v)} /></div>
        <span>to</span>
        <div style={{ width: 170 }}><DatePicker required label="To date" value={to} onChange={v => v && setTo(v)} /></div>
        <button className="secondary" onClick={() => window.print()}>Print</button>
      </div>
      {err && <div className="error">{err}</div>}
      {r && <>
        <p className="muted">{fmtDate(r.from)} to {fmtDate(r.to)}</p>
        <div className="stats">
          <div className="stat"><div className="l">Collected</div><div className="v">{money(r.totalCollected)}</div></div>
          <div className="stat"><div className="l">Billed</div><div className="v">{money(r.totalBilled)}</div></div>
          <div className="stat"><div className="l">Discounts</div><div className="v">{money(r.totalDiscount)}</div></div>
          <div className="stat"><div className="l">Pending dues</div><div className="v">{money(r.totalDue)}</div></div>
          <div className="stat"><div className="l">Visits</div><div className="v">{r.visitCount}</div></div>
          <div className="stat"><div className="l">New patients</div><div className="v">{r.newPatients}</div></div>
        </div>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div className="card" style={{ flex: 2 }}>
            <h2 style={{ marginTop: 0 }}>Day-wise collection</h2>
            <table><thead><tr><th>Date</th><th className="num">Bills</th><th className="num">Billed</th><th className="num">Collected</th></tr></thead>
              <tbody>{r.daily.map(d => <tr key={d.date}><td>{fmtDate(d.date)}</td><td className="num">{d.bills}</td><td className="num">{money(d.billed)}</td><td className="num">{money(d.collected)}</td></tr>)}
                {r.daily.length === 0 && <tr><td colSpan="4" className="muted">No bills.</td></tr>}</tbody></table>
          </div>
          <div style={{ flex: 1 }}>
            <div className="card">
              <h2 style={{ marginTop: 0 }}>By payment mode</h2>
              <table><tbody>{r.byMode.map(m => <tr key={m.mode}><td>{m.mode} ({m.count})</td><td className="num">{money(m.amount)}</td></tr>)}</tbody></table>
            </div>
            <div className="card">
              <h2 style={{ marginTop: 0 }}>Top diagnoses</h2>
              <table><tbody>{r.topDiagnoses.map(d => <tr key={d.diagnosis}><td style={{ textTransform: 'capitalize' }}>{d.diagnosis}</td><td className="num">{d.count}</td></tr>)}</tbody></table>
            </div>
          </div>
        </div>
      </>}
    </>
  )
}
