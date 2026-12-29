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
export function save<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
  return online(() => runTransaction(db, work))
}

/**
 * For anything that needs the server, such as reading what a later write depends on. Has the same
 * errors as `save()`; `failed` is the message when the reason is unknown.
 */
export async function online<T>(work: () => Promise<T>, failed = text.save.failed): Promise<T> {
  if (!navigator.onLine) throw new SaveError(text.save.offline)
  try {
    return await work()
  } catch (error) {
    if (!(error instanceof FirestoreError)) throw error
    console.error('Could not reach Firestore', error)
    throw new SaveError(saveMessage(error.code, failed))
  }
}

/** The Dutch message for anything that went wrong while saving. */
export function errorMessage(error: unknown) {
  if (error instanceof SaveError) return error.message
  console.error('Could not save', error)
  return text.save.failed
}

function saveMessage(code: string, failed: string) {
  switch (code) {
    case 'unavailable':
      return text.save.unavailable
    case 'permission-denied':
      return text.save.denied
    default:
      return failed
  }
}
