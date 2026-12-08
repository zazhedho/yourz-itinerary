import { Navigate, useLocation } from 'react-router-dom'

const ItineraryItemReorder = () => {
  const { state } = useLocation()
  const tripId = state?.tripId || state?.day?.trip_id
  return <Navigate to={tripId ? `/trips/${tripId}` : '/trips'} replace />
}
export default ItineraryItemReorder
