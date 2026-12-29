import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inGroups } from '../../src/groups.ts'

test('divides into groups', () => {
  assert.deepEqual(inGroups([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
  assert.deepEqual(inGroups([], 2), [])
})
