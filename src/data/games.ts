import { collection, doc } from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { compareNames } from '../format'
import type { Picture } from '../picture'
import { liveList } from './live'
import { addWithPicture, updateWithPicture } from './pictures'
import { save } from './save'
import type { Game } from './types'

// Also in firestore.rules.
export const MAX_GAME_NAME = 80
export const MAX_PLAYER_COUNT = 99

/** What people fill in about a game, apart from its picture. */
export type GameFields = Pick<
  Game,
  'name' | 'minPlayers' | 'maxPlayers' | 'complexity' | 'scoring' | 'modes'
>

export interface GameInput extends GameFields {
  picture?: Picture | null // undefined changes nothing, null removes it
}

/** The games that all sessions share, sorted by name. */
export const games = liveList<Game>(
  'games',
  () => account.status === 'approved',
  (a, b) => compareNames(a.name, b.name),
)

export function gameById(id: string) {
  return games.items.find((game) => game.id === id)
}

export function newGameId() {
  return doc(collection(db, 'games')).id
}

/** Trying again with the same ID never makes a second game. */
export async function createGame({ picture, ...fields }: GameInput, id = newGameId()) {
  await save((transaction) => addWithPicture(transaction, 'games', id, fields, picture))
  return id
}

export function updateGame(id: string, { picture, ...fields }: GameInput) {
  return save(async (transaction) => updateWithPicture(transaction, 'games', id, fields, picture))
}
