import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matchesSearch, similarity } from '../../src/search.ts'

test('searches and compares names without case and accents', () => {
  assert.ok(matchesSearch('Zoë Peeters', ' zoe'))
  assert.ok(matchesSearch('Zoë Peeters', ''))
  assert.ok(!matchesSearch('Zoë Peeters', 'jan'))

  assert.equal(similarity('Jan P.', 'jan Peeters'), 2)
  assert.equal(similarity('Zoe', 'Zoë Peeters'), 1)
  assert.equal(similarity('Pip', 'Jan Peeters'), 0)
})
