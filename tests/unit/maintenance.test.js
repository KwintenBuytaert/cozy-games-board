import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  gameRepairs,
  inGroups,
  metricChanges,
  playerRepairs,
  replacePlayer,
  sameData,
} from '../../src/maintenance.ts'
import { emptyMetrics, total } from '../../src/scoring.ts'

// Everyone for themselves, the winner first.
const play = (id, players, gameId = 'catan') => ({
  id,
  gameId,
  mode: 'solo',
  scoring: 'order',
  playedAt: { seconds: 1, nanoseconds: 0 },
  sides: [...players].map((player, index) => ({ playerIds: [player], score: null, position: index + 1 })),
  playerIds: [...players],
  updatedBy: 'ada',
})
const result = ({ mode, scoring, playedAt, sides }) => ({ mode, scoring, playedAt, sides })
const participants = (plays) =>
  Object.entries(total(plays)).map(([id, metrics]) => ({ id, addedBy: 'ada', ...metrics }))

const plays = [play('p1', 'ABC'), play('p2', 'BA'), play('p3', 'CA', 'azul')]

test('finds players with wrong metrics', () => {
  const stored = [...participants(plays), { id: 'D', addedBy: 'ada', ...emptyMetrics() }]
  stored[0].lostTo.D = 0 // equals a missing entry
  assert.deepEqual(playerRepairs(stored, plays), [])

  stored[0].wins = 5
  stored[1].lostTo.D = 2
  stored[3].plays = 1 // without any play
  const repairs = playerRepairs(stored, plays)
  assert.deepEqual(repairs.map(({ playerId }) => playerId), ['A', 'B', 'D'])
  assert.deepEqual(metricChanges(repairs[0].stored, repairs[0].correct), [
    { metric: 'wins', otherId: '', stored: 5, correct: 1 },
  ])
  assert.deepEqual(metricChanges(repairs[1].stored, repairs[1].correct), [
    { metric: 'lostTo', otherId: 'D', stored: 2, correct: 0 },
  ])
  assert.deepEqual(repairs[2].correct, emptyMetrics())

  const [missing] = playerRepairs(stored.slice(1), plays).filter(({ missing }) => missing)
  assert.deepEqual([missing.playerId, missing.correct], ['A', total(plays).A])
})

test('finds games with wrong results', () => {
  const [p1, p2, p3] = plays.map(result)
  const good = [{ id: 'catan', plays: { p2, p1 } }, { id: 'azul', plays: { p3 } }, { id: 'golf', plays: {} }]
  assert.deepEqual(gameRepairs(good, plays), [])

  const other = result(play('p1', 'BAC'))
  assert.deepEqual(gameRepairs([{ id: 'catan', plays: { p1: other, p2, old: p2 } }], plays), [
    { gameId: 'catan', playIds: ['p1', 'old'], correct: { p1, p2 } },
    { gameId: 'azul', playIds: ['p3'], correct: { p3 } },
  ])
  assert.deepEqual(gameRepairs([{ id: 'golf', plays: { old: p1 } }], []), [
    { gameId: 'golf', playIds: ['old'], correct: {} },
  ])
})

test('compares documents', () => {
  assert.ok(sameData({ a: 1, b: { c: [1, 2], d: null } }, { b: { d: null, c: [1, 2] }, a: 1 }))
  assert.ok(sameData(undefined, undefined))
  assert.ok(!sameData({}, undefined))
  assert.ok(!sameData({ a: [1, 2] }, { a: [2, 1] }))
})

test('replaces a player and keeps the result', () => {
  const sides = [
    { playerIds: ['A', 'B'], score: 5, position: 1 },
    { playerIds: ['C'], score: 3, position: 2 },
  ]
  const replaced = replacePlayer(sides, 'B', 'X')
  assert.deepEqual(replaced, [{ playerIds: ['A', 'X'], score: 5, position: 1 }, sides[1]])
  assert.deepEqual(sides[0].playerIds, ['A', 'B'])
  assert.deepEqual(replacePlayer(replaced, 'B', 'X'), replaced)
})

test('divides into groups', () => {
  assert.deepEqual(inGroups([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
  assert.deepEqual(inGroups([], 2), [])
})
