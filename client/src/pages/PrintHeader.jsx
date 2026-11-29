export default function PrintHeader({ s }) {
  return (
    <div className="print-head">
      <div>
        <div className="clinic">{s.clinicName}</div>
        <div>{s.address}</div>
        <div>{s.phone && 'Ph: ' + s.phone}{s.email && ' · ' + s.email}</div>
        {s.timings && <div className="muted">{s.timings}</div>}
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontWeight: 700, fontSize: 16 }}>{s.doctorName}</div>
        <div>{s.qualification}</div>
        {s.registrationNo && <div>Reg. No: {s.registrationNo}</div>}
      </div>
    </div>
  )
}
