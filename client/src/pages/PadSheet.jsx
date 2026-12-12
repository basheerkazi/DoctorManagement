import { useState } from 'react'

// Prints on a pre-printed A5 (half A4) pad: the clinic and doctor details are already on the paper,
// so only the content is printed, inside these margins (in mm). Used by the prescription and vaccination printouts.
const PAD_KEY = 'cd_rx_pad'
const PAD_DEFAULT = { top: 45, bottom: 32, left: 12, right: 12 }
const PAD_FIELDS = [['top', 'Top'], ['bottom', 'Bottom'], ['left', 'Left'], ['right', 'Right']]
const mm = (x) => Math.min(Math.max(Number(x) || 0, 0), 90)
// Saved per computer, because the right values depend on the printer and the pad
const loadPad = () => {
  try { return { ...PAD_DEFAULT, ...JSON.parse(localStorage.getItem(PAD_KEY)) } } catch { return PAD_DEFAULT }
}

// actions: extra buttons shown next to Print. children: the page content.
export default function PadSheet({ actions, children }) {
  const [pad, setPad] = useState(loadPad)
  const changePad = (next) => { setPad(next); localStorage.setItem(PAD_KEY, JSON.stringify(next)) }
  const [top, bottom, left, right] = PAD_FIELDS.map(([k]) => mm(pad[k]))
  return (
    <>
      {/* The page margin is 0 so the browser has no room to print its date, title and address. The pad margins are
          padding instead, repeated on every page by box-decoration-break. */}
      <style>{`@page { size: A5 portrait; margin: 0; }
        @media print { .print-page.rx-pad { padding: ${top}mm ${right}mm ${bottom}mm ${left}mm; -webkit-box-decoration-break: clone; box-decoration-break: clone; } }`}</style>
      <div className="print-actions">
        <button onClick={() => window.print()}>Print</button>
        {actions}
      </div>
      <div className="rx-setup no-print">
        <strong>Blank space for pre-printed pad (mm):</strong>
        {PAD_FIELDS.map(([k, label]) => (
          <label key={k}>{label}<input type="number" min="0" max="90" value={pad[k]} onChange={e => changePad({ ...pad, [k]: e.target.value })} /></label>
        ))}
        <button type="button" className="link" onClick={() => changePad(PAD_DEFAULT)}>Reset</button>
        <div className="muted">Paper A5. In the print window keep Margins on "Default", Scale 100%. The dashed lines are not printed.</div>
      </div>
      <div className="print-page rx-pad" style={{ '--pad-top': top + 'mm', '--pad-bottom': bottom + 'mm', '--pad-left': left + 'mm', '--pad-right': right + 'mm' }}>
        {children}
      </div>
    </>
  )
}
