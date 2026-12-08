import { useT } from '../../i18n/useT'

const LanguageSwitch = () => {
  const { language, setLanguage, t } = useT()

  return (
    <div className="language-switch" role="group" aria-label={t('language')}>
      {['id', 'en'].map((option) => (
        <button key={option} type="button" aria-pressed={language === option} onClick={() => setLanguage(option)}>
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  )
}

export default LanguageSwitch
