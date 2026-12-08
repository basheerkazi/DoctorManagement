import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, auth, money, todayStr } from '../api'
import Icon from './Icons'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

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
  const name = auth.user?.fullName || ''
  return (
    <>
      <div className="toolbar">
        <h1>{greeting()}{name && `, ${name}`}</h1>
        <Link className="btn secondary" to="/patients/new"><Icon name="plus" size={16} />New patient</Link>
        <Link className="btn secondary" to="/appointments"><Icon name="calendar" size={16} />Appointment</Link>
        <Link className="btn" to="/opd"><Icon name="stethoscope" size={16} />Start OPD</Link>
      </div>
      <p className="page-sub">Here is what is happening at the clinic today.</p>
      <div className="stats">
        {[
          ['Appointments today', d.appointmentsToday, 'calendar', ''],
          ['Waiting', d.waitingToday, 'clock', 'amber'],
          ['Visits today', d.visitsToday, 'stethoscope', 'teal'],
          ['Collection today', money(d.collectionToday), 'wallet', 'green'],
          ['Collection this month', money(d.collectionMonth), 'chart', 'violet'],
          ['Total patients', d.totalPatients, 'users', ''],
        ].map(([l, v, icon, tone]) => (
          <div className="stat" key={l}>
            <span className={'ic ' + tone}><Icon name={icon} size={20} /></span>
            <div><div className="l">{l}</div><div className="v">{v}</div></div>
          </div>
        ))}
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
