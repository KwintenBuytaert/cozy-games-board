import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pickSession } from '../../src/sessions.ts'

test('picks the last used session, then one that runs today, then the most recent', () => {
  const session = (id, startDate, endDate) => ({ id, startDate, endDate })
  const all = [
    session('later', '2027-07-01', '2027-07-07'),
    session('now', '2026-12-28', '2027-01-03'),
    session('past', '2026-11-13', '2026-11-15'),
  ]
  const pick = (mine, lastId = '', today = '2026-12-29') =>
    pickSession(all, ({ id }) => mine[id] ?? false, lastId, today)?.id

  const everything = { later: true, now: true, past: true }
  assert.equal(pick(everything, 'past'), 'past')
  assert.equal(pick(everything), 'now')
  assert.equal(pick(everything, 'gone', '2027-02-01'), 'now')
  assert.equal(pick({ later: true }), 'later')
  assert.equal(pick({ past: true }, 'now'), 'past') // no longer in the last one
  assert.equal(pick({}), undefined)

  // Not known yet for one of them: only the last one used can be shown already.
  const unknown = ({ id }) => (id === 'now' ? undefined : true)
  assert.equal(pickSession(all, unknown, 'past', '2026-12-29')?.id, 'past')
  assert.equal(pickSession(all, unknown, '', '2026-12-29'), undefined)
})
