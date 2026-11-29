import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, auth } from '../api'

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
      <form className="card" onSubmit={submit}>
        <h1>ClinicDesk</h1>
        <p className="muted">Sign in to continue</p>
        {err && <div className="error">{err}</div>}
        <label>Username</label>
        <input autoFocus value={f.username} onChange={e => setF({ ...f, username: e.target.value })} />
        <div style={{ height: 10 }} />
        <label>Password</label>
        <input type="password" value={f.password} onChange={e => setF({ ...f, password: e.target.value })} />
        <div style={{ height: 16 }} />
        <button disabled={busy} style={{ width: '100%' }}>{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
    </div>
  )
}
