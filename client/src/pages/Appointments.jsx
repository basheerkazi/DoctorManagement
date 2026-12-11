import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fmtTime, todayStr } from '../api'
import PatientPicker from './PatientPicker'
import TimeInput from './TimeInput'
import DatePicker from './DatePicker'
import useConfirm from './ConfirmDialog'

export default function Appointments() {
  const [date, setDate] = useState(todayStr())
  const [list, setList] = useState([])
  const [patient, setPatient] = useState(null)
  const [time, setTime] = useState('')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [ask, dialog] = useConfirm()
  const load = () => api.get('/appointments?date=' + date).then(setList).catch(e => setErr(e.message))
  useEffect(() => { load() }, [date]) // eslint-disable-line

  const add = async (e) => {
    e.preventDefault(); setErr('')
    if (!patient) { setErr('Pick a patient first'); return }
    try {
      await api.post('/appointments', { patientId: patient.id, date, time: time || null, reason })
      setPatient(null); setTime(''); setReason(''); load()
    } catch (ex) { setErr(ex.message) }
  }
  const setStatus = async (a, status) => {
    await api.put('/appointments/' + a.id, { patientId: a.patientId, date: a.date, time: a.time, reason: a.reason, status }); load()
  }
  const remove = async (a) => {
    const ok = await ask({
      title: 'Delete appointment?',
      message: <>Token <strong>#{a.tokenNo}</strong> for <strong>{a.patient?.fullName}</strong>{a.time && <> at {fmtTime(a.time)}</>} will be deleted. This can't be undone.</>,
      confirmText: 'Delete',
    })
    if (!ok) return
    setErr('')
    try { await api.del('/appointments/' + a.id); load() } catch (ex) { setErr(ex.message) }
  }

  return (
    <>
      <div className="toolbar">
        <h1>Appointments</h1>
        <div style={{ width: 170 }}><DatePicker required label="Appointments date" value={date} onChange={v => v && setDate(v)} /></div>
      </div>
      {err && <div className="error">{err}</div>}
      <form className="card" onSubmit={add}>
        <div className="row">
          <div style={{ flex: 2 }}>
            <label>Patient</label>
            {patient
              ? <div style={{ padding: '8px 0' }}><strong>{patient.fullName}</strong> <span className="muted">{patient.patientCode}</span> <button type="button" className="link" onClick={() => setPatient(null)}>change</button></div>
              : <PatientPicker onPick={setPatient} />}
          </div>
          <div className="shrink"><label>Time (optional)</label><TimeInput value={time} onChange={setTime} /></div>
          <div style={{ flex: 2 }}><label>Reason</label><input value={reason} onChange={e => setReason(e.target.value)} /></div>
          <div className="shrink"><button>Add</button></div>
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>New patient? <Link to="/patients/new">Register first</Link>.</p>
      </form>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Token</th><th>Time</th><th>Patient</th><th>Reason</th><th>Status</th><th className="num">Actions</th></tr></thead>
          <tbody>
            {list.map(a => (
              <tr key={a.id}>
                <td>#{a.tokenNo}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{fmtTime(a.time)}</td>
                <td><Link to={'/patients/' + a.patientId}>{a.patient?.fullName}</Link>
                  {a.patient?.phone && <div className="muted">{a.patient.phone}</div>}</td>
                <td>{a.reason}</td>
                <td><span className={'badge ' + a.status}>{a.status}</span></td>
                <td>
                  <div className="row-actions">
                    {a.status === 'Scheduled' && <>
                      <Link className="btn small" to={'/opd?appt=' + a.id}>Open in OPD</Link>
                      <button className="small secondary" onClick={() => setStatus(a, 'Cancelled')}>Cancel</button>
                      <button className="small secondary" onClick={() => setStatus(a, 'NoShow')}>No-show</button>
                    </>}
                    {a.status !== 'Scheduled' && <button className="small secondary" onClick={() => setStatus(a, 'Scheduled')}>Reopen</button>}
                    <button className="small danger" onClick={() => remove(a)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan="6" className="muted">No appointments for this day.</td></tr>}
          </tbody>
        </table>
      </div>
      {dialog}
    </>
  )
}
