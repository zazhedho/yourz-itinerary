import api from './api'

const tripMemberService = {
  updateRole: (tripId, memberId, payload) => api.put(`/trips/${tripId}/members/${memberId}`, payload),
  remove: (tripId, memberId) => api.delete(`/trips/${tripId}/members/${memberId}`),
  leaveTrip: (tripId) => api.delete(`/trips/${tripId}/leave`),
}

export default tripMemberService
