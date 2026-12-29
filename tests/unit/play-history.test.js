import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  dayRange,
  EMPTY_SEARCH,
  groupByDay,
  matchesFilters,
  orderedRange,
  parseSearch,
  playsOf,
  recentDay,
  recentRange,
  searchQuery,
  sortByScore,
} from '../../src/play-history.ts'
import { parseHash } from '../../src/route-match.ts'

const at = (text) => ({ toDate: () => new Date(text), toMillis: () => new Date(text).getTime() })

/** `scores` is an object of players with their points, or null for each player without points. */
function play(id, time, scores, gameId = 'catan') {
  const sides = Object.entries(scores).map(([names, score], index) => ({
    playerIds: names.split('+'),
    score,
    position: index + 1,
  }))
  return { id, gameId, mode: 'solo', scoring: 'highest', playedAt: at(time), sides }
}
const ids = (plays) => plays.map(({ id }) => id)

test('the address holds the whole search', () => {
  const search = {
    gameId: 'catan',
    playerIds: ['ada', 'pip'],
    from: '2026-12-28T18:00',
    to: '2026-12-28T23:59',
    sorting: 'lowest',
  }
  assert.deepEqual(parseSearch(parseHash(`#/${searchQuery(search)}`).query), search)
  assert.equal(searchQuery(EMPTY_SEARCH), '')
  assert.deepEqual(parseSearch({}), EMPTY_SEARCH)
})

test('an address can hold nonsense, and sorts by score only with a game', () => {
  const query = { spelers: ',ada,,ada', van: 'gisteren', tot: '', op: 'hoogste-score' }
  assert.deepEqual(parseSearch(query), { ...EMPTY_SEARCH, playerIds: ['ada'] })
  assert.equal(parseSearch({ spel: 'catan', op: 'onzin' }).sorting, 'newest')
  assert.equal(searchQuery({ ...EMPTY_SEARCH, sorting: 'highest' }), '')
})

test('a play has to fit every filter, with all players', () => {
  const played = play('a', '2026-12-28T20:30:45', { 'ada+pip': 5, noor: 3 })
  const fits = (filters) => matchesFilters(played, { ...EMPTY_SEARCH, ...filters })
  assert.ok(fits({}))
  assert.ok(fits({ gameId: 'catan', playerIds: ['noor', 'pip'] }))
  assert.ok(!fits({ gameId: 'azul' }))
  assert.ok(!fits({ playerIds: ['ada', 'lars'] }))
  assert.ok(fits({ from: '2026-12-28T20:30', to: '2026-12-28T20:30' })) // the whole minute
  assert.ok(!fits({ from: '2026-12-28T20:31' }))
  assert.ok(!fits({ to: '2026-12-28T20:29' }))
})

test('knows today and yesterday, also around new year', () => {
  const now = new Date('2027-01-01T00:10:00')
  assert.deepEqual(dayRange('yesterday', now), { from: '2026-12-31T00:00', to: '2026-12-31T23:59' })
  assert.equal(recentDay('2027-01-01', now), 'today')
  assert.equal(recentDay('2026-12-30', now), undefined)
  assert.equal(recentRange(dayRange('today', now), now), 'today')
  assert.equal(recentRange({ from: '2027-01-01T00:00', to: '' }, now), undefined)
  assert.deepEqual(orderedRange('2027-01-02T10:00', '2027-01-01T10:00'), {
    from: '2027-01-01T10:00',
    to: '2027-01-02T10:00',
  })
})

test('groups by local day and keeps the order', () => {
  const days = groupByDay([
    play('c', '2026-12-29T00:05:00', {}),
    play('b', '2026-12-28T23:55:00', {}),
    play('a', '2026-12-28T10:00:00', {}),
  ])
  assert.deepEqual(
    days.map(({ date, plays }) => [date, ids(plays)]),
    [['2026-12-29', ['c']], ['2026-12-28', ['b', 'a']]],
  )
})

test('sorts by score, for everyone or for one player', () => {
  const { a, b, c, d } = {
    a: play('a', '2026-12-01T10:00:00', { 'ada+noor': 50, pip: 20 }),
    b: play('b', '2026-12-02T10:00:00', { pip: 50, ada: -3 }),
    c: play('c', '2026-12-03T10:00:00', { lars: 7 }),
    d: play('d', '2026-12-04T10:00:00', { ada: null, pip: null }),
  }
  const all = playsOf({ id: 'catan', plays: { a, b, c, d } })
  const sorted = (...how) => sortByScore(all, ...how).map(({ play, score }) => [play.id, score])
  assert.deepEqual(sorted('highest'), [['b', 50], ['a', 50], ['c', 7]])
  assert.deepEqual(sorted('lowest'), [['b', -3], ['c', 7], ['a', 20]])
  assert.deepEqual(sorted('highest', 'ada'), [['a', 50], ['b', -3]])
  assert.deepEqual(sortByScore([a], 'highest')[0].playerIds, ['ada', 'noor'])
  assert.deepEqual(sortByScore([a], 'highest', 'noor')[0].playerIds, ['noor'])
})
