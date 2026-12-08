const TOKEN_KEY = 'cd_token'

export const auth = {
  get token() { return localStorage.getItem(TOKEN_KEY) },
  set(token, user) { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem('cd_user', JSON.stringify(user)) },
  clear() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('cd_user') },
  get user() { try { return JSON.parse(localStorage.getItem('cd_user')) } catch { return null } },
}

async function request(method, url, body) {
  const res = await fetch('/api' + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth.token ? { Authorization: 'Bearer ' + auth.token } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401 && !url.startsWith('/auth/login')) {
    auth.clear(); window.location.href = '/login'; throw new Error('Session expired')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error || data?.title || 'Request failed (' + res.status + ')')
  return data
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b) => request('POST', u, b),
  put: (u, b) => request('PUT', u, b),
  del: (u) => request('DELETE', u),
}

// Helpers
export const todayStr = () => {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10)
}
export const fmtDate = (s) => s ? new Date(s.length === 10 ? s + 'T00:00:00' : s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
export const fmtDateTime = (s) => s ? new Date(s).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
// "14:30" or "14:30:00" -> "2:30 PM"
export const fmtTime = (t) => {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const money =(n) => '₹' + Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const ageFromDob = (dob) => {
  const b = new Date(dob + 'T00:00:00'), n = new Date()
  let a = n.getFullYear() - b.getFullYear()
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--
  return a
}
export const ageText = (p) => {
  if (!p) return ''
  if (p.dateOfBirth) return ageFromDob(p.dateOfBirth) + ' yrs'
  return p.ageYears != null ? p.ageYears + ' yrs' : ''
}

export const RELATIONS = ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Grandfather', 'Grandmother',
  'Grandson', 'Granddaughter', 'Son-in-law', 'Daughter-in-law', 'Father-in-law', 'Mother-in-law', 'Other']
