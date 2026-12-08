import { Cloud, CloudRain, CloudSun, Sun } from 'lucide-react'

import { useT } from '../../i18n/useT'
import { formatWeatherTime } from '../../utils/formatters'

const icons = {
  CLEAR: Sun,
  MOSTLY_CLEAR: Sun,
  PARTLY_CLOUDY: CloudSun,
  MOSTLY_CLOUDY: Cloud,
  CLOUDY: Cloud,
  LIGHT_RAIN_SHOWERS: CloudRain,
  CHANCE_OF_SHOWERS: CloudRain,
  SCATTERED_SHOWERS: CloudRain,
  RAIN_SHOWERS: CloudRain,
  HEAVY_RAIN_SHOWERS: CloudRain,
  LIGHT_TO_MODERATE_RAIN: CloudRain,
  MODERATE_TO_HEAVY_RAIN: CloudRain,
  RAIN: CloudRain,
  LIGHT_RAIN: CloudRain,
  HEAVY_RAIN: CloudRain,
}

const ItemWeather = ({ weather, onOpen }) => {
  const { t } = useT()
  if (!weather || weather.status !== 'available') return null
  const Icon = icons[weather.condition_code] || CloudSun
  const isHourly = weather.forecast_type === 'hourly'
  const temperature = isHourly
    ? `${Math.round(weather.temperature_c)}°C`
    : `${Math.round(weather.min_temperature_c)}–${Math.round(weather.max_temperature_c)}°C`
  const precipitation = isHourly
    ? `${t('rain')} ${weather.precipitation_probability}% ${t('at')} ${formatWeatherTime(weather.forecast_time, weather.time_zone)}`
    : `${t('rain')} ${weather.precipitation_probability}%`
  return (
    <button
      aria-label={t('weatherDetails')}
      className={`item-weather ${isHourly ? 'item-weather-hourly' : ''}`}
      onClick={onOpen}
      type="button"
    >
      <span className="item-weather-condition">
        <Icon aria-hidden="true" size={16} />
        <span>{t('weatherForecast')}</span>
      </span>
      <span className="item-weather-values">
        <strong>{temperature}</strong>
        <small><CloudRain aria-hidden="true" size={12} /> {precipitation}</small>
      </span>
    </button>
  )
}

export default ItemWeather
