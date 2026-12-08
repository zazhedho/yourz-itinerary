import { Wind, X } from 'lucide-react'
import { useRef } from 'react'
import Modal from '../common/Modal'

import { useT } from '../../i18n/useT'
import { formatWeatherTime } from '../../utils/formatters'

const WeatherSheet = ({ weather, onClose, returnFocus }) => {
  const { t, locale } = useT()
  const sheetRef = useRef(null)

  if (!weather) return null
  const isHourly = weather.forecast_type === 'hourly'
  const date = weather.forecast_date
    ? new Date(`${weather.forecast_date}T00:00:00`).toLocaleDateString(locale, { dateStyle: 'long' })
    : t('dateUnavailable')
  const feelsLike = [weather.feels_like_min_c, weather.feels_like_max_c]
    .filter((value) => value != null)
    .map((value) => `${Math.round(value)}°C`)
    .join(' – ')
  const hourlyFeelsLike = weather.feels_like_c != null ? `${Math.round(weather.feels_like_c)}°C` : ''

  return (
    <Modal
      className="weather-sheet-backdrop"
      initialFocus={sheetRef}
      labelledBy="weather-sheet-title"
      onDismiss={onClose}
      returnFocus={returnFocus}
    >
      <div className="weather-sheet" ref={sheetRef} tabIndex={-1}>
        <div className="weather-sheet-heading">
          <div>
            <h2 id="weather-sheet-title">{t('weatherForecast')}</h2>
            <span>{date}{isHourly && ` · ${t('at')} ${formatWeatherTime(weather.forecast_time, weather.time_zone)}`}</span>
          </div>
          <button aria-label={t('closeWeather')} className="modal-close" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </div>
        <div className="weather-sheet-temperature">
          <strong>{isHourly ? `${Math.round(weather.temperature_c)}°C` : `${Math.round(weather.min_temperature_c)}–${Math.round(weather.max_temperature_c)}°C`}</strong>
          <span>{t('rainChance')} {weather.precipitation_probability}%</span>
        </div>
        <dl className="weather-detail-grid">
          {(isHourly ? hourlyFeelsLike : feelsLike) && <div><dt>{t('feelsLike')}</dt><dd>{isHourly ? hourlyFeelsLike : feelsLike}</dd></div>}
          <div><dt>{t('humidity')}</dt><dd>{weather.humidity_percent}%</dd></div>
          <div><dt><Wind aria-hidden="true" size={14} /> {t('windSpeed')}</dt><dd>{weather.wind_speed_kph} km/h</dd></div>
        </dl>
        <p className="weather-sheet-attribution">
          <span>{t('weatherSource')}</span>
          <span className="google-maps-attribution" translate="no">Google Maps</span>
        </p>
      </div>
    </Modal>
  )
}

export default WeatherSheet
