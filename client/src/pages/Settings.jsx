import { useEffect, useState } from 'react'
import { api } from '../api'
import BackupPanel from './BackupPanel'

export default function Settings() {
  const [s, setS] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' })
  useEffect(() => { api.get('/settings').then(setS).catch(e => setErr(e.message)) }, [])
  if (!s) return err ? <div className="error">{err}</div> : <p>Loading...</p>
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault(); setErr(''); setMsg('')
    try { setS(await api.put('/settings', { ...s, defaultConsultationFee: Number(s.defaultConsultationFee) || 0 })); setMsg('Clinic details saved.') }
    catch (ex) { setErr(ex.message) }
  }
  const changePw = async (e) => {
    e.preventDefault(); setErr(''); setMsg('')
    try { await api.post('/auth/change-password', pw); setPw({ currentPassword: '', newPassword: '' }); setMsg('Password changed.') }
    catch (ex) { setErr(ex.message) }
  }
  const field = (k, label, props = {}) => <div><label>{label}</label><input value={s[k] ?? ''} onChange={set(k)} {...props} /></div>
  return (
    <>
      <h1>Settings</h1>
      {msg && <div className="ok">{msg}</div>}
      {err && <div className="error">{err}</div>}
      <form className="card" onSubmit={save}>
        <h2 style={{ marginTop: 0 }}>Clinic details (shown on receipts; prescriptions use your pre-printed pad)</h2>
        <div className="row">{field('clinicName', 'Clinic name')}{field('doctorName', 'Doctor name')}{field('qualification', 'Qualification')}</div>
        <div className="row" style={{ marginTop: 12 }}>{field('registrationNo', 'Registration no')}{field('phone', 'Phone')}{field('email', 'Email')}</div>
        <div className="row" style={{ marginTop: 12 }}>{field('address', 'Address')}{field('timings', 'Clinic timings')}</div>
        <div className="row" style={{ marginTop: 12 }}>{field('defaultConsultationFee', 'Default consultation fee (₹)', { type: 'number', min: 0 })}{field('prescriptionFooter', 'Prescription footer note')}</div>
        <div style={{ marginTop: 12 }}><button>Save</button></div>
      </form>
      <form className="card" onSubmit={changePw}>
        <h2 style={{ marginTop: 0 }}>Change password</h2>
        <div className="row">
          <div><label>Current password</label><input type="password" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></div>
          <div><label>New password (min 6)</label><input type="password" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></div>
          <div className="shrink"><button>Change</button></div>
        </div>
      </form>
      <BackupPanel />
    </>
  )
}
