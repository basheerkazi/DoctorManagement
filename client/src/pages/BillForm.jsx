import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { api, money } from '../api'
import PatientPicker from './PatientPicker'

export default function BillForm() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const [patient, setPatient] = useState(null)
  const [visitId, setVisitId] = useState(sp.get('visitId') ? Number(sp.get('visitId')) : null)
  const [items, setItems] = useState([])
  const [discount, setDiscount] = useState(0)
  const [paid, setPaid] = useState('')
  const [mode, setMode] = useState('Cash')
  const [notes, setNotes] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (id) {
      api.get('/bills/' + id).then(b => {
        setPatient(b.patient); setVisitId(b.visitId); setItems(b.items); setDiscount(b.discount)
        setPaid(b.paidAmount); setMode(b.paymentMode); setNotes(b.notes)
      }).catch(e => setErr(e.message))
    } else {
      api.get('/settings').then(s => setItems([{ description: 'Consultation fee', quantity: 1, rate: s.defaultConsultationFee }]))
      const pid = sp.get('patientId')
      if (pid) api.get('/patients/' + pid).then(setPatient).catch(e => setErr(e.message))
    }
  }, [id]) // eslint-disable-line

  const subTotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.rate) || 0), 0)
  const total = Math.max(0, subTotal - (Number(discount) || 0))
  const setItem = (idx, patch) => setItems(items.map((it, i) => i === idx ? { ...it, ...patch } : it))

  const save = async () => {
    setErr('')
    if (!patient) { setErr('Pick a patient'); return }
    const body = {
      patientId: patient.id, visitId, discount: Number(discount) || 0,
      paidAmount: paid === '' ? total : Number(paid), paymentMode: mode, notes,
      items: items.map(i => ({ description: i.description, quantity: Number(i.quantity) || 1, rate: Number(i.rate) || 0 })),
    }
    try {
      const r = id ? await api.put('/bills/' + id, body) : await api.post('/bills', body)
      nav('/print/receipt/' + r.id)
    } catch (ex) { setErr(ex.message) }
  }

  return (
    <>
      <h1>{id ? 'Edit bill' : 'New bill'}</h1>
      {err && <div className="error">{err}</div>}
      <div className="card">
        <label>Patient</label>
        {patient
          ? <div><strong>{patient.fullName}</strong> <span className="muted">{patient.patientCode}</span> {!id && <button className="link" onClick={() => setPatient(null)}>change</button>}</div>
          : <PatientPicker onPick={setPatient} />}
      </div>
      <div className="card">
        <table>
          <thead><tr><th>Item</th><th style={{ width: 90 }}>Qty</th><th style={{ width: 120 }}>Rate</th><th className="num" style={{ width: 120 }}>Amount</th><th style={{ width: 40 }}></th></tr></thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={idx}>
                <td><input list="billitems" value={it.description} onChange={e => setItem(idx, { description: e.target.value })} /></td>
                <td><input type="number" min="1" value={it.quantity} onChange={e => setItem(idx, { quantity: e.target.value })} /></td>
                <td><input type="number" min="0" value={it.rate} onChange={e => setItem(idx, { rate: e.target.value })} /></td>
                <td className="num">{money((Number(it.quantity) || 0) * (Number(it.rate) || 0))}</td>
                <td><button className="small secondary" onClick={() => setItems(items.filter((_, i) => i !== idx))}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <datalist id="billitems">{['Consultation fee', 'Follow-up consultation', 'Dressing', 'Injection', 'Nebulization', 'ECG', 'Medicines', 'Procedure'].map(x => <option key={x} value={x} />)}</datalist>
        <div style={{ marginTop: 8 }}><button className="small secondary" onClick={() => setItems([...items, { description: '', quantity: 1, rate: 0 }])}>+ Add item</button></div>
        <div className="row" style={{ marginTop: 16 }}>
          <div><label>Sub total</label><div style={{ padding: '8px 0' }}>{money(subTotal)}</div></div>
          <div><label>Discount (₹)</label><input type="number" min="0" value={discount} onChange={e => setDiscount(e.target.value)} /></div>
          <div><label>Total</label><div style={{ padding: '8px 0', fontWeight: 700, fontSize: 18 }}>{money(total)}</div></div>
          <div><label>Amount paid (blank = full)</label><input type="number" min="0" value={paid} onChange={e => setPaid(e.target.value)} placeholder={String(total)} /></div>
          <div><label>Payment mode</label><select value={mode} onChange={e => setMode(e.target.value)}><option>Cash</option><option>UPI</option><option>Card</option><option>Other</option></select></div>
        </div>
        <div style={{ marginTop: 12 }}><label>Notes</label><input value={notes} onChange={e => setNotes(e.target.value)} /></div>
      </div>
      <div className="toolbar">
        <button onClick={save}>Save and print receipt</button>
        <button className="secondary" onClick={() => nav(-1)}>Cancel</button>
      </div>
    </>
  )
}
