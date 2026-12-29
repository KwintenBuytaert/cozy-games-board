import assert from 'node:assert/strict'
import { test } from 'node:test'
import { meepleColor } from '../../src/meeple.ts'

test('a player ID always gives the same meeple color', () => {
  assert.equal(meepleColor('a'), 'var(--meeple-7)') // 97
  assert.equal(meepleColor('ab'), 'var(--meeple-5)') // 97 + 98
})
