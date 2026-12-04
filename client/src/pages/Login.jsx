import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, auth } from '../api'
import Icon from './Icons'
import ThemeToggle from './ThemeToggle'

export default function Login() {
  const nav = useNavigate()
  const [f, setF] = useState({ username: '', password: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { const r = await api.post('/auth/login', f); auth.set(r.token, r.user); nav('/') }
    catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  return (
    <div className="login-wrap">
      <div className="login-hero">
        <div className="brand"><span className="brand-logo"><Icon name="cross" size={18} /></span>ClinicDesk</div>
        <div>
          <h2>Your clinic, organised.</h2>
          <p>Patients, OPD, prescriptions, vaccinations and billing in one place.</p>
          <ul>
            <li><Icon name="stethoscope" />OPD queue and consultations</li>
            <li><Icon name="clipboard" />Prescriptions and visit history</li>
            <li><Icon name="heart" />Vaccination records</li>
            <li><Icon name="receipt" />Bills and daily collection</li>
          </ul>
        </div>
        <small style={{ color: '#a9c0dd' }}>ClinicDesk · Clinic management</small>
      </div>
      <div className="login-side">
        <ThemeToggle className="corner" />
        <form className="card" onSubmit={submit}>
          <h1>Welcome back</h1>
          <p className="muted" style={{ marginTop: 0, marginBottom: 20 }}>Sign in to continue to your clinic</p>
          {err && <div className="error">{err}</div>}
          <label>Username</label>
          <input autoFocus value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
          <div style={{ height: 12 }} />
          <label>Password</label>
          <input type="password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
          <div style={{ height: 20 }} />
          <button disabled={busy} style={{ width: '100%', justifyContent: 'center', padding: '11px 16px' }}>{busy ? 'Signing in...' : 'Sign in'}</button>
        </form>
      </div>
    </div>
  )
}
