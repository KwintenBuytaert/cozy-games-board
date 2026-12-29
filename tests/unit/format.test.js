import assert from 'node:assert/strict'
import { test } from 'node:test'

// West of Greenwich a date that is read as UTC shows up as the day before. Set before loading
// format.ts, which keeps the time zone from when it starts.
process.env.TZ = 'America/Los_Angeles'
const { formatDate, formatDateTime, formatPeriod } = await import('../../src/format.ts')

// Node versions differ in which kind of space they put around a dash.
const plain = (value) => value.replace(/\s/g, ' ')

test('formats a date as a local date', () => {
  assert.equal(formatDate('2027-01-01'), '1 januari 2027')
})

test('formats a date with its time', () => {
  assert.equal(plain(formatDateTime(new Date(2026, 11, 29, 15, 5))), '29 dec 2026, 15:05')
})

test('formats a period without repeating what is the same', () => {
  assert.equal(
    plain(formatPeriod('2026-12-28', '2027-01-03')),
    '28 december 2026 – 3 januari 2027',
  )
  assert.match(plain(formatPeriod('2027-01-01', '2027-01-05')), /^1 ?– ?5 januari 2027$/)
  assert.equal(formatPeriod('2027-01-01', '2027-01-01'), '1 januari 2027')
})
