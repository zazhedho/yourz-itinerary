import { useEffect, useState } from 'react'

import { getErrorMessage, getResponseData } from '../services/api'
import authService from '../services/authService'

const useRegisterStatus = () => {
  const [status, setStatus] = useState({ enabled: null, otp_enabled: false, otp_cooldown: 60 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [requestKey, setRequestKey] = useState(0)

  useEffect(() => {
    authService
      .getRegisterStatus()
      .then((response) => {
        setError('')
        const data = getResponseData(response) || {}
        setStatus({
          enabled: Boolean(data.enabled),
          otp_enabled: Boolean(data.otp_enabled),
          otp_cooldown: Number(data.otp_cooldown || 60),
        })
      })
      .catch((err) => {
        setStatus((current) => ({ ...current, enabled: false }))
        setError(getErrorMessage(err, 'Gagal mengecek status registrasi'))
      })
      .finally(() => setLoading(false))
  }, [requestKey])

  const retry = () => {
    setLoading(true)
    setRequestKey((current) => current + 1)
  }

  return { ...status, loading, error, retry }
}

export default useRegisterStatus
