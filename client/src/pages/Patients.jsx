import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, ageText, fmtDate } from '../api'

export default function Patients() {
  const [q, setQ] = useState('')
  const [list, setList] = useState([])
  const [err, setErr] = useState('')
  useEffect(() => {
    const t = setTimeout(() => api.get('/patients?q=' + encodeURIComponent(q)).then(setList).catch(e => setErr(e.message)), 250)
    return () => clearTimeout(t)
  }, [q])
  return (
    <>
      <div className="toolbar">
        <h1>Patients</h1>
        <Link className="btn" to="/patients/new">+ New patient</Link>
      </div>
      {err && <div className="error">{err}</div>}
      <div className="card">
        <input placeholder="Search by name, phone or patient ID" value={q} onChange={e => setQ(e.target.value)} autoFocus />
      </div>
      <table>
        <thead><tr><th>ID</th><th>Name</th><th>Age / Sex</th><th>Phone</th><th>Registered</th></tr></thead>
        <tbody>
          {list.map(p => (
            <tr key={p.id}>
              <td>{p.patientCode}</td>
              <td><Link to={'/patients/' + p.id}>{p.fullName}</Link> {p.isFamilyHead && <span className="badge Completed">Family head</span>}</td>
              <td>{ageText(p)} {p.gender && '/ ' + p.gender}</td>
              <td>{p.phone}</td>
              <td>{fmtDate(p.createdAt)}</td>
            </tr>
          ))}
          {list.length === 0 && <tr><td colSpan="5" className="muted">No patients found.</td></tr>}
        </tbody>
      </table>
    </>
  )
}
