export const formatDate = (dateString, locale = 'id-ID') => {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return dateString
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date)
  } catch {
    return dateString
  }
}

export const formatDateRange = (startDate, endDate, locale = 'id-ID') => {
  if (startDate && endDate) return `${formatDate(startDate, locale)} - ${formatDate(endDate, locale)}`
  if (startDate) return formatDate(startDate, locale)
  if (endDate) return formatDate(endDate, locale)
  return locale.startsWith('id') ? 'Tanggal belum diatur' : 'Dates not set'
}

export const formatMoney = (value, currency = 'IDR', locale = 'id-ID') =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

export const roleLabel = (role) => {
  if (role === 'owner') return 'Owner'
  if (role === 'editor') return 'Editor'
  if (role === 'viewer') return 'Viewer'
  return role || '-'
}

export const formatTime = (timeString) => {
  if (!timeString) return ''
  const parts = timeString.split(':')
  if (parts.length >= 2) {
    return `${parts[0]}:${parts[1]}`
  }
  return timeString
}

export const formatWeatherTime = (dateString, timeZone) => {
  const date = new Date(dateString)
  if (!dateString || Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: timeZone || undefined,
  })
}

export const formatShortDateTime = (dateString) => {
  if (!dateString) return ''
  try {
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return dateString
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  } catch {
    return dateString
  }
}
