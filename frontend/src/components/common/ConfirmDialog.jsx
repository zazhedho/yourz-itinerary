import { useRef } from 'react'
import Modal from './Modal'

const ConfirmDialog = ({ open, title, message, confirmLabel = 'Konfirmasi', cancelLabel = 'Batal', danger, onCancel, onConfirm }) => {
  const cancelRef = useRef(null)

  if (!open) return null

  return (
    <Modal
      className="dialog-backdrop"
      describedBy="confirm-message"
      initialFocus={cancelRef}
      labelledBy="confirm-title"
      onDismiss={onCancel}
    >
      <div className="dialog-card">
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
      </div>
    </Modal>
  )
}

export default ConfirmDialog
