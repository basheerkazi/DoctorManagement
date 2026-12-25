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
// Whole years from a date to today (birthdays count from the day itself)
const fullYears = (from) => {
  const n = new Date()
  let a = n.getFullYear() - from.getFullYear()
  if (n < new Date(n.getFullYear(), from.getMonth(), from.getDate())) a--
  return Math.max(a, 0)
}
// Age today from a 'YYYY-MM-DD' date of birth
export const ageFromDob = (dob) => fullYears(new Date(dob + 'T00:00:00'))
// Whole years since the patient was registered (for a patient saved with an age instead of a date of birth)
export const yearsSinceRegistered = (p) => p?.createdAt ? fullYears(new Date(p.createdAt)) : 0
// Age today in years: from the date of birth; without one, the age given at registration plus the years since
export const currentAge = (p) => {
  if (!p) return null
  if (p.dateOfBirth) return ageFromDob(p.dateOfBirth)
  return p.ageYears != null ? p.ageYears + yearsSinceRegistered(p) : null
}
export const ageText = (p) => {
  const a = currentAge(p)
  if (a == null) return ''
  // babies: show months, from the date of birth
  if (a === 0 && p.dateOfBirth) {
    const b = new Date(p.dateOfBirth + 'T00:00:00'), n = new Date()
    const months = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth() - (n.getDate() < b.getDate() ? 1 : 0)
    return months > 0 ? months + (months === 1 ? ' mth' : ' mths') : Math.floor((n - b) / 86400000) + ' days'
  }
  return a + ' yrs'
}

// How a medicine is to be taken. Prescriptions written before Treatment existed show their old dosage, timing and instructions.
// The number of days is shown separately.
export const treatmentText = (i) => i.treatment || [i.dosage, i.timing, i.instructions].filter(Boolean).join(', ')

export const RELATIONS = ['Spouse', 'Son', 'Daughter', 'Father', 'Mother', 'Brother', 'Sister', 'Grandfather', 'Grandmother',
  'Grandson', 'Granddaughter', 'Son-in-law', 'Daughter-in-law', 'Father-in-law', 'Mother-in-law', 'Other']
