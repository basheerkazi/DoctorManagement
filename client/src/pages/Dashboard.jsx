import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, money, todayStr } from '../api'

export default function Dashboard() {
  const [d, setD] = useState(null)
  const [appts, setAppts] = useState([])
  const [err, setErr] = useState('')
  useEffect(() => {
    api.get('/reports/dashboard').then(setD).catch(e => setErr(e.message))
    api.get('/appointments?date=' + todayStr()).then(setAppts).catch(() => {})
  }, [])
  if (err) return <div className="error">{err}</div>
  if (!d) return <p>Loading...</p>
  const waiting = appts.filter(a => a.status === 'Scheduled')
  return (
    <>
      <div className="toolbar">
        <h1>Today</h1>
        <Link className="btn" to="/patients/new">+ New patient</Link>
        <Link className="btn secondary" to="/appointments">+ Appointment</Link>
        <Link className="btn" to="/opd">Start OPD</Link>
      </div>
      <div className="stats">
        <div className="stat"><div className="l">Appointments today</div><div className="v">{d.appointmentsToday}</div></div>
        <div className="stat"><div className="l">Waiting</div><div className="v">{d.waitingToday}</div></div>
        <div className="stat"><div className="l">Visits today</div><div className="v">{d.visitsToday}</div></div>
        <div className="stat"><div className="l">Collection today</div><div className="v">{money(d.collectionToday)}</div></div>
        <div className="stat"><div className="l">Collection this month</div><div className="v">{money(d.collectionMonth)}</div></div>
        <div className="stat"><div className="l">Total patients</div><div className="v">{d.totalPatients}</div></div>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Waiting queue</h2>
        {waiting.length === 0 ? <p className="muted">No one waiting.</p> : (
          <table><thead><tr><th>Token</th><th>Patient</th><th>Reason</th><th></th></tr></thead>
            <tbody>{waiting.map(a => (
              <tr key={a.id}>
                <td>#{a.tokenNo}</td>
                <td><Link to={'/patients/' + a.patientId}>{a.patient?.fullName}</Link></td>
                <td>{a.reason}</td>
                <td><Link className="btn small" to={'/opd?appt=' + a.id}>Open in OPD</Link></td>
              </tr>))}
            </tbody></table>
        )}
      </div>
      {d.followUpsToday.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Follow-ups due today</h2>
          <table><thead><tr><th>Patient</th><th>Phone</th><th>Last diagnosis</th></tr></thead>
            <tbody>{d.followUpsToday.map(f => (
              <tr key={f.id}><td><Link to={'/patients/' + f.patientId}>{f.fullName}</Link></td><td>{f.phone}</td><td>{f.diagnosis}</td></tr>))}
            </tbody></table>
        </div>
      )}
    </>
  )
}
