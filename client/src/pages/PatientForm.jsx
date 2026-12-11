import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, ageFromDob, currentAge, yearsSinceRegistered, RELATIONS } from '../api'
import PatientPicker from './PatientPicker'
import DobInput from './DobInput'

const empty = { fullName: '', gender: '', dateOfBirth: '', ageYears: '', phone: '', address: '', bloodGroup: '', allergies: '', chronicConditions: '', notes: '' }

const blankMember = () => ({ fullName: '', relation: '', gender: '', ageYears: '', phone: '' })

export default function PatientForm() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const [p, setP] = useState(empty)
  const [err, setErr] = useState('')
  // Family (only on new patient): mode none | head | member
  const [famMode, setFamMode] = useState('head')
  const [linkTo, setLinkTo] = useState(null)
  const [relation, setRelation] = useState('')
  const [members, setMembers] = useState([])
  useEffect(() => {
    const fo = sp.get('familyOf')
    if (!id && fo) api.get('/patients/' + fo).then(x => {
      setFamMode('member'); setLinkTo(x)
      setP(prev => ({ ...prev, address: x.address, phone: x.phone }))
    }).catch(() => {})
  }, [id]) // eslint-disable-line
  const setMember = (i, patch) => setMembers(members.map((m, n) => n === i ? { ...m, ...patch } : m))
  useEffect(() => {
    if (id) api.get('/patients/' + id).then(x => setP({ ...empty, ...x, dateOfBirth: x.dateOfBirth || '', ageYears: currentAge(x) ?? '' })).catch(e => setErr(e.message))
  }, [id])
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value })
  // Age follows date of birth; clearing the date of birth clears the calculated age
  const setDob = (dob) => setP(prev => ({ ...prev, dateOfBirth: dob, ageYears: dob ? ageFromDob(dob) : prev.dateOfBirth ? '' : prev.ageYears }))
  const save = async (e) => {
    e.preventDefault(); setErr('')
    // The age is stored as it was at registration, so it keeps going up by itself (see currentAge)
    const body = { ...p, dateOfBirth: p.dateOfBirth || null, ageYears: p.ageYears === '' ? null : Math.max(Number(p.ageYears) - (p.dateOfBirth ? 0 : yearsSinceRegistered(p)), 0) }
    try {
      if (!id && famMode === 'member' && !linkTo) { setErr('Pick the family member this patient belongs to'); return }
      const r = id ? await api.put('/patients/' + id, body) : await api.post('/patients', body)
      const newMembers = members.filter(m => m.fullName.trim()).map(m => ({ ...m, ageYears: m.ageYears === '' ? null : Number(m.ageYears) }))
      if (!id && (famMode !== 'none' || newMembers.length)) {
        await api.put(`/patients/${r.id}/family`, {
          linkToPatientId: famMode === 'member' ? linkTo.id : null,
          isHead: famMode === 'head', relation: famMode === 'member' ? relation : null, newMembers,
        })
      }
      nav('/patients/' + r.id)
    } catch (ex) { setErr(ex.message) }
  }
  return (
    <form onSubmit={save}>
      <h1>{id ? 'Edit patient' : 'New patient'}</h1>
      {err && <div className="error">{err}</div>}
      <div className="card">
        <div className="row">
          <div style={{ flex: 2 }}><label>Full name *</label><input required autoFocus value={p.fullName} onChange={set('fullName')} /></div>
          <div><label>Gender</label>
            <select value={p.gender} onChange={set('gender')}><option value=""></option><option>Male</option><option>Female</option><option>Other</option></select></div>
          <div><label>Phone</label><input value={p.phone} onChange={set('phone')} /></div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <div style={{ minWidth: 260 }}><label>Date of birth</label><DobInput key={id || 'new'} value={p.dateOfBirth} onChange={setDob} /></div>
          <div><label>{p.dateOfBirth ? 'Age (years)' : 'or Age (years)'}</label><input type="number" min="0" max="130" readOnly={Boolean(p.dateOfBirth)} title={p.dateOfBirth ? 'Calculated from date of birth' : undefined} value={p.ageYears} onChange={set('ageYears')} /></div>
          <div><label>Blood group</label>
            <select value={p.bloodGroup} onChange={set('bloodGroup')}><option value=""></option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(b => <option key={b}>{b}</option>)}</select></div>
        </div>
        <div style={{ marginTop: 12 }}><label>Address</label><input value={p.address} onChange={set('address')} /></div>
        <div className="row" style={{ marginTop: 12 }}>
          <div><label>Allergies</label><textarea value={p.allergies} onChange={set('allergies')} /></div>
          <div><label>Chronic conditions (diabetes, BP...)</label><textarea value={p.chronicConditions} onChange={set('chronicConditions')} /></div>
          <div><label>Notes</label><textarea value={p.notes} onChange={set('notes')} /></div>
        </div>
      </div>
      {!id && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Family</h2>
          <div className="row" style={{ alignItems: 'center' }}>
            {[['head', 'This patient is the family head'], ['member', 'Member of an existing family'], ['none', 'Not linked to a family']].map(([v, l]) => (
              <label key={v} className="shrink" style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 14, color: 'var(--text)', margin: 0 }}>
                <input type="radio" name="fam" style={{ width: 'auto' }} checked={famMode === v} onChange={() => setFamMode(v)} /> {l}
              </label>
            ))}
          </div>
          {famMode === 'member' && (
            <div className="row" style={{ marginTop: 12 }}>
              <div style={{ flex: 2 }}>
                <label>Family of (search any member of that family)</label>
                {linkTo
                  ? <div style={{ padding: '8px 0' }}><strong>{linkTo.fullName}</strong> <span className="muted">{linkTo.patientCode}</span> <button type="button" className="link" onClick={() => setLinkTo(null)}>change</button></div>
                  : <PatientPicker onPick={setLinkTo} />}
              </div>
              <div><label>Relation to family head</label>
                <select value={relation} onChange={e => setRelation(e.target.value)}><option value=""></option>{RELATIONS.map(r => <option key={r}>{r}</option>)}</select></div>
            </div>
          )}
          <h2>Add other family members now (optional)</h2>
          <p className="muted" style={{ marginTop: 0 }}>Each member gets their own patient ID and history. Address and phone are copied from this patient if left blank.{famMode === 'none' && ' Adding members makes this patient the family head.'}</p>
          {members.length > 0 && (
            <table>
              <thead><tr><th>Name</th><th>Relation to head</th><th>Gender</th><th style={{ width: 90 }}>Age</th><th>Phone</th><th></th></tr></thead>
              <tbody>{members.map((m, i) => (
                <tr key={i}>
                  <td><input value={m.fullName} onChange={e => setMember(i, { fullName: e.target.value })} /></td>
                  <td><select value={m.relation} onChange={e => setMember(i, { relation: e.target.value })}><option value=""></option>{RELATIONS.map(r => <option key={r}>{r}</option>)}</select></td>
                  <td><select value={m.gender} onChange={e => setMember(i, { gender: e.target.value })}><option value=""></option><option>Male</option><option>Female</option><option>Other</option></select></td>
                  <td><input type="number" min="0" value={m.ageYears} onChange={e => setMember(i, { ageYears: e.target.value })} /></td>
                  <td><input value={m.phone} onChange={e => setMember(i, { phone: e.target.value })} /></td>
                  <td><button type="button" className="small secondary" onClick={() => setMembers(members.filter((_, n) => n !== i))}>✕</button></td>
                </tr>))}
              </tbody>
            </table>
          )}
          <div style={{ marginTop: 8 }}><button type="button" className="small secondary" onClick={() => setMembers([...members, blankMember()])}>+ Add family member</button></div>
        </div>
      )}
      <div className="toolbar">
        <button>Save patient</button>
        <button type="button" className="secondary" onClick={() => nav(-1)}>Cancel</button>
      </div>
    </form>
  )
}
