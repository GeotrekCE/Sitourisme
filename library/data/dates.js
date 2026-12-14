'use strict'

function toLocalDate(value) {
  if (value === undefined) return new Date()
  if (value === null) return new Date(NaN)

  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    // Geotrek's date-only fields refer to a local day. Date parses a bare ISO
    // date in UTC, so supply an explicit local time.
    const date = new Date(`${value}T00:00:00`)
    return formatLocalDate(date) === value ? date : new Date(NaN)
  }

  return new Date(value)
}

function formatLocalDate(value) {
  const date = value instanceof Date ? value : toLocalDate(value)
  if (Number.isNaN(date.getTime())) return 'Invalid date'

  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addLocalDays(value, days) {
  const date = toLocalDate(value)
  date.setDate(date.getDate() + days)
  return date
}

module.exports = { toLocalDate, formatLocalDate, addLocalDays }
