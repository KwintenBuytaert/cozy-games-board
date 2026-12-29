import { FirestoreError, runTransaction, type Transaction } from 'firebase/firestore'
import { db } from '../firebase'
import { text } from '../text'

/** Saving failed. The message is in Dutch and can be shown as it is. */
export class SaveError extends Error {}

/**
 * Every write goes through here. A transaction needs the server, so nothing is queued while
 * offline. Do all reads in `work` before the first write; it can run more than once.
 * Errors that `work` throws itself reach the caller unchanged.
 */
export async function save<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
  if (!navigator.onLine) throw new SaveError(text.save.offline)
  try {
    return await runTransaction(db, work)
  } catch (error) {
    if (!(error instanceof FirestoreError)) throw error
    console.error('Could not save', error)
    throw new SaveError(saveMessage(error.code))
  }
}

/** The Dutch message for anything that went wrong while saving. */
export function errorMessage(error: unknown) {
  if (error instanceof SaveError) return error.message
  console.error('Could not save', error)
  return text.save.failed
}

function saveMessage(code: string) {
  switch (code) {
    case 'unavailable':
      return text.save.unavailable
    case 'permission-denied':
      return text.save.denied
    default:
      return text.save.failed
  }
}
