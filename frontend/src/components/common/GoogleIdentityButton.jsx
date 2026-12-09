import { useEffect, useRef, useState } from 'react'

import { useT } from '../../i18n/useT'
import { getGoogleClientId } from '../../utils/runtimeConfig'

const googleScriptId = 'google-identity-services-script'

const ensureGoogleScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve()

  const existing = document.getElementById(googleScriptId)
  if (existing?.dataset.loaded === 'true') return Promise.resolve()

  return new Promise((resolve, reject) => {
    const script = existing || document.createElement('script')
    script.id = googleScriptId
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => {
      script.dataset.loaded = 'true'
      resolve()
    }
    script.onerror = () => reject(new Error('google_script_error'))

    if (!existing) document.head.appendChild(script)
  })
}

const GoogleIdentityButton = ({ disabled = false, onCredential, onError, text = 'continue_with' }) => {
  const { language, t } = useT()
  const containerRef = useRef(null)
  const onCredentialRef = useRef(onCredential)
  const onErrorRef = useRef(onError)
  const [available, setAvailable] = useState(false)
  const clientId = getGoogleClientId()

  useEffect(() => {
    onCredentialRef.current = onCredential
  }, [onCredential])

  useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      if (!clientId) {
        setAvailable(false)
        return
      }

      try {
        await ensureGoogleScript()
      } catch {
        if (!cancelled) {
          setAvailable(false)
          onErrorRef.current?.(t('auth87'))
        }
        return
      }

      if (cancelled) return
      const api = window.google?.accounts?.id
      if (!api || !containerRef.current) {
        setAvailable(false)
        onErrorRef.current?.(t('auth88'))
        return
      }

      api.initialize({
        client_id: clientId,
        callback: async (response) => {
          const token = String(response.credential || '').trim()
          if (!token) {
            onErrorRef.current?.(t('auth89'))
            return
          }
          try {
            await onCredentialRef.current(token)
          } catch {
            onErrorRef.current?.(t('auth89'))
          }
        },
      })

      containerRef.current.innerHTML = ''
      api.renderButton(containerRef.current, {
        locale: language,
        type: 'standard',
        theme: 'outline',
        text,
        shape: 'pill',
        size: 'large',
        width: Math.min(320, containerRef.current.clientWidth),
        logo_alignment: 'left',
      })
      setAvailable(true)
    }

    init().catch(() => {
      if (!cancelled) {
        setAvailable(false)
        onErrorRef.current?.(t('auth88'))
      }
    })

    return () => {
      cancelled = true
    }
  }, [clientId, text, language, t])

  return (
    <div className="google-auth-block">
      <div
        ref={containerRef}
        aria-disabled={!available || disabled}
        className={`google-identity-button ${!available || disabled ? 'disabled' : ''}`}
      />
      <div className="auth-divider">
        <span>{t('auth90')}</span>
      </div>
    </div>
  )
}

export default GoogleIdentityButton
