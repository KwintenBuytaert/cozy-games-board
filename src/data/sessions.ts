import { computed, ref, shallowReactive, watch } from 'vue'
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  type DocumentReference,
  type Transaction,
} from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { DOCUMENTS_AT_ONCE, inGroups } from '../groups'
import { emptyMetrics } from '../scoring'
import { newestFirst, pickSession, toDateText } from '../sessions'
import { text } from '../text'
import { liveList, type LiveList } from './live'
import { save, SaveError } from './save'
import type { Participant, Session } from './types'

export const MAX_SESSION_NAME = 80 // also in firestore.rules
const STORAGE_KEY = 'cozy-games-board-session'

export type SessionInput = Pick<Session, 'name' | 'startDate' | 'endDate'>

/** All sessions, also those you are not in. Newest start date first. */
export const sessions = liveList<Session>(
  'sessions',
  () => account.status === 'approved',
  newestFirst,
)

export function sessionById(id: string) {
  return sessions.items.find((session) => session.id === id)
}

// Which sessions you are in

// Whether your own participant document exists, by its path. Missing while that isn't known yet.
const ownParticipations = shallowReactive(new Map<string, boolean>())
const stopWatching = new Map<string, () => void>()

const ownPath = (session: Session) => `sessions/${session.id}/participants/${account.playerId}`
const hasFullAccess = (session: Session) =>
  account.isAdmin || session.createdBy === account.uid

// One listener per session where that document decides. It keeps running when others are added.
watch(
  () =>
    account.playerId
      ? sessions.items.filter((session) => !hasFullAccess(session)).map(ownPath)
      : [],
  (paths) => {
    for (const [path, stop] of stopWatching) {
      if (paths.includes(path)) continue
      stop()
      stopWatching.delete(path)
      ownParticipations.delete(path)
    }
    for (const path of paths) {
      if (!stopWatching.has(path)) stopWatching.set(path, watchParticipation(path))
    }
  },
  { immediate: true, flush: 'sync' },
)

function watchParticipation(path: string) {
  return onSnapshot(
    doc(db, path),
    { includeMetadataChanges: true },
    (snapshot) => {
      // "Not there" from the copy on this device can be outdated, so wait for the server.
      if (!snapshot.exists() && snapshot.metadata.fromCache && navigator.onLine) return
      ownParticipations.set(path, snapshot.exists())
    },
    (error) => {
      console.error(`Could not load ${path}`, error)
      ownParticipations.set(path, false)
    },
  )
}

function takesPart(session: Session) {
  if (hasFullAccess(session)) return true
  return account.playerId ? ownParticipations.get(ownPath(session)) : false
}

let createdId = '' // saved, but it may reach the live list a moment later

/**
 * Whether you see the players and plays of a session: as its creator, a participant or the admin.
 * Undefined while that isn't known yet.
 */
export function inSession(id: string) {
  const session = sessionById(id)
  if (session) return takesPart(session)
  return sessions.loading || id === createdId ? undefined : false
}

/** The same check as in the rules: its creator or the admin. */
export function mayEditSession(id: string) {
  const session = sessionById(id)
  return !!session && hasFullAccess(session)
}

// The session that everything shows

const lastId = ref(loadLastId())

/** Undefined while loading, and without any session: `mySessions.loading` tells which. */
export const currentSession = computed(() =>
  pickSession(sessions.items, takesPart, lastId.value, toDateText(new Date())),
)

// Stay on this one, also when a session appears that would have been picked first.
watch(
  () => currentSession.value?.id,
  (id) => {
    if (id) lastId.value = id
  },
  { immediate: true, flush: 'sync' },
)

/** The sessions you are in. Only loading while there is no current session to show. */
export const mySessions = computed<LiveList<Session>>(() => ({
  items: sessions.items.filter(takesPart),
  loading:
    sessions.loading ||
    (!currentSession.value && sessions.items.some((session) => takesPart(session) === undefined)),
  failed: sessions.failed,
}))

export const otherSessions = computed(() =>
  sessions.items.filter((session) => takesPart(session) === false),
)

/** Shows this session from now on, also after a reload. */
export function chooseSession(id: string) {
  lastId.value = id
  try {
    localStorage.setItem(STORAGE_KEY, id)
  } catch {
    // Blocked: then it is only remembered until the page closes.
  }
}

function loadLastId() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

// Participants

/** Follows the participants of a session, as long as you are in it. */
export function followParticipants(sessionId: () => string) {
  return liveList<Participant>(
    () => `sessions/${sessionId()}/participants`,
    () => !!inSession(sessionId()),
  )
}

/** Those of the current session, with their metrics. */
export const participants = followParticipants(() => currentSession.value?.id ?? '')

export function participantById(id: string) {
  return participants.items.find((participant) => participant.id === id)
}

// Saving

/** Make the ID before saving, so that trying again never makes a second session. */
export function newSessionId() {
  return doc(collection(db, 'sessions')).id
}

/**
 * Also makes it the current session. The players come after it, in groups. If that stops halfway, doing
 * it again with the same ID adds the rest.
 */
export async function createSession(
  { playerIds, ...input }: SessionInput & { playerIds: string[] },
  id = newSessionId(),
) {
  await save(async (transaction) => {
    const session = doc(db, 'sessions', id)
    // An earlier attempt got this far. The form can have changed since then.
    if ((await transaction.get(session)).exists()) return transaction.update(session, input)
    transaction.set(session, {
      ...input,
      createdBy: account.uid,
      createdAt: serverTimestamp(),
    })
  })
  await addParticipants(id, playerIds)
  createdId = id
  chooseSession(id)
  return id
}

export function updateSession(id: string, { name, startDate, endDate }: SessionInput) {
  return save(async (transaction) => {
    transaction.update(doc(db, 'sessions', id), { name, startDate, endDate })
  })
}

/**
 * Leaves people who are already in it alone: their document holds their metrics. So if this stops after
 * a few groups, doing it again adds the rest.
 */
export async function addParticipants(sessionId: string, playerIds: string[]) {
  for (const group of inGroups(playerIds, DOCUMENTS_AT_ONCE)) {
    await save(async (transaction) => {
      const stored = await Promise.all(
        group.map((playerId) => transaction.get(participantDoc(sessionId, playerId))),
      )
      for (const participant of stored) {
        if (!participant.exists()) addParticipant(transaction, participant.ref)
      }
    })
  }
}

/** Adds yourself, with the code of an invite link. */
export async function joinSession(sessionId: string, code: string) {
  const { playerId } = account
  await save(async (transaction) => {
    const participant = await transaction.get(participantDoc(sessionId, playerId))
    if (participant.exists()) return
    const invite = await transaction.get(doc(db, 'sessions', sessionId, 'invites', code))
    if (!invite.exists()) throw new SaveError(text.invite.ended)
    addParticipant(transaction, participant.ref, code) // the rules check the code
  })
  // The listener says the same a moment later. Until then another session would be shown.
  ownParticipations.set(`sessions/${sessionId}/participants/${playerId}`, true)
}

/** Only for someone without plays. */
export function removeParticipant(sessionId: string, playerId: string) {
  return save(async (transaction) => {
    const participant = await transaction.get(participantDoc(sessionId, playerId))
    if (!participant.exists()) return
    if (participant.data().plays !== 0) throw new SaveError(text.sessions.hasPlays)
    transaction.delete(participant.ref)
  })
}

function participantDoc(sessionId: string, playerId: string) {
  return doc(db, 'sessions', sessionId, 'participants', playerId)
}

function addParticipant(transaction: Transaction, participant: DocumentReference, invite?: string) {
  transaction.set(participant, {
    ...(invite && { invite }),
    addedBy: account.uid,
    addedAt: serverTimestamp(),
    ...emptyMetrics(),
  })
}
