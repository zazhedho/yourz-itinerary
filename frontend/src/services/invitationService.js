import api from './api'

const invitationService = {
  create: (tripId, payload) => api.post(`/trips/${tripId}/invitations`, payload),
  list: (tripId) => api.get(`/trips/${tripId}/invitations`),
  resend: (tripId, id) => api.post(`/trips/${tripId}/invitations/${id}/resend`),
  revoke: (tripId, id) => api.delete(`/trips/${tripId}/invitations/${id}`),
  preview: (token) => api.post('/invitations/preview', { token }),
  accept: (token) => api.post('/invitations/accept', { token }),
}

export default invitationService
