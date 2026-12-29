import assert from 'node:assert/strict'
import { test } from 'node:test'
import { METRICS, metricByKey, showMetric, sortPlayers, standingsOf } from '../../src/leaderboard.ts'
import { emptyMetrics } from '../../src/scoring.ts'

const player = (name, figures) => ({ ...emptyMetrics(), id: name, name, ...figures })

const players = [
  player('Zoë', {}), // no plays
  player('Bo', { plays: 4, wins: 2, rankedPlays: 4, rankSum: 8000, high: 90, low: 20 }),
  player('An', { plays: 4, wins: 2, rankedPlays: 4, rankSum: 7000, high: 90, low: 30 }),
  player('Cas', { plays: 10, wins: 3, rankedPlays: 10, rankSum: 25000, high: 84, low: 0 }),
  player('Dirk', { plays: 1, wins: 1 }), // only cooperative, so no ranking and no points
]

const sorted = (metric, reversed) =>
  sortPlayers(players, { metric, reversed }).map(({ name, place }) => `${place ?? '–'} ${name}`)

// Best first, and then reversed: the same places, with missing values still last.
const expected = {
  wins: [
    ['1 Cas', '2 An', '2 Bo', '4 Dirk', '– Zoë'],
    ['4 Dirk', '2 An', '2 Bo', '1 Cas', '– Zoë'],
  ],
  losses: [
    ['1 Dirk', '2 An', '2 Bo', '4 Cas', '– Zoë'],
    ['4 Cas', '2 An', '2 Bo', '1 Dirk', '– Zoë'],
  ],
  winRate: [
    ['1 Dirk', '2 An', '2 Bo', '4 Cas', '– Zoë'],
    ['4 Cas', '2 An', '2 Bo', '1 Dirk', '– Zoë'],
  ],
  averageRank: [
    ['1 An', '2 Bo', '3 Cas', '– Dirk', '– Zoë'],
    ['3 Cas', '2 Bo', '1 An', '– Dirk', '– Zoë'],
  ],
  plays: [
    ['1 Cas', '2 An', '2 Bo', '4 Dirk', '– Zoë'],
    ['4 Dirk', '2 An', '2 Bo', '1 Cas', '– Zoë'],
  ],
  high: [
    ['1 An', '1 Bo', '3 Cas', '– Dirk', '– Zoë'],
    ['3 Cas', '1 An', '1 Bo', '– Dirk', '– Zoë'],
  ],
  low: [
    ['1 Cas', '2 Bo', '3 An', '– Dirk', '– Zoë'],
    ['3 An', '2 Bo', '1 Cas', '– Dirk', '– Zoë'],
  ],
}

test('covers every metric that can be sorted', () => {
  assert.deepEqual(
    METRICS.filter(({ best }) => best).map(({ key }) => key),
    Object.keys(expected),
  )
})

for (const [metric, [bestFirst, reversed]] of Object.entries(expected)) {
  test(`sorts by ${metric} both ways`, () => {
    assert.deepEqual(sorted(metric, false), bestFirst)
    assert.deepEqual(sorted(metric, true), reversed)
  })
}

test('orders equal values by more plays first', () => {
  const rows = [player('An', { plays: 2, wins: 1 }), player('Bo', { plays: 5, wins: 1 })]
  const result = sortPlayers(rows, { metric: 'wins', reversed: false })
  assert.deepEqual(result.map(({ name, place }) => [name, place]), [['Bo', 1], ['An', 1]])
})

test('shows each metric, and a dash without a value', () => {
  const show = (standing) => METRICS.map((metric) => showMetric(metric, standing))
  const some = player('An', { plays: 19, wins: 7, rankedPlays: 4, rankSum: 7100, high: 84, low: 0 })
  assert.deepEqual(show(some), ['7', '12', '7/12', '37%', '1,8', '19', '84', '0'])
  assert.deepEqual(show(players[0]), Array(8).fill('–'))
})

test('makes standings from the plays of one game', () => {
  const [an, bo] = standingsOf([
    {
      mode: 'solo',
      sides: [
        { playerIds: ['an'], score: 12, position: 1 },
        { playerIds: ['bo'], score: null, position: 2 },
      ],
    },
  ])
  assert.deepEqual([an.id, an.wins, an.high, an.low], ['an', 1, 12, 12])
  assert.deepEqual([bo.id, bo.wins, showMetric(metricByKey('high'), bo)], ['bo', 0, '–'])
  assert.deepEqual(standingsOf([]), [])
})
