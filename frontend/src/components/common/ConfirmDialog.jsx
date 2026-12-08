import { useEffect, useRef } from 'react'

const ConfirmDialog = ({ open, title, message, confirmLabel = 'Konfirmasi', cancelLabel = 'Batal', danger, onCancel, onConfirm }) => {
  const cancelRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const opener = document.activeElement
    cancelRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') onCancel?.()
      if (event.key === 'Tab') {
        const buttons = [...document.querySelectorAll('.dialog-card button')]
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey); opener?.focus?.() }
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="dialog-backdrop" onClick={(event) => { if (event.target === event.currentTarget) onCancel?.() }} role="presentation">
      <section className="dialog-card" role="dialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message">
        <h2 id="confirm-title">{title}</h2>
        <p id="confirm-message">{message}</p>
        <div className="dialog-actions">
          <button className="button-secondary" onClick={onCancel} ref={cancelRef} type="button">
            {cancelLabel}
          </button>
          <button className={danger ? 'button-primary danger-button' : 'button-primary'} onClick={onConfirm} type="button">
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

export default ConfirmDialog
