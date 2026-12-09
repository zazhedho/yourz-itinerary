import { useEffect, useRef } from 'react'
import { useBlocker } from 'react-router-dom'
import { useT } from '../i18n/useT'
import { useConfirm } from './useConfirm'

const defaultSaved = { current: false }

const useDirtyGuard = (dirty, saved = defaultSaved) => {
  const { t } = useT()
  const { confirm, dialogProps } = useConfirm()
  const blocker = useBlocker(() => dirty && !saved.current)
  const pending = useRef(false)

  useEffect(() => {
    if (blocker.state !== 'blocked' || pending.current) return
    pending.current = true
    confirm({ title: t('dirtyTitle'), message: t('dirtyMessage'), confirmLabel: t('dirtyLeave'), cancelLabel: t('dirtyStay') }).then((leave) => {
      pending.current = false
      if (leave) blocker.proceed()
      else blocker.reset()
    })
  }, [blocker, confirm, t])
  return dialogProps
}

export default useDirtyGuard
