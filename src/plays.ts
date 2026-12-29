import type { Play } from './data/types.ts'
import type { PlayResult, Scoring, Side } from './scoring.ts'
import { toDateText } from './sessions.ts'

/** What people record about a play. The rest of a stored play is about who saved it and when. */
export interface PlayContent extends PlayResult {
  gameId: string
  scoring: Scoring
  playedAt: Date
}

export function contentOf({ gameId, mode, scoring, playedAt, sides }: Play): PlayContent {
  return { gameId, mode, scoring, playedAt: playedAt.toDate(), sides }
}

/** The page of a play. It names the session, so the link also works from another one. */
export function playPath(sessionId: string, playId: string) {
  return `/partij/${playId}?sessie=${sessionId}`
}

/** Whether saving one over the other changes nothing. The order inside a shared place is no change. */
export function sameContent(a: PlayContent, b: PlayContent) {
  return comparable(a) === comparable(b)
}

function comparable({ gameId, mode, scoring, playedAt, sides }: PlayContent) {
  const comparableSides = sides.map(comparableSide).sort()
  return JSON.stringify([gameId, mode, scoring, playedAt.getTime(), comparableSides])
}

function comparableSide({ playerIds, score, position }: Side) {
  return JSON.stringify([[...playerIds].sort(), score, position])
}

/** The local time as 'YYYY-MM-DDTHH:MM', for <input type="datetime-local">. */
export function toDateTimeText(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${toDateText(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** The other way around. Null if it is empty or incomplete. */
export function parseDateTime(value: string) {
  const date = new Date(value) // without a time zone, so in local time
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Reads a typed score, with a comma or a point, such as "-3" or "12,5". Null if nothing is filled in,
 * undefined if it isn't a number.
 */
export function parseScore(typed: string) {
  const value = typed.trim().replace(/^[−–]/, '-').replace(',', '.')
  if (!value) return null
  if (!/^-?(?=\.?\d)\d{0,9}(\.\d{0,3})?$/.test(value)) return undefined
  return Number(value) || 0 // -0 becomes 0
}

/** Without a separator for thousands, because parseScore() would read it as a decimal point. */
export function formatScore(score: number) {
  return String(score).replace('.', ',')
}
