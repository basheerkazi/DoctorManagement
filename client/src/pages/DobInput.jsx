import { todayStr } from '../api'
import DatePicker from './DatePicker'

// Date of birth: today or earlier, going back 130 years
export default function DobInput({ value, onChange }) {
  const today = todayStr()
  return <DatePicker label="Date of birth" value={value} onChange={onChange} min={`${Number(today.slice(0, 4)) - 130}-01-01`} max={today} />
}
