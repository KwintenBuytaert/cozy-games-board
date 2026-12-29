import assert from 'node:assert/strict'
import { test } from 'node:test'
import { topRelation } from '../../src/relations.ts'
import { total } from '../../src/scoring.ts'

const nameOf = (id) => ({ zoe: 'Zoë', an: 'An', bo: 'Bo', cas: 'cas', dirk: 'Dirk' })[id]
const pick = (counts) => topRelation(counts, nameOf)

test('shows everyone who shares the highest count, by name', () => {
  assert.deepEqual(pick({ zoe: 5, bo: 2, an: 5 }), { ids: ['an', 'zoe'], others: 0, count: 5 })
})

test('shows at most three, and counts the others', () => {
  assert.deepEqual(pick({ zoe: 2, cas: 2, an: 2 }).others, 0)
  assert.deepEqual(pick({ zoe: 2, dirk: 2, cas: 2, bo: 2, an: 2 }), {
    ids: ['an', 'bo', 'cas'],
    others: 2,
    count: 2,
  })
})

test('shows nobody without a count, also after a correction left a zero', () => {
  const nobody = { ids: [], others: 0, count: 0 }
  assert.deepEqual(pick({}), nobody)
  assert.deepEqual(pick({ an: 0 }), nobody)
})

test('counts each member of the winning team, and never a teammate', () => {
  const { zoe } = total([
    {
      mode: 'teams',
      sides: [
        { playerIds: ['bo', 'an'], score: null, position: 1 },
        { playerIds: ['zoe', 'cas'], score: null, position: 2 },
      ],
    },
  ])
  assert.deepEqual(pick(zoe.lostTo), { ids: ['an', 'bo'], others: 0, count: 1 })
})
