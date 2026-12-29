import { ref } from 'vue'
import {
  collection,
  deleteField,
  doc,
  increment,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { contentOf, sameContent, type PlayContent } from '../plays'
import { difference, type Metrics } from '../scoring'
import { liveDocument } from './live'
import { save } from './save'
import { inSession } from './sessions'
import type { Play } from './types'

/**
 * Goes up whenever plays may have changed from this device. Lists of plays aren't live: they load
 * again when this changes. Raise it after any other way of writing plays.
 */
export const playChanges = ref(0)

/** `openedAt` is the `updatedAt` that the play had when it was opened. */
export type PlayAction =
  | { type: 'create'; play: PlayContent }
  | { type: 'update'; play: PlayContent; openedAt: Timestamp }
  | { type: 'delete'; openedAt: Timestamp }

/** Only after 'saved' is everything as asked. In the other cases nothing was written. */
export type PlayOutcome =
  | { status: 'saved' }
  | { status: 'exists'; stored: Play } // an earlier attempt arrived, with something else in it
  | { status: 'changed'; stored: Play } // since it was opened
  | { status: 'deleted' }

/** Make the ID before saving, so that trying again never counts a play twice. */
export function newPlayId(sessionId: string) {
  return doc(collection(db, `sessions/${sessionId}/plays`)).id
}

/** Follows one play, as long as you are in its session. The list is empty if it doesn't exist. */
export function followPlay(sessionId: () => string, playId: string) {
  return liveDocument<Play>(
    () => `sessions/${sessionId()}/plays/${playId}`,
    () => !!inSession(sessionId()),
  )
}

/**
 * Creates, corrects or deletes a play, together with the metrics of its players and the results of
 * its game. Safe to try again after a lost answer.
 */
export function savePlay(sessionId: string, playId: string, action: PlayAction) {
  const session = doc(db, 'sessions', sessionId)
  const playDoc = doc(db, 'sessions', sessionId, 'plays', playId)
  const after = action.type === 'delete' ? null : action.play

  return save<PlayOutcome>(async (transaction) => {
    const snapshot = await transaction.get(playDoc)
    const stored = snapshot.exists() ? ({ ...snapshot.data(), id: playId } as Play) : null
    const before = stored && contentOf(stored)

    // Nothing left to do. An earlier attempt may have arrived while its answer got lost.
    if (before && after ? sameContent(before, after) : before === after) return { status: 'saved' }
    if (stored && action.type === 'create') return { status: 'exists', stored }
    if (!stored && action.type === 'update') return { status: 'deleted' }
    if (stored && action.type !== 'create' && !stored.updatedAt.isEqual(action.openedAt)) {
      return { status: 'changed', stored }
    }

    const resultsDoc = (gameId: string) => doc(session, 'gameResults', gameId)
    if (stored && stored.gameId !== after?.gameId) {
      const removed = { plays: { [playId]: deleteField() } }
      transaction.set(resultsDoc(stored.gameId), removed, { merge: true })
    }

    if (after) {
      const { gameId, mode, scoring, playedAt, sides } = after
      const result = { mode, scoring, playedAt, sides }
      const fields = {
        gameId,
        ...result,
        playerIds: sides.flatMap((side) => side.playerIds),
        updatedBy: account.uid,
        updatedAt: serverTimestamp(),
      }
      if (stored) transaction.update(playDoc, fields)
      else {
        const created = { createdBy: account.uid, createdAt: serverTimestamp() }
        transaction.set(playDoc, { ...fields, ...created })
      }
      // Merging keeps the other plays. All fields of this one are written, and a list such as
      // `sides` is always replaced as a whole, so nothing of an earlier version stays behind.
      transaction.set(resultsDoc(gameId), { plays: { [playId]: result } }, { merge: true })
    } else {
      transaction.delete(playDoc)
    }

    for (const [playerId, change] of Object.entries(difference(before, after))) {
      transaction.set(doc(session, 'participants', playerId), increments(change), { merge: true })
    }
    return { status: 'saved' }
    // Also after an error or 'changed': the write may have arrived, or a list is outdated.
  }).finally(() => playChanges.value++)
}

/** Turns the change into additions, without the zeros, so plays saved at the same time all count. */
function increments(change: Metrics) {
  const add = (counts: object) =>
    Object.entries(counts)
      .filter(([, count]) => count)
      .map(([key, count]) => [key, increment(count)])

  const { playedWith, lostTo, assistedBy, ...numbers } = change
  const maps = Object.entries({ playedWith, lostTo, assistedBy })
    .filter(([, counts]) => Object.keys(counts).length)
    .map(([key, counts]) => [key, Object.fromEntries(add(counts))])
  return Object.fromEntries([...add(numbers), ...maps])
}
