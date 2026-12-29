// Fills the local Firebase with the data in `seed-data.js`. Only ever talks to this computer.
// Pick one of the test accounts in the sign-in window, or add a new one there.
import { emptyMetrics, rankSides, total } from '../src/scoring.ts'
import { accounts, games, players, plays, sessions } from './seed-data.js'

const PROJECT = 'demo-cozy-games-board'
const AUTH = 'http://127.0.0.1:9099'
const FIRESTORE = 'http://127.0.0.1:8080'

const now = new Date()

async function send(method, url, body) {
  const response = await fetch(url, {
    method,
    // 'owner' is the emulator's built-in way to skip the security rules.
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${method} ${url}: ${response.status} ${await response.text()}`)
  return response.json()
}

function store(path, data) {
  const url = `${FIRESTORE}/v1/projects/${PROJECT}/databases/(default)/documents/${path}`
  return send('PATCH', url, toValue(data).mapValue)
}

/** Writes a value the way Firestore's web API wants it. */
function toValue(value) {
  if (value === null) return { nullValue: null }
  if (value instanceof Date) return { timestampValue: value.toISOString() }
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toValue) } }
  if (typeof value === 'string') return { stringValue: value }
  if (Number.isInteger(value)) return { integerValue: String(value) }
  if (typeof value === 'object') {
    const fields = Object.entries(value).map(([key, entry]) => [key, toValue(entry)])
    return { mapValue: { fields: Object.fromEntries(fields) } }
  }
  throw new Error(`Can't store ${value}`)
}

async function createAccount({ name, email, ...access }) {
  const googleId = JSON.stringify({ sub: email, email, email_verified: true, name })
  const { localId } = await send(
    'POST',
    `${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=local`,
    {
      requestUri: 'http://localhost',
      returnSecureToken: true,
      postBody: new URLSearchParams({ id_token: googleId, providerId: 'google.com' }).toString(),
    },
  )
  await store(`members/${localId}`, { name, email, ...access, createdAt: now })
  return localId
}

function toPlay([time, gameId, mode, result]) {
  const { scoring } = games[gameId]
  const sides = result.split(' | ').map((side) => {
    const [names, outcome] = side.split(' ')
    const playerIds = names.split('+')
    if (mode === 'coop') return { playerIds, score: null, position: outcome === 'won' ? 1 : 2 }
    return { playerIds, score: outcome === undefined ? null : Number(outcome) }
  })
  return {
    gameId,
    mode,
    scoring,
    playedAt: new Date(`${time.replace(' ', 'T')}:00+01:00`),
    sides: mode === 'coop' ? sides : rankSides(sides, scoring),
    playerIds: sides.flatMap((side) => side.playerIds),
  }
}

const uids = []
for (const account of accounts) uids.push(await createAccount(account))
const [ada, pip] = uids
const created = { createdBy: ada, createdAt: now }

for (const [id, name] of Object.entries(players)) {
  await store(`players/${id}`, { name, thumbnail: '', ...created })
}
for (const [id, game] of Object.entries(games)) {
  await store(`games/${id}`, { ...game, thumbnail: '', ...created })
}

const played = plays.map(toPlay)
const metrics = { ardennen: total(played), spelweekend: {} }

for (const [id, { players: playerIds, ...session }] of Object.entries(sessions)) {
  await store(`sessions/${id}`, { ...session, ...created })
  for (const playerId of playerIds) {
    await store(`sessions/${id}/participants/${playerId}`, {
      addedBy: ada,
      addedAt: now,
      ...(metrics[id][playerId] ?? emptyMetrics()),
    })
  }
}

const gameResults = {}
for (const [index, play] of played.entries()) {
  const id = `play-${String(index + 1).padStart(2, '0')}`
  const uid = index % 2 ? pip : ada
  await store(`sessions/ardennen/plays/${id}`, {
    ...play,
    createdBy: uid,
    createdAt: now,
    updatedBy: uid,
    updatedAt: now,
  })
  const { gameId, mode, scoring, playedAt, sides } = play
  gameResults[gameId] ??= {}
  gameResults[gameId][id] = { mode, scoring, playedAt, sides }
}
for (const [gameId, results] of Object.entries(gameResults)) {
  await store(`sessions/ardennen/gameResults/${gameId}`, { plays: results })
}

console.log(`Test accounts: ${accounts.map((account) => account.name).join(', ')}`)
