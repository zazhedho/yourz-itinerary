import { GoogleMap, useLoadScript } from '@react-google-maps/api'
import { MapPin } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { useT } from '../../i18n/useT'
import { getPinnedItems, getTripMapCenter } from '../../utils/tripMap'
import { getGoogleMapsApiKey, getGoogleMapsMapId } from '../../utils/runtimeConfig'

const libraries = ['places']
const mapContainerStyle = { width: '100%', height: '100%' }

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

      markerRefs.current = items.map((item) => {
        const marker = new AdvancedMarkerElement({
          map,
          position: { lat: item.lat, lng: item.lng },
          title: item.title,
        })
        marker.addListener('click', () => setSelectedItemId(item.id))
        return marker
      })
    }

    syncMarkers()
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

  return (
    <section className="content-section trip-map-section">
      <div className="section-heading">
        <div>
          <h2>{t('mapPins')}</h2>
        </div>
      </div>
      <div className="map-day-filter" aria-label={t('filterDays')} role="group">
        <button aria-label={t('filterAll')} className={dayId === 'all' ? 'active' : ''} onClick={() => setDayId('all')} type="button">
          {t('all')}
        </button>
        {days.map((day) => (
          <button aria-label={`${t('filterDay')} ${day.day_number}`} className={dayId === day.id ? 'active' : ''} key={day.id} onClick={() => setDayId(day.id)} type="button">
            {t('day')} {day.day_number}
          </button>
        ))}
      </div>
      <div className="trip-map-layout">
        <div className="trip-map-canvas">
          {loadError ? (
            <div className="map-placeholder">{t('mapUnavailable')}</div>
          ) : isLoaded ? (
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
            <div className="map-placeholder">{t('loadingMap')}</div>
          )}
        </div>
        <div className="map-pin-list">
          {groupedItems.length ? (
            groupedItems.map((group) => (
              <div key={group.dayNumber} className="map-pin-group">
                <button 
                  className="map-pin-group-header" 
                  onClick={() => toggleMapDay(group.dayNumber)}
                  type="button"
                >
                  <span className="map-day-label">{t('day')} {group.dayNumber}</span>
                  <svg 
                    width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    className={collapsedMapDays[group.dayNumber] ? 'map-chevron collapsed' : 'map-chevron'}
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </button>
                <div className={`map-pin-group-wrapper ${collapsedMapDays[group.dayNumber] ? 'collapsed' : ''}`}>
                  <div className="map-pin-group-content">
                    {group.items.map((item) => (
                      <button
                      className={selectedItem?.id === item.id ? 'active map-pin-item' : 'map-pin-item'}
                      key={item.id}
                      onClick={() => setSelectedItemId(item.id)}
                      type="button"
                    >
                      <MapPin size={15} />
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.location_name ? item.location_name : t('noLocation')}</small>
                      </span>
                    </button>
                  ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="map-empty">{t('noPins')}</div>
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
