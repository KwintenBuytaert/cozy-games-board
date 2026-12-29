import { collection, doc, serverTimestamp } from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { liveList } from './live'
import { save } from './save'
import { inSession } from './sessions'
import type { Invite } from './types'

/** Follows the invite links of a session that work now, while `active`. Normally there is at most one. */
export function followInvites(sessionId: () => string, active: () => boolean) {
  return liveList<Invite>(
    () => `sessions/${sessionId()}/invites`,
    () => active() && !!inSession(sessionId()),
  )
}

/** Firestore makes the ID with the browser's secure random generator, so nobody can guess it. */
export function createInvite(sessionId: string) {
  return save(async (transaction) => {
    transaction.set(doc(collection(db, 'sessions', sessionId, 'invites')), {
      createdBy: account.uid,
      createdAt: serverTimestamp(),
    })
  })
}

/** These links stop working. Who already joined stays in the session. */
export function deleteInvites(sessionId: string, codes: string[]) {
  return save(async (transaction) => {
    for (const code of codes) transaction.delete(doc(db, 'sessions', sessionId, 'invites', code))
  })
}
