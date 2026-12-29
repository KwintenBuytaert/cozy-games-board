// Tests firestore.rules against the local Firebase. Run with `npm test`.
import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  increment,
  runTransaction,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { DOCUMENTS_AT_ONCE } from '../src/groups.ts'

const PROJECT = 'demo-cozy-games-board'
const RESET = `http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`

setLogLevel('silent') // refused requests are expected here

const apps = []

function connect(name, mockUserToken) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'local' }, name)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8080, mockUserToken ? { mockUserToken } : {})
  return db
}

const signIn = (uid) => connect(uid, { sub: uid, email: `${uid}@example.com` })

// 'owner' is the emulator's built-in way to skip the rules, like the Firebase console does.
const owner = connect('owner', 'owner')

const admin = signIn('admin')
const creator = signIn('creator') // made the session, but has no player
const player = signIn('player') // is Pip, who takes part in the session
const outsider = signIn('outsider') // is Olga, who takes part in nothing
const unlinked = signIn('unlinked') // approved, but has no player
const waiting = signIn('waiting')
const revoked = signIn('revoked') // is Rik, who takes part in the session, but lost access
const newcomer = signIn('newcomer')
const nobody = connect('nobody')

const people = { admin, creator, player, outsider, unlinked, waiting, revoked, nobody }
const APPROVED = ['admin', 'creator', 'player', 'outsider', 'unlinked']
const IN_SESSION = ['admin', 'creator', 'player']

const member = (db, uid) => doc(db, 'members', uid)

const request = (uid, changes = {}) => ({
  name: uid,
  email: `${uid}@example.com`,
  role: 'pending',
  createdAt: serverTimestamp(),
  ...changes,
})

const picture = (length = 100) => 'data:image/jpeg;base64,'.padEnd(length, 'A')
const created = (uid) => ({ createdBy: uid, createdAt: serverTimestamp() })

const newPlayer = (uid) => ({ name: 'Noor', thumbnail: '', ...created(uid) })

const newGame = (uid) => ({
  name: 'Catan',
  minPlayers: 3,
  maxPlayers: 4,
  complexity: 3,
  scoring: 'highest',
  modes: ['solo', 'teams'],
  thumbnail: picture(),
  ...created(uid),
})

const newSession = (uid) => ({
  name: 'Ardennen',
  startDate: '2026-12-28',
  endDate: '2027-01-03',
  ...created(uid),
})

const newParticipant = (uid) => ({
  addedBy: uid,
  addedAt: serverTimestamp(),
  plays: 0,
  wins: 0,
  rankedPlays: 0,
  rankSum: 0,
  playedWith: {},
  lostTo: {},
  assistedBy: {},
})

const result = (playerIds = ['pip', 'rik']) => ({
  mode: 'solo',
  scoring: 'highest',
  playedAt: new Date('2026-12-28T20:00:00Z'),
  sides: playerIds.map((id, index) => ({ playerIds: [id], score: 50 - index, position: index + 1 })),
})

const updated = (uid) => ({ updatedBy: uid, updatedAt: serverTimestamp() })

const newPlay = (uid, playerIds = ['pip', 'rik']) => ({
  gameId: 'catan',
  ...result(playerIds),
  playerIds,
  ...created(uid),
  ...updated(uid),
})

const denied = (promise, message) =>
  assert.rejects(promise, { code: 'permission-denied' }, message)

/** Everyone tries the action. Those in `allowed` must succeed and all others must be refused. */
async function only(allowed, action) {
  for (const [name, db] of Object.entries(people)) {
    if (allowed.includes(name)) {
      await action(db, name).catch((error) => assert.fail(`${name} was refused: ${error.message}`))
    } else {
      await denied(action(db, name), `${name} was not refused`)
    }
  }
}

beforeEach(async () => {
  const response = await fetch(RESET, { method: 'DELETE' })
  assert.ok(response.ok)

  const batch = writeBatch(owner)
  const add = (path, data) => batch.set(doc(owner, path), data)
  add('members/admin', request('admin', { role: 'admin' }))
  add('members/creator', request('creator', { role: 'player' }))
  add('members/player', request('player', { role: 'player', playerId: 'pip' }))
  add('members/outsider', request('outsider', { role: 'player', playerId: 'olga' }))
  add('members/unlinked', request('unlinked', { role: 'player' }))
  add('members/waiting', request('waiting'))
  add('members/revoked', request('revoked', { playerId: 'rik' }))
  for (const id of ['pip', 'olga', 'rik']) add(`players/${id}`, newPlayer('admin'))
  add('players/pip/picture/full', { dataUrl: picture() })
  add('players/rik/picture/full', { dataUrl: picture() })
  add('games/catan', newGame('admin'))
  add('games/catan/picture/full', { dataUrl: picture() })
  add('sessions/s', newSession('creator'))
  add('sessions/s/participants/pip', { ...newParticipant('creator'), plays: 1, wins: 1 })
  add('sessions/s/participants/rik', { ...newParticipant('creator'), plays: 1 })
  add('sessions/s/plays/first', newPlay('creator'))
  add('sessions/s/gameResults/catan', { plays: { first: result() } })
  await batch.commit()
})

after(() => Promise.all(apps.map((app) => deleteApp(app))))

test('without signing in, nothing can be read or written', async () => {
  await denied(getDoc(member(nobody, 'player')))
  await denied(getDocs(collection(nobody, 'members')))
  await denied(setDoc(member(nobody, 'nobody'), request('nobody')))
})

test('a new person can ask for access', async () => {
  const mine = member(newcomer, 'newcomer')
  assert.equal((await getDoc(mine)).exists(), false)
  await setDoc(mine, request('newcomer'))
  assert.equal((await getDoc(mine)).data().role, 'pending')
})

test('a new person cannot approve themselves or pretend to be someone else', async () => {
  const mine = member(newcomer, 'newcomer')
  await denied(setDoc(mine, request('newcomer', { role: 'player' })))
  await denied(setDoc(mine, request('newcomer', { role: 'admin' })))
  await denied(setDoc(mine, request('newcomer', { email: 'admin@example.com' })))
  await denied(setDoc(mine, request('newcomer', { playerId: 'pip' })))
  await denied(setDoc(mine, request('newcomer', { name: 'x'.repeat(101) })))
  await denied(setDoc(member(newcomer, 'other'), request('newcomer')))
})

test('people see only their own account, and cannot change it', async () => {
  for (const [db, uid] of [
    [waiting, 'waiting'],
    [player, 'player'],
  ]) {
    assert.equal((await getDoc(member(db, uid))).exists(), true)
    await denied(getDoc(member(db, 'admin')))
    await denied(getDocs(collection(db, 'members')))
    await denied(updateDoc(member(db, uid), { role: 'admin' }))
    await denied(updateDoc(member(db, uid), { playerId: 'olga' }))
    await denied(updateDoc(member(db, 'waiting'), { role: 'player', playerId: 'olga' }))
  }
})

test('an admin can list, approve, link and remove access', async () => {
  assert.equal((await getDocs(collection(admin, 'members'))).size, 7)
  await updateDoc(member(admin, 'waiting'), { role: 'player', playerId: 'olga' })
  await updateDoc(member(admin, 'unlinked'), { playerId: 'olga' })
  await updateDoc(member(admin, 'admin'), { playerId: 'olga' })
  await updateDoc(member(admin, 'creator'), { role: 'pending' }) // never had a player
  await updateDoc(member(admin, 'player'), { role: 'pending' })
  assert.equal((await getDoc(member(admin, 'player'))).data().playerId, 'pip')
  await updateDoc(member(admin, 'player'), { playerId: deleteField() })
})

test('an admin can approve a revoked account with the same or another player', async () => {
  const account = member(admin, 'revoked')
  await updateDoc(account, { role: 'player', playerId: 'rik' })
  await updateDoc(account, { role: 'pending' })
  await updateDoc(account, { role: 'player', playerId: 'pip' })
  assert.equal((await getDoc(account)).data().playerId, 'pip')
})

test('an admin can approve someone as a new player in one transaction', async () => {
  await runTransaction(admin, async (transaction) => {
    transaction.set(doc(admin, 'players/wes'), newPlayer('admin'))
    transaction.update(member(admin, 'waiting'), { role: 'player', playerId: 'wes' })
  })
})

test('an admin cannot make admins, skip the player or change anything else', async () => {
  await denied(updateDoc(member(admin, 'waiting'), { role: 'admin', playerId: 'olga' }))
  await denied(updateDoc(member(admin, 'waiting'), { role: 'player' }))
  await denied(updateDoc(member(admin, 'waiting'), { role: 'player', playerId: 'missing' }))
  await denied(updateDoc(member(admin, 'waiting'), { playerId: 'missing' }))
  await denied(updateDoc(member(admin, 'player'), { playerId: deleteField() }))
  await denied(updateDoc(member(admin, 'player'), { name: 'Other' }))
  await denied(updateDoc(member(admin, 'admin'), { role: 'player', playerId: 'olga' }))
  await denied(deleteDoc(member(admin, 'player')))
})

test('who can read what', async () => {
  const documents = {
    'players/pip': APPROVED,
    'players/pip/picture/full': APPROVED,
    'games/catan': APPROVED,
    'games/catan/picture/full': APPROVED,
    'sessions/s': APPROVED,
    'sessions/s/participants/pip': IN_SESSION,
    'sessions/s/plays/first': IN_SESSION,
    'sessions/s/gameResults/catan': IN_SESSION,
    // Your own document, even if it doesn't exist. Rik's own is refused: his access was revoked.
    'sessions/s/participants/olga': [...IN_SESSION, 'outsider'],
    'sessions/s/participants/rik': IN_SESSION,
  }
  for (const [path, allowed] of Object.entries(documents)) {
    await only(allowed, (db) => getDoc(doc(db, path)))
  }

  const lists = {
    players: APPROVED,
    games: APPROVED,
    sessions: APPROVED,
    'sessions/s/participants': IN_SESSION,
    'sessions/s/plays': IN_SESSION,
    'sessions/s/gameResults': IN_SESSION,
  }
  for (const [path, allowed] of Object.entries(lists)) {
    await only(allowed, (db) => getDocs(collection(db, path)))
  }
})

test('who can create what', async () => {
  // Everyone creates their own document, named after them.
  const cases = [
    ['players', newPlayer, APPROVED],
    ['games', newGame, APPROVED],
    ['sessions', newSession, APPROVED],
    ['sessions/s/participants', newParticipant, IN_SESSION],
    ['sessions/s/plays', newPlay, IN_SESSION],
    ['sessions/s/gameResults', () => ({ plays: {} }), IN_SESSION],
  ]
  for (const [path, data, allowed] of cases) {
    await only(allowed, (db, uid) => setDoc(doc(db, path, uid), data(uid)))
  }
  await denied(setDoc(doc(outsider, 'sessions/s/participants/olga'), newParticipant('outsider')))
})

test('who can change what', async () => {
  const cases = [
    ['players/pip', () => ({ name: 'Pippa', thumbnail: picture() }), ['admin', 'player']],
    ['players/rik', () => ({ name: 'Rikkie' }), ['admin']],
    ['games/catan', () => ({ name: 'Kolonisten', modes: ['solo'] }), APPROVED],
    ['sessions/s', () => ({ name: 'Eifel' }), ['admin', 'creator']],
    ['sessions/s/participants/pip', () => ({ plays: increment(1) }), IN_SESSION],
    ['sessions/s/plays/first', (uid) => ({ gameId: 'azul', ...updated(uid) }), IN_SESSION],
    ['sessions/s/gameResults/catan', () => ({ 'plays.second': result() }), IN_SESSION],
  ]
  for (const [path, changes, allowed] of cases) {
    await only(allowed, (db, uid) => updateDoc(doc(db, path), changes(uid)))
  }
})

test('who can delete what', async () => {
  const cases = [
    ['players/pip', newPlayer('admin'), ['admin']],
    ['games/catan', newGame('admin'), []],
    ['sessions/s', newSession('creator'), []],
    ['sessions/s/participants/rik', newParticipant('creator'), ['admin', 'creator']],
    ['sessions/s/participants/rik', { ...newParticipant('creator'), plays: 1 }, ['admin']],
    ['sessions/s/plays/first', newPlay('creator'), IN_SESSION],
    ['sessions/s/gameResults/catan', { plays: {} }, []],
  ]
  for (const [path, data, allowed] of cases) {
    await only(allowed, async (db) => {
      await setDoc(doc(owner, path), data) // someone before may have deleted it
      await deleteDoc(doc(db, path))
    })
  }
})

test('who can create, change and delete pictures', async () => {
  const cases = [
    ['players/pip', ['admin', 'player']],
    ['players/rik', ['admin']],
    ['games/catan', APPROVED],
  ]
  for (const [path, allowed] of cases) {
    const full = `${path}/picture/full`
    await only(allowed, async (db) => {
      await setDoc(doc(owner, full), { dataUrl: picture() })
      await setDoc(doc(db, full), { dataUrl: picture(200) })
    })
    await only(allowed, async (db) => {
      await setDoc(doc(owner, full), { dataUrl: picture() })
      await deleteDoc(doc(db, full))
    })
    await only(allowed, async (db) => {
      await deleteDoc(doc(owner, full))
      await setDoc(doc(db, full), { dataUrl: picture() })
    })
  }
})

test('a player and their picture can be made in one transaction', async () => {
  await only(APPROVED, (db, uid) =>
    runTransaction(db, async (transaction) => {
      transaction.set(doc(db, 'players', uid), newPlayer(uid))
      transaction.set(doc(db, 'players', uid, 'picture/full'), { dataUrl: picture() })
    }),
  )
  // Later it is someone else's player, also for the person who made it.
  await denied(setDoc(doc(outsider, 'players/outsider/picture/full'), { dataUrl: picture() }))
  await denied(setDoc(doc(outsider, 'players/missing/picture/full'), { dataUrl: picture() }))
})

test('a session and its participants can be made in one transaction', async () => {
  const create = (db, uid, createdBy) =>
    runTransaction(db, async (transaction) => {
      transaction.set(doc(db, 'sessions', uid), newSession(createdBy))
      for (const id of ['pip', 'olga', 'rik']) {
        transaction.set(doc(db, 'sessions', uid, 'participants', id), newParticipant(uid))
      }
    })
  await denied(create(outsider, 'outsider', 'creator'))
  await only(APPROVED, (db, uid) => create(db, uid, uid))
  await denied(setDoc(doc(outsider, 'sessions/none/participants/olga'), newParticipant('outsider')))
})

// As the app does: it looks first who is in the session already, and adds DOCUMENTS_AT_ONCE of src/groups.ts.
test('everyone in a session can add a group of players to it', async () => {
  await only(IN_SESSION, (db, uid) =>
    runTransaction(db, async (transaction) => {
      const group = Array.from({ length: DOCUMENTS_AT_ONCE }, (_, index) => `${uid}${index}`)
      const stored = await Promise.all(
        group.map((id) => transaction.get(doc(db, 'sessions/s/participants', id))),
      )
      for (const { ref } of stored) transaction.set(ref, newParticipant(uid))
    }),
  )
})

const CODE = 'abcdefghij0123456789'
const INVITE = `sessions/s/invites/${CODE}`

test('people in a session can make, list and delete invite links', async () => {
  await only(IN_SESSION, (db, uid) =>
    setDoc(doc(db, 'sessions/s/invites', uid.padEnd(20, 'x')), created(uid)),
  )
  await denied(setDoc(doc(player, 'sessions/s/invites/short'), created('player')))
  await denied(setDoc(doc(player, INVITE), created('admin')))
  await denied(setDoc(doc(player, INVITE), { ...created('player'), extra: true }))

  await setDoc(doc(owner, INVITE), created('creator'))
  await only(IN_SESSION, (db) => getDocs(collection(db, 'sessions/s/invites')))
  await only(APPROVED, (db) => getDoc(doc(db, INVITE)))
  await denied(updateDoc(doc(player, INVITE), { createdBy: 'player' }))
  await only(IN_SESSION, async (db) => {
    await setDoc(doc(owner, INVITE), created('creator'))
    await deleteDoc(doc(db, INVITE))
  })
})

test('someone approved can join with an invite link, and only as themselves', async () => {
  await setDoc(doc(owner, INVITE), created('creator'))
  await setDoc(doc(owner, 'sessions/other'), newSession('creator'))
  const join = (db, uid, playerId, changes = {}, session = 's') =>
    setDoc(doc(db, 'sessions', session, 'participants', playerId), {
      ...newParticipant(uid),
      invite: CODE,
      ...changes,
    })

  await denied(join(outsider, 'outsider', 'noor'))
  await denied(join(outsider, 'outsider', 'olga', { invite: 'x'.repeat(20) }))
  await denied(join(outsider, 'outsider', 'olga', { invite: '' }))
  await denied(join(outsider, 'outsider', 'olga', { invite: 5 }))
  await denied(join(outsider, 'outsider', 'olga', { plays: 1 }))
  await denied(join(outsider, 'outsider', 'olga', { extra: true }))
  await denied(join(outsider, 'outsider', 'olga', {}, 'other'))
  await denied(join(unlinked, 'unlinked', 'olga'))
  await denied(join(waiting, 'waiting', 'olga'))
  await deleteDoc(doc(owner, 'sessions/s/participants/rik'))
  await denied(join(revoked, 'revoked', 'rik'))

  // As the app does.
  await runTransaction(outsider, async (transaction) => {
    const mine = await transaction.get(doc(outsider, 'sessions/s/participants/olga'))
    assert.equal(mine.exists(), false)
    assert.equal((await transaction.get(doc(outsider, INVITE))).exists(), true)
    transaction.set(mine.ref, { ...newParticipant('outsider'), invite: CODE })
  })
  await getDocs(collection(outsider, 'sessions/s/plays'))
  await updateDoc(doc(outsider, 'sessions/s/participants/olga'), { plays: increment(1) })
})

test('an invite link that was turned off no longer works', async () => {
  await setDoc(doc(owner, INVITE), created('creator'))
  await deleteDoc(doc(player, INVITE))
  await denied(
    setDoc(doc(outsider, 'sessions/s/participants/olga'), {
      ...newParticipant('outsider'),
      invite: CODE,
    }),
  )
})

test('a participant can save, correct and delete a play with 12 players', async () => {
  const ids = ['pip', ...Array.from({ length: 11 }, (_, index) => `player${index}`)]
  const batch = writeBatch(owner)
  for (const id of ids) {
    batch.set(doc(owner, 'sessions/s/participants', id), newParticipant('creator'))
  }
  await batch.commit()

  const play = doc(player, 'sessions/s/plays/big')
  const save = (count, write, entry) =>
    runTransaction(player, async (transaction) => {
      await transaction.get(play)
      write(transaction)
      transaction.set(
        doc(player, 'sessions/s/gameResults/catan'),
        { plays: { big: entry } },
        { merge: true },
      )
      for (const id of ids) {
        const others = ids.filter((other) => other !== id)
        transaction.set(
          doc(player, 'sessions/s/participants', id),
          {
            plays: increment(count),
            rankedPlays: increment(count),
            rankSum: increment(1000 * count),
            playedWith: Object.fromEntries(others.map((other) => [other, increment(count)])),
            lostTo: { pip: increment(count) },
          },
          { merge: true },
        )
      }
    })

  await save(1, (transaction) => transaction.set(play, newPlay('player', ids)), result(ids))
  await save(
    1,
    (transaction) => transaction.update(play, { ...result(ids), ...updated('player') }),
    result(ids),
  )
  await save(-2, (transaction) => transaction.delete(play), deleteField())

  const { plays, playedWith } = (await getDoc(doc(owner, 'sessions/s/participants/pip'))).data()
  assert.deepEqual([plays, playedWith.player0], [0, 0])
})

// As large as the groups in src/data/maintenance.ts.
test('an admin can recalculate a session and merge two players', async () => {
  const ids = Array.from({ length: 10 }, (_, index) => `player${index}`)
  const plays = ids.slice(0, 5)
  const batch = writeBatch(owner)
  for (const id of ids) {
    batch.set(doc(owner, 'sessions/s/participants', id), newParticipant('creator'))
  }
  for (const id of plays) batch.set(doc(owner, 'sessions/s/plays', id), newPlay('creator'))
  await batch.commit()

  await runTransaction(admin, async (transaction) => {
    const stored = await Promise.all(
      ids.map((id) => transaction.get(doc(admin, 'sessions/s/participants', id))),
    )
    for (const participant of stored) {
      const correct = { plays: 2, playedWith: { pip: 2 }, lostTo: { pip: 2 } }
      transaction.set(participant.ref, { ...participant.data(), ...correct })
    }
  })
  await runTransaction(admin, async (transaction) => {
    const playerIds = ['pip', 'olga']
    const { sides } = result(playerIds)
    for (const id of plays) {
      const play = doc(admin, 'sessions/s/plays', id)
      transaction.update(play, { sides, playerIds, ...updated('admin') })
    }
  })

  // The last step: Pip becomes Olga, who has no account with access then.
  await updateDoc(member(owner, 'outsider'), { role: 'pending' })
  await runTransaction(admin, async (transaction) => {
    transaction.update(doc(admin, 'players/olga'), { thumbnail: picture() })
    transaction.set(doc(admin, 'players/olga/picture/full'), { dataUrl: picture() })
    transaction.delete(doc(admin, 'players/pip/picture/full'))
    transaction.delete(doc(admin, 'players/pip'))
    transaction.update(member(admin, 'outsider'), { playerId: deleteField() })
    transaction.update(member(admin, 'player'), { playerId: 'olga' })
  })
  assert.equal((await getDoc(member(admin, 'player'))).data().playerId, 'olga')
})

test('new documents must have the right shape', async () => {
  const cases = [
    [
      'players/new',
      newPlayer,
      { name: '' },
      { name: 'x'.repeat(61) },
      { name: 5 },
      { thumbnail: 'https://example.com/a.jpg' },
      { thumbnail: picture(20_001) },
      { email: 'pip@example.com' },
      { createdBy: 'player' },
      { createdAt: new Date(0) },
    ],
    [
      'games/new',
      newGame,
      { name: 'x'.repeat(81) },
      { minPlayers: 0 },
      { minPlayers: 5 },
      { minPlayers: 2.5 },
      { maxPlayers: 100 },
      { complexity: 6 },
      { scoring: 'random' },
      { modes: [] },
      { modes: ['duel'] },
      { extra: true },
    ],
    [
      'sessions/new',
      newSession,
      { name: '' },
      { startDate: '28/12/2026' },
      { endDate: '2026-12-27' },
      { participants: ['pip'] },
      { createdBy: 'player' },
    ],
    [
      'sessions/s/participants/new',
      newParticipant,
      { plays: 1 },
      { rankSum: '0' },
      { lostTo: { pip: 1 } },
      { lostTo: [] },
      { addedBy: 'player' },
      { name: 'Noor' },
    ],
    [
      'sessions/s/plays/new',
      newPlay,
      { gameId: '' },
      { mode: 'duel' },
      { scoring: 'random' },
      { playedAt: '2026-12-28' },
      { sides: [] },
      { sides: [{ playerIds: ['pip', 'rik'], score: 1, position: 1 }] },
      { playerIds: 'pip' },
      { playerIds: ['pip'] },
      { createdBy: 'player' },
      { updatedBy: 'player' },
      { updatedAt: new Date(0) },
      { extra: true },
    ],
    ['sessions/s/gameResults/new', () => ({ plays: {} }), { plays: [] }, { extra: true }],
    [
      'games/catan/picture/full',
      () => ({ dataUrl: picture(250_000) }),
      { dataUrl: '' },
      { dataUrl: 'data:text/html;base64,AAAA' },
      { dataUrl: picture(250_001) },
      { extra: true },
    ],
  ]
  for (const [path, data, ...mistakes] of cases) {
    const target = doc(admin, path)
    for (const mistake of mistakes) {
      const wrong = { ...data('admin'), ...mistake }
      await denied(setDoc(target, wrong), `${path} ${Object.keys(mistake)}`)
    }
    await setDoc(target, data('admin'))
  }

  const { thumbnail, ...incomplete } = newPlayer('admin')
  await denied(setDoc(doc(admin, 'players/incomplete'), incomplete))
})

test('changes must keep the right shape', async () => {
  const cases = [
    ['players/pip', { name: '' }, { createdBy: 'admin2' }, { createdAt: serverTimestamp() }],
    ['players/pip', { thumbnail: deleteField() }, { email: 'pip@example.com' }],
    ['games/catan', { maxPlayers: 2 }, { createdBy: 'admin2' }, { extra: true }],
    ['sessions/s', { endDate: '2026-12-27' }, { createdBy: 'admin' }, { players: ['pip'] }],
    ['sessions/s/participants/pip', { plays: 1.5 }, { lostTo: 1 }, { addedBy: 'admin' }],
    ['sessions/s/plays/first', { gameId: 'azul' }], // without updatedBy and updatedAt
    ['sessions/s/plays/first', { ...updated('player') }, { ...updated('admin'), sides: [] }],
    ['sessions/s/plays/first', { ...updated('admin'), createdBy: 'admin' }],
    ['sessions/s/gameResults/catan', { plays: 1 }, { extra: true }],
  ]
  for (const [path, ...mistakes] of cases) {
    for (const mistake of mistakes) {
      await denied(updateDoc(doc(admin, path), mistake), `${path} ${Object.keys(mistake)}`)
    }
  }
})

test('all other data is closed, also for an admin', async () => {
  await denied(getDoc(doc(admin, 'anything', 'else')))
  await denied(setDoc(doc(admin, 'anything', 'else'), { value: 1 }))
})
