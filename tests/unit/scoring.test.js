import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  averageRank,
  checkSides,
  difference,
  emptyMetrics,
  losses,
  metricsOf,
  playScore,
  rankSides,
  sameMetrics,
  scaledRank,
  scoreRange,
  top,
  total,
  winRate,
} from '../../src/scoring.ts'

// 'AB' is a side with players A and B.
const side = (players, score = null) => ({ playerIds: [...players], score })
const play = (scoring, sides, mode = 'solo') => ({ mode, sides: rankSides(sides, scoring) })
const order = (...sides) => play('order', sides.map((players) => side(players)))
const points = (scoring, ...scores) =>
  play(scoring, scores.map((score, index) => side('ABCDEFGH'[index], score)))
const coop = (players, position) => ({ mode: 'coop', sides: [{ ...side(players), position }] })

const metrics = (values) => ({ ...emptyMetrics(), ...values })

function assertSame(actual, expected) {
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort())
  for (const id of Object.keys(expected)) {
    assert.ok(sameMetrics(actual[id], expected[id]), `${id}: ${JSON.stringify(actual[id])}`)
  }
}

// Per player: rank in thousandths, who they lost to, and who was last when they won.
const cases = [
  ['order', order('A', 'B', 'C'), { A: [1000, '', 'C'], B: [2500, 'A', ''], C: [4000, 'A', ''] }],
  ['two players', order('A', 'B'), { A: [1000, '', 'B'], B: [4000, 'A', ''] }],
  [
    'shared first place',
    points('highest', 50, 50, 30),
    { A: [1000, '', 'C'], B: [1000, '', 'C'], C: [4000, 'AB', ''] },
  ],
  [
    'shared last place',
    points('highest', 50, 30, 30),
    { A: [1000, '', 'BC'], B: [2500, 'A', ''], C: [2500, 'A', ''] },
  ],
  ['all equal', points('highest', 5, 5), { A: [1000, '', ''], B: [1000, '', ''] }],
  [
    'two teams',
    order('AB', 'CD'),
    { A: [1000, '', 'CD'], B: [1000, '', 'CD'], C: [4000, 'AB', ''], D: [4000, 'AB', ''] },
  ],
  [
    'three teams of unequal size',
    order('A', 'BC', 'D'),
    { A: [1000, '', 'D'], B: [2500, 'A', ''], C: [2500, 'A', ''], D: [4000, 'A', ''] },
  ],
]

for (const [name, result, expected] of cases) {
  test(`metrics: ${name}`, () => {
    const count = (players) => Object.fromEntries([...players].map((id) => [id, 1]))
    const everyone = Object.keys(expected)
    const full = everyone.map((id) => {
      const [rankSum, lostTo, assistedBy] = expected[id]
      return [
        id,
        {
          plays: 1,
          wins: rankSum === 1000 ? 1 : 0,
          rankedPlays: 1,
          rankSum,
          playedWith: count(everyone.filter((other) => other !== id)),
          lostTo: count(lostTo),
          assistedBy: count(assistedBy),
        },
      ]
    })
    assertSame(metricsOf(result), Object.fromEntries(full))
  })
}

test('metrics: cooperative changes only plays, wins and playedWith', () => {
  for (const [position, wins] of [[1, 1], [2, 0]]) {
    assertSame(metricsOf(coop('AB', position)), {
      A: metrics({ plays: 1, wins, playedWith: { B: 1 } }),
      B: metrics({ plays: 1, wins, playedWith: { A: 1 } }),
    })
  }
})

test('sorts by points and shares places', () => {
  for (const [scoring, scores, expected] of [
    ['highest', [50, 50, 30], 'A1 B1 C3'],
    ['highest', [50, 30, 30], 'A1 B2 C2'],
    ['lowest', [3, 10, 7], 'A1 C2 B3'],
    ['highest', [-2, 1.5, 0, 1.25], 'B1 D2 C3 A4'],
    ['highest', [null, 0, null, -5], 'B1 D2 A3 C3'],
  ]) {
    const { sides } = points(scoring, ...scores)
    assert.equal(sides.map((s) => s.playerIds[0] + s.position).join(' '), expected)
  }
})

test('rescales places as if four played', () => {
  assert.equal(scaledRank(2, 6), 1600)
  assert.equal(scaledRank(2, 8), 1429)
})

test('correcting equals removing and adding, and total equals the sum', () => {
  const before = points('highest', 50, 50, 30)
  const after = order('CD', 'A')
  assert.deepEqual(difference(before, before), {})

  // Adds up changes the way the app does when it saves.
  const sum = (...changes) => {
    const result = {}
    for (const [id, change] of changes.flatMap(Object.entries)) {
      const metrics = (result[id] ??= emptyMetrics())
      for (const [key, value] of Object.entries(change)) {
        if (typeof value === 'number') metrics[key] += value
        else for (const other in value) metrics[key][other] = (metrics[key][other] ?? 0) + value[other]
      }
    }
    return result
  }
  const zero = { A: emptyMetrics(), B: emptyMetrics(), C: emptyMetrics() }
  assertSame(sum(difference(null, before), difference(before, null)), zero)
  assertSame(
    difference(before, after),
    sum(difference(before, null), difference(null, after)),
  )
  assertSame(total([before, after]), sum(difference(null, before), difference(null, after)))
})

test('finds the highest and lowest scores', () => {
  const teams = play('highest', [side('AB', 0), side('C', -5)], 'teams')
  const plays = [teams, points('highest', 12, -3), order('A', 'D')]
  assert.deepEqual(scoreRange(plays), {
    A: { high: 12, low: 0 },
    B: { high: 0, low: -3 },
    C: { high: -5, low: -5 },
  })
  assert.equal(playScore(teams, 'high'), 0)
  assert.equal(playScore(teams, 'low'), -5)
  assert.equal(playScore(teams, 'low', 'B'), 0)
  assert.equal(playScore(teams, 'high', 'D'), null)
  assert.equal(playScore(order('A', 'B'), 'high'), null)
})

test('averages, losses and the highest counts', () => {
  const some = metrics({ plays: 4, wins: 1, rankedPlays: 2, rankSum: 5000 })
  assert.deepEqual([averageRank(some), winRate(some), losses(some)], [2.5, 0.25, 3])
  assert.deepEqual([averageRank(emptyMetrics()), winRate(emptyMetrics())], [null, null])
  assert.deepEqual(top({ A: 2, B: 1, C: 2 }), { ids: ['A', 'C'], count: 2 })
  assert.deepEqual(top({ A: 0 }), { ids: [], count: 0 })
})

test('checks the sides', () => {
  for (const [sides, mode, scoring, expected] of [
    [[side('A'), side('B')], 'solo', 'order', []],
    [[side('A')], 'coop', 'highest', []],
    [[side('A', 0), side('B', -1)], 'solo', 'highest', []],
    [[side('A', 3), side('B')], 'solo', 'lowest', ['missing-score']],
    [[side('AB', 3), side('C')], 'teams', 'highest', ['missing-score']],
    [[side('AB')], 'teams', 'order', ['too-few-sides']],
    [[], 'coop', 'order', ['too-few-sides']],
    [[side('AB'), side('')], 'teams', 'order', ['empty-side']],
    [[side('AB'), side('A')], 'teams', 'order', ['duplicate-player']],
  ]) {
    assert.deepEqual(checkSides(sides, mode, scoring), expected)
  }
})
