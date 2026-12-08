import { useT } from '../../i18n/useT'

const LanguageSwitch = () => {
  const { language, setLanguage, t } = useT()

  return (
    <fieldset className="language-switch" aria-label={t('language')}>
      {['id', 'en'].map((option) => (
        <button key={option} type="button" aria-pressed={language === option} onClick={() => setLanguage(option)}>
          {option.toUpperCase()}
        </button>
      ))}
    </fieldset>
  )
}

export default LanguageSwitch
