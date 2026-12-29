// What Firestore stores, plus the `id` of each document, which is added when it is read.
// `firestore.rules` checks the same shapes.
import type { Timestamp } from 'firebase/firestore'
import type { Role } from '../account.ts'
import type { Metrics, Mode, PlayResult, Scoring } from '../scoring.ts'

export type { Metrics, Mode, Scoring, Side } from '../scoring.ts'

/** An account: someone who signed in. Only the admin can read those of others. */
export interface Member {
  id: string // the uid
  name: string // from Google, can be ''
  email: string
  role: Role
  playerId?: string // kept when access is revoked
  createdAt: Timestamp
}

/** Someone who plays, with or without an account. */
export interface Player {
  id: string
  name: string
  thumbnail: string // '' or a small JPEG data URL
  createdBy: string // the uid of an account, not a player
  createdAt: Timestamp
}

export interface Game {
  id: string
  name: string
  minPlayers: number
  maxPlayers: number
  complexity: number // 1 to 5
  scoring: Scoring
  modes: Mode[] // the first one is chosen in advance when logging a play
  thumbnail: string
  createdBy: string
  createdAt: Timestamp
}

/** Visible to all approved people, so never add anything private. */
export interface Session {
  id: string
  name: string
  startDate: string // YYYY-MM-DD
  endDate: string
  createdBy: string
  createdAt: Timestamp
}

/** A player in a session. The `id` is that of the player. */
export interface Participant extends Metrics {
  id: string
  addedBy: string
  addedAt: Timestamp
  invite?: string // the code of the invite link, for who joined that way
}

/** A link to join a session. The `id` is its secret code: who knows it may join. */
export interface Invite {
  id: string
  createdBy: string
  createdAt: Timestamp
}

/** The part of a play that is also kept in `GameResults`. */
export interface GameResult extends PlayResult {
  scoring: Scoring // copied from the game, so editing the game doesn't change history
  playedAt: Timestamp
}

/** What a list of plays shows. `playsOf()` makes these from `GameResults`. */
export interface PlaySummary extends GameResult {
  id: string
  gameId: string
}

export interface Play extends PlaySummary {
  playerIds: string[] // everyone in `sides`, for searching
  createdBy: string
  createdAt: Timestamp
  updatedBy: string
  updatedAt: Timestamp
}

/** All results of one game in a session, by play ID. The `id` is that of the game. */
export interface GameResults {
  id: string
  plays: Record<string, GameResult>
}
