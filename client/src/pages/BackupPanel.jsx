import { useEffect, useState } from 'react'
import { api, auth, fmtDateTime } from '../api'
import useConfirm from './ConfirmDialog'

const size = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'

// Database backups: make one now, download it (to keep on a pen drive or another computer), or delete old ones.
export default function BackupPanel() {
  const [list, setList] = useState(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [ask, dialog] = useConfirm()

  const load = () => api.get('/backups').then(setList).catch(e => setErr(e.message))
  useEffect(() => { load() }, [])

  const backupNow = async () => {
    setErr(''); setMsg(''); setBusy(true)
    try { const b = await api.post('/backups'); setMsg(`Backup made: ${b.name} (${size(b.size)}).`); load() }
    catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }
  // The file needs the login token, so it is fetched and then saved through a temporary link
  const download = async (b) => {
    setErr('')
    try {
      const res = await fetch('/api/backups/' + encodeURIComponent(b.name), { headers: { Authorization: 'Bearer ' + auth.token } })
      if (!res.ok) throw new Error('Download failed (' + res.status + ')')
      const url = URL.createObjectURL(await res.blob())
      const a = Object.assign(document.createElement('a'), { href: url, download: b.name })
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch (ex) { setErr(ex.message) }
  }
  const remove = async (b) => {
    const ok = await ask({ title: 'Delete backup?', message: <>The backup <strong>{b.name}</strong> will be deleted from this computer. This cannot be undone.</>, confirmText: 'Delete' })
    if (!ok) return
    setErr(''); setMsg('')
    try { await api.del('/backups/' + encodeURIComponent(b.name)); load() } catch (ex) { setErr(ex.message) }
  }

  return (
    <div className="card">
      <div className="toolbar" style={{ marginBottom: 6 }}>
        <h2 style={{ margin: 0, flex: 1 }}>Database backup</h2>
        <button type="button" disabled={busy} onClick={backupNow}>{busy ? 'Backing up...' : 'Back up now'}</button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>Makes a full copy of all patients, visits, vaccinations and bills. Back up regularly and keep a downloaded copy on a pen drive or another computer.</p>
      {msg && <div className="ok">{msg}</div>}
      {err && <div className="error">{err}</div>}
      {list && list.length === 0 && <p className="muted" style={{ margin: 0 }}>No backups yet.</p>}
      {list && list.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead><tr><th>Made on</th><th>File</th><th className="num">Size</th><th></th></tr></thead>
            <tbody>{list.map(b => (
              <tr key={b.name}>
                <td style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(b.createdAt)}</td>
                <td>{b.name}</td>
                <td className="num">{size(b.size)}</td>
                <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                  <button type="button" className="small secondary" onClick={() => download(b)}>Download</button>{' '}
                  <button type="button" className="small secondary" onClick={() => remove(b)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      {dialog}
    </div>
  )
}
