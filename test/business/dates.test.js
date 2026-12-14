'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const { addLocalDays, formatLocalDate, toLocalDate } = require('../../library/data/dates')

process.env.TZ = 'America/Montreal'

test('Les dates Geotrek sans heure désignent le jour local', () => {
  assert.equal(toLocalDate('2026-03-08').toISOString(), '2026-03-08T05:00:00.000Z')
  assert.equal(formatLocalDate('2026-03-08'), '2026-03-08')
  assert.equal(formatLocalDate('2026-02-30'), 'Invalid date')
  assert.equal(formatLocalDate(new Date('2026-03-08T02:00:00Z')), '2026-03-07')
})

test('Le calcul des périodes conserve minuit lors du passage à l’heure d’été', () => {
  const day = toLocalDate('2026-03-08')
  const next = addLocalDays(day, 1)

  assert.equal(formatLocalDate(next), '2026-03-09')
  assert.equal(next.getHours(), 0)
  assert.equal(next.getTime() - day.getTime(), 23 * 60 * 60 * 1000)
})
