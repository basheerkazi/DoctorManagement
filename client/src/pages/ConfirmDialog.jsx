import { useEffect, useRef, useState } from 'react'

// Confirmation pop-up used instead of the browser's confirm() box.
//   const [ask, dialog] = useConfirm()
//   if (await ask({ title, message, confirmText })) { ...do it... }
//   ...and render {dialog} somewhere in the page.
// Esc, Cancel or a click outside the box answers "no"; Enter on the focused button answers it.
export default function useConfirm() {
  const [req, setReq] = useState(null) // { title, message, confirmText, cancelText, danger, resolve }
  const ask = (opts) => new Promise(resolve => setReq({ danger: true, ...opts, resolve }))
  const close = (answer) => { req?.resolve(answer); setReq(null) }
  const dialog = req && <ConfirmDialog {...req} onClose={close} />
  return [ask, dialog]
}

function ConfirmDialog({ title, message, confirmText = 'OK', cancelText = 'Cancel', danger, onClose }) {
  const cancelRef = useRef(null)
  useEffect(() => {
    cancelRef.current?.focus() // safe default: Enter right away does not confirm
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(false) } }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, []) // eslint-disable-line
  return (
    <div className="modal-backdrop no-print" onMouseDown={e => { if (e.target === e.currentTarget) onClose(false) }}>
      <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-msg">
        <div className="modal-head">
          {danger && <span className="modal-icon" aria-hidden="true">!</span>}
          <h2 id="confirm-title">{title}</h2>
        </div>
        <div id="confirm-msg" className="modal-body">{message}</div>
        <div className="modal-actions">
          <button type="button" ref={cancelRef} className="secondary" onClick={() => onClose(false)}>{cancelText}</button>
          <button type="button" className={danger ? 'danger' : ''} onClick={() => onClose(true)}>{confirmText}</button>
        </div>
      </div>
    </div>
  )
}
