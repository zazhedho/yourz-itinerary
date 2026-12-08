import { useEffect, useMemo, useState } from 'react'
import { I18nContext } from './context'
import id from './id'
import en from './en'

const dictionaries = { id, en }

export const I18nProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    const saved = window.localStorage.getItem('language')
    if (saved === 'id' || saved === 'en') return saved
    return navigator.language.toLowerCase().startsWith('id') ? 'id' : 'en'
  })

  useEffect(() => {
    window.localStorage.setItem('language', language)
    document.documentElement.lang = language
  }, [language])

  const value = useMemo(() => ({
    language,
    locale: language === 'id' ? 'id-ID' : 'en-US',
    setLanguage,
    t: (key) => dictionaries[language][key] ?? key,
  }), [language])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
