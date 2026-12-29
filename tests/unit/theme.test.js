import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { COLOR_KEY, COLORS, MODE_KEY, MODES, parseChoice } from '../../src/theme.ts'

test('a stored choice is kept, and anything unknown gives the start value', () => {
  assert.equal(parseChoice('dark', MODES), 'dark')
  assert.equal(parseChoice(null, MODES), 'auto')
  assert.equal(parseChoice('green', COLORS), 'purple-yellow')
})

test('index.html reads the same keys', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')
  for (const key of [MODE_KEY, COLOR_KEY]) assert.ok(html.includes(`getItem('${key}')`), key)
})
