import { collection, doc, type Transaction } from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { compareNames, formatList, listParts } from '../format'
import type { Picture } from '../picture'
import { text } from '../text'
import { liveList } from './live'
import { addWithPicture, updateWithPicture } from './pictures'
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

/** "Ada, Pip en Noor" */
export function namesOf(ids: string[]) {
  return formatList(ids.map((id) => playerById(id)?.name ?? text.players.unknown))
}

/** The same text in parts, with the ID for the name of a player who exists. */
export function namePartsOf(ids: string[]): { text: string; id?: string }[] {
  const left = [...ids]
  return listParts(ids.map((id) => namesOf([id]))).map(({ type, value }) => {
    const id = type === 'element' ? left.shift() : undefined
    return { text: value, id: id && playerById(id) ? id : undefined }
  })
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
export function addPlayer(transaction: Transaction, id: string, { name, picture }: PlayerInput) {
  return addWithPicture(transaction, 'players', id, { name }, picture)
}

export function updatePlayer(id: string, { name, picture }: PlayerInput) {
  return save(async (transaction) =>
    updateWithPicture(transaction, 'players', id, { name }, picture),
  )
}
