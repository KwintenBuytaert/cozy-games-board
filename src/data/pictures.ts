import { doc, getDoc, serverTimestamp, type Transaction } from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import type { Picture } from '../picture'
import { text } from '../text'
import { SaveError } from './save'

// Players and games have a small picture in their own document, and the large one in a document
// below it. These functions keep both in step.
type Kind = 'players' | 'games'

/** Returns '' when there is none or it can't be loaded: keep showing the thumbnail then. */
export async function loadFullPicture(kind: Kind, id: string): Promise<string> {
  try {
    const snapshot = await getDoc(fullPicture(kind, id))
    return snapshot.data()?.dataUrl ?? ''
  } catch (error) {
    console.error('Could not load the picture', error)
    return ''
  }
}

/** Reads before it writes, so call it before any other write in the transaction. */
export async function addWithPicture(
  transaction: Transaction,
  kind: Kind,
  id: string,
  fields: object,
  picture?: Picture | null,
) {
  const record = doc(db, kind, id)
  // An earlier attempt arrived, but its answer got lost.
  if ((await transaction.get(record)).exists()) return
  transaction.set(record, {
    ...fields,
    thumbnail: picture?.thumbnail ?? '',
    createdBy: account.uid,
    createdAt: serverTimestamp(),
  })
  if (picture) transaction.set(fullPicture(kind, id), { dataUrl: picture.full })
}

/** Without a `picture` it changes nothing about it; null removes it. */
export function updateWithPicture(
  transaction: Transaction,
  kind: Kind,
  id: string,
  fields: object,
  picture?: Picture | null,
) {
  const record = doc(db, kind, id)
  if (picture === undefined) {
    transaction.update(record, { ...fields })
    return
  }
  transaction.update(record, { ...fields, thumbnail: picture?.thumbnail ?? '' })
  if (picture) transaction.set(fullPicture(kind, id), { dataUrl: picture.full })
  else transaction.delete(fullPicture(kind, id)) // also fine if there is none
}

/**
 * Deletes a player with their picture. `stayId` gets that picture if they have none. Reads before it
 * writes, so call it before any other write in the transaction.
 */
export async function mergePlayerPictures(transaction: Transaction, goneId: string, stayId: string) {
  const kind = 'players'
  const [gone, stay, full] = await Promise.all(
    [doc(db, kind, goneId), doc(db, kind, stayId), fullPicture(kind, goneId)].map((record) =>
      transaction.get(record),
    ),
  )
  if (!stay.exists()) throw new SaveError(text.players.notFound) // merged the other way around meanwhile
  const thumbnail = gone.data()?.thumbnail
  if (thumbnail && !stay.data()?.thumbnail) {
    transaction.update(stay.ref, { thumbnail })
    if (full.exists()) transaction.set(fullPicture(kind, stayId), full.data())
  }
  transaction.delete(full.ref) // also fine if there is none
  transaction.delete(gone.ref)
}

function fullPicture(kind: Kind, id: string) {
  return doc(db, kind, id, 'picture', 'full')
}
