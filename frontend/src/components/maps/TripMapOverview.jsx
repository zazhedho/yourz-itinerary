import { GoogleMap, useLoadScript } from '@react-google-maps/api'
import { useEffect, useMemo, useRef, useState } from 'react'

import { useT } from '../../i18n/useT'
import { getPinnedItems, getTripMapCenter } from '../../utils/tripMap'
import { getGoogleMapsApiKey, getGoogleMapsMapId } from '../../utils/runtimeConfig'

const libraries = ['places']
const mapContainerStyle = { width: '100%', height: '100%' }
const tones = ['coral', 'mustard', 'sky', 'leaf']
const toneOf = (dayNumber) => tones[((Number(dayNumber) || 1) - 1) % tones.length]

const TripMapOverviewContent = ({ apiKey, days = [] }) => {
  const { t } = useT()
  const markerRefs = useRef([])
  const [dayId, setDayId] = useState('all')
  const [map, setMap] = useState(null)
  const [selectedItemId, setSelectedItemId] = useState('')
  const [collapsedMapDays, setCollapsedMapDays] = useState({})
  const mapId = getGoogleMapsMapId()
  const items = useMemo(() => getPinnedItems(days, dayId), [days, dayId])
  const center = useMemo(() => getTripMapCenter(items), [items])
  const selectedItem = items.find((item) => item.id === selectedItemId) || items[0]

  const toggleMapDay = (dId) => {
    setCollapsedMapDays(prev => ({
      ...prev,
      [dId]: !prev[dId]
    }))
  }

  const groupedItems = useMemo(() => {
    const groups = []
    items.forEach(item => {
      let group = groups.find(g => g.dayNumber === item.dayNumber)
      if (!group) {
        group = { dayNumber: item.dayNumber, items: [] }
        groups.push(group)
      }
      group.items.push(item)
    })
    return groups.sort((a, b) => a.dayNumber - b.dayNumber)
  }, [items])
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: apiKey,
    libraries,
  })

  useEffect(() => {
    if (!map || !isLoaded) return undefined

    let active = true

    const syncMarkers = async () => {
      // A half-loaded Maps SDK (bad key or map id) throws on detach; never let that crash the page.
      markerRefs.current.forEach((marker) => {
        try { marker.map = null } catch { /* ignore */ }
      })
      markerRefs.current = []

      const { AdvancedMarkerElement } = await window.google.maps.importLibrary('marker')
      if (!active) return

      markerRefs.current = items.map((item, index) => {
        const pin = document.createElement('div')
        pin.className = `atlas-marker atlas-marker--${toneOf(item.dayNumber)}`
        const label = document.createElement('b')
        label.textContent = String(index + 1)
        pin.appendChild(label)
        const marker = new AdvancedMarkerElement({
          map,
          content: pin,
          position: { lat: item.lat, lng: item.lng },
          title: item.title,
        })
        marker.addListener('click', () => setSelectedItemId(item.id))
        return marker
      })
    }

    syncMarkers().catch((error) => console.warn('Could not draw the trip markers', error))
    map.panTo(center)

    return () => {
      active = false
      // A half-loaded Maps SDK (bad key or map id) throws on detach; never let that crash the page.
      markerRefs.current.forEach((marker) => {
        try { marker.map = null } catch { /* ignore */ }
      })
      markerRefs.current = []
    }
  }, [center, isLoaded, items, map])

  const fallbackMessage = loadError ? 'mapUnavailable' : 'loadingMap'
  const numbers = new Map(items.map((item, index) => [item.id, index + 1]))
  return (
    <section className="atlas">
      <header className="atlas-head">
        <h2>{t('mapPins')}</h2>
        <span className="atlas-count">{items.length} {t('places')}</span>
      </header>
      <fieldset className="atlas-tabs" aria-label={t('filterDays')}>
        <button aria-label={t('filterAll')} className={dayId === 'all' ? 'active' : ''} onClick={() => setDayId('all')} type="button">
          {t('all')}
        </button>
        {days.map((day) => (
          <button aria-label={`${t('filterDay')} ${day.day_number}`} className={`atlas-tab--${toneOf(day.day_number)}${dayId === day.id ? ' active' : ''}`} key={day.id} onClick={() => setDayId(day.id)} type="button">
            {t('day')} {day.day_number}
          </button>
        ))}
      </fieldset>
      <div className="atlas-layout">
        <div className="atlas-map">
          <span className="washi washi--mustard" aria-hidden="true" />
          {!loadError && isLoaded ? (
            <GoogleMap
              center={center}
              mapContainerStyle={mapContainerStyle}
              onLoad={setMap}
              onUnmount={() => setMap(null)}
              options={{
                clickableIcons: false,
                disableDefaultUI: true,
                mapId,
                zoomControl: true,
              }}
              zoom={items.length ? 13 : 11}
            />
          ) : (
            <div className="atlas-fallback">{t(fallbackMessage)}</div>
          )}
        </div>
        <div className="atlas-route">
          {groupedItems.length ? (
            groupedItems.map((group) => (
              <div key={group.dayNumber} className={`atlas-group atlas-group--${toneOf(group.dayNumber)}`}>
                <button
                  aria-expanded={!collapsedMapDays[group.dayNumber]}
                  className="atlas-group-head"
                  onClick={() => toggleMapDay(group.dayNumber)}
                  type="button"
                >
                  <span>{t('day')} {group.dayNumber}</span>
                  <svg
                    aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    className={collapsedMapDays[group.dayNumber] ? 'map-chevron collapsed' : 'map-chevron'}
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
                {!collapsedMapDays[group.dayNumber] && (
                  <ol className="atlas-stops">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <button
                          aria-current={selectedItem?.id === item.id ? 'true' : undefined}
                          className={selectedItem?.id === item.id ? 'atlas-stop active' : 'atlas-stop'}
                          onClick={() => setSelectedItemId(item.id)}
                          type="button"
                        >
                          <span aria-hidden="true" className="atlas-num"><b>{numbers.get(item.id)}</b></span>
                          <span className="atlas-stop-text">
                            <strong>{item.title}</strong>
                            <small>{item.location_name ? item.location_name : t('noLocation')}</small>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))
          ) : (
            <p className="atlas-empty">{t('noPins')}</p>
          )}
        </div>
      </div>
    </section>
  )
}

const TripMapOverview = ({ days = [] }) => {
  const { t } = useT()
  const apiKey = getGoogleMapsApiKey()
  if (!apiKey) return <section className="trip-map-unavailable"><h2>{t('map')}</h2><p>{t('mapUnavailable')}</p></section>
  return <TripMapOverviewContent apiKey={apiKey} days={days} />
}

export default TripMapOverview
