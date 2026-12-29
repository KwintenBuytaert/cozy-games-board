import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inviteLink } from '../../src/invite.ts'
import { matchPath, parseHash } from '../../src/route-match.ts'

const PATTERN = '/uitnodiging/:session/:code' // as in src/routes.ts

test('an invite link keeps the folder of the app and drops the page that was open', () => {
  assert.equal(
    inviteLink('https://example.github.io/cozy-games-board/?a=1#/sessies/s?b=2', 's', 'abc'),
    'https://example.github.io/cozy-games-board/#/uitnodiging/s/abc',
  )
})

test('an invite link leads back to the session and the code', () => {
  const { hash } = new URL(inviteLink('http://localhost:5173/', 'a session', 'x/y'))
  assert.deepEqual(matchPath(PATTERN, parseHash(hash).path), { session: 'a session', code: 'x/y' })
})
