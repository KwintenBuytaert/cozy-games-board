import { collection, doc, serverTimestamp, type Transaction } from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { compareNames } from '../format'
import type { Picture } from '../picture'
import { liveList } from './live'
import { save } from './save'
import type { Player } from './types'

export const MAX_PLAYER_NAME = 60 // also in firestore.rules

export interface PlayerInput {
  name: string
  picture?: Picture | null // undefined changes nothing, null removes it
}

/** Everyone in the app, sorted by name. */
export const players = liveList<Player>(
  'players',
  () => account.status === 'approved',
  (a, b) => compareNames(a.name, b.name),
)

export function playerById(id: string) {
  return players.items.find((player) => player.id === id)
}

/** The same check as in the rules: your own player, or any player as admin. */
export function mayEditPlayer(id: string) {
  return account.isAdmin || id === account.playerId
}

/** Makes the ID before saving, because the color of the meeple follows from it. */
export function newPlayerId() {
  return doc(collection(db, 'players')).id
}

export async function createPlayer(input: PlayerInput, id = newPlayerId()) {
  await save((transaction) => addPlayer(transaction, id, input))
  return id
}

/** Reads before it writes, so call it before any other write in the transaction. */
export async function addPlayer(transaction: Transaction, id: string, { name, picture }: PlayerInput) {
  const player = doc(db, 'players', id)
  // An earlier attempt arrived, but its answer got lost.
  if ((await transaction.get(player)).exists()) return
  transaction.set(player, {
    name,
    thumbnail: picture?.thumbnail ?? '',
    createdBy: account.uid,
    createdAt: serverTimestamp(),
  })
  if (picture) transaction.set(fullPicture(id), { dataUrl: picture.full })
}

export function updatePlayer(id: string, { name, picture }: PlayerInput) {
  return save(async (transaction) => {
    const player = doc(db, 'players', id)
    if (picture === undefined) {
      transaction.update(player, { name })
      return
    }
    transaction.update(player, { name, thumbnail: picture?.thumbnail ?? '' })
    if (picture) transaction.set(fullPicture(id), { dataUrl: picture.full })
    else transaction.delete(fullPicture(id)) // also fine if there is none
  })
}

function fullPicture(id: string) {
  return doc(db, 'players', id, 'picture', 'full')
}
