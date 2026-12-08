import { useLayoutEffect, useRef } from 'react'

const wrapDialogFocus = (event) => {
  if (event.key !== 'Tab') return

  const controls = [...event.currentTarget.querySelectorAll('a[href], button:not(:disabled)')]
    .filter((control) => control.tabIndex >= 0)
  if (!controls.length) return

  const first = controls[0]
  const last = controls.at(-1)
  const from = event.shiftKey ? first : last
  const active = document.activeElement
  if (active !== from && !(event.shiftKey && !controls.includes(active))) return

  // Native modals make the page inert, but Tab can still reach browser chrome.
  event.preventDefault()
  const to = event.shiftKey ? last : first
  to.focus()
}

const Modal = ({ className, labelledBy, describedBy, initialFocus, returnFocus, onDismiss, children }) => {
  const dialogRef = useRef(null)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    const opener = returnFocus ?? document.activeElement
    dialog.showModal()
    initialFocus.current?.focus()
    dialog.addEventListener('keydown', wrapDialogFocus)

    return () => {
      dialog.removeEventListener('keydown', wrapDialogFocus)
      dialog.close()
      opener?.focus()
    }
  }, [initialFocus, returnFocus])

  const dismiss = (event) => {
    event.preventDefault()
    onDismiss?.()
  }

  return (
    <dialog
      aria-describedby={describedBy}
      aria-labelledby={labelledBy}
      className={className}
      onCancel={dismiss}
      ref={dialogRef}
    >
      {children}
      <button
        aria-hidden="true"
        className="modal-backdrop-button"
        onClick={onDismiss}
        onMouseDown={(event) => event.preventDefault()}
        tabIndex={-1}
        type="button"
      />
    </dialog>
  )
}

export default Modal
