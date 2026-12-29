// Tests firestore.rules against the local Firebase. Run with `npm test`.
import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { deleteApp, initializeApp } from 'firebase/app'
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
} from 'firebase/firestore'

const PROJECT = 'demo-cozy-games-board'
const DOCUMENTS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`
const RESET = `http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`

setLogLevel('silent') // refused requests are expected here

const apps = []

function connect(uid) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'local' }, uid ?? 'nobody')
  apps.push(app)
  const db = getFirestore(app)
  const options = uid ? { mockUserToken: { sub: uid, email: `${uid}@example.com` } } : {}
  connectFirestoreEmulator(db, '127.0.0.1', 8080, options)
  return db
}

const admin = connect('admin')
const player = connect('player')
const waiting = connect('waiting')
const newcomer = connect('newcomer')
const nobody = connect()

const member = (db, uid) => doc(db, 'members', uid)

const request = (uid, changes = {}) => ({
  name: uid,
  email: `${uid}@example.com`,
  role: 'pending',
  createdAt: serverTimestamp(),
  ...changes,
})

const denied = (promise) => assert.rejects(promise, { code: 'permission-denied' })

// Writes past the rules, like the Firebase console does.
async function seed(uid, role) {
  const response = await fetch(`${DOCUMENTS}/members/${uid}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({
      fields: {
        name: { stringValue: uid },
        email: { stringValue: `${uid}@example.com` },
        role: { stringValue: role },
        createdAt: { timestampValue: new Date().toISOString() },
      },
    }),
  })
  assert.ok(response.ok, await response.text())
}

beforeEach(async () => {
  const response = await fetch(RESET, { method: 'DELETE' })
  assert.ok(response.ok)
  await seed('admin', 'admin')
  await seed('player', 'player')
  await seed('waiting', 'pending')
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
  await denied(setDoc(mine, request('newcomer', { extra: true })))
  await denied(setDoc(mine, request('newcomer', { name: 'x'.repeat(101) })))
  await denied(setDoc(member(newcomer, 'other'), request('newcomer')))
})

test('people who are waiting and players see only their own entry, and cannot change it', async () => {
  for (const [db, uid] of [
    [waiting, 'waiting'],
    [player, 'player'],
  ]) {
    assert.equal((await getDoc(member(db, uid))).exists(), true)
    await denied(getDoc(member(db, 'admin')))
    await denied(getDocs(collection(db, 'members')))
    await denied(updateDoc(member(db, uid), { role: 'admin' }))
    await denied(updateDoc(member(db, 'waiting'), { role: 'player' }))
  }
})

test('an admin can list, approve and remove access', async () => {
  assert.equal((await getDocs(collection(admin, 'members'))).size, 3)
  await updateDoc(member(admin, 'waiting'), { role: 'player' })
  await updateDoc(member(admin, 'player'), { role: 'pending' })
})

test('an admin cannot make admins, change other fields or change their own role', async () => {
  await denied(updateDoc(member(admin, 'waiting'), { role: 'admin' }))
  await denied(updateDoc(member(admin, 'waiting'), { role: 'player', name: 'Other' }))
  await denied(updateDoc(member(admin, 'admin'), { role: 'player' }))
  await denied(deleteDoc(member(admin, 'player')))
})

test('all other data is closed, also for an admin', async () => {
  await denied(getDoc(doc(admin, 'anything', 'else')))
  await denied(setDoc(doc(admin, 'anything', 'else'), { value: 1 }))
})
