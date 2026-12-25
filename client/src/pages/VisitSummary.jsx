import { fmtDate } from '../api'

// Visit date as 'YYYY-MM-DD' in local time, to compare with the From / To dates
const day = (s) => { const d = new Date(s); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10) }
// From and To are optional and both included
export const visitsBetween = (visits, from, to) => visits.filter(v => (!from || day(v.visitDate) >= from) && (!to || day(v.visitDate) <= to))

// The grid shown on the patient's Visit Summary tab and on its printout
export default function VisitSummary({ visits }) {
  if (visits.length === 0) return <p className="muted">No visits in these dates.</p>
  return (
    <table className="visit-summary">
      <thead><tr><th>Date</th><th>Complaint</th><th>Findings</th></tr></thead>
      <tbody>{visits.map(v => (
        <tr key={v.id}><td>{fmtDate(v.visitDate)}</td><td>{v.complaints}</td><td>{v.examination}</td></tr>))}
      </tbody>
    </table>
  )
}
