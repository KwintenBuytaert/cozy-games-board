// Searching, grouping and sorting played games. The address holds the whole search:
// '?spel=catan&spelers=ada,pip&van=2026-12-28T18:00&tot=2026-12-28T23:59&op=hoogste-score'.
import type { GameResults, PlaySummary } from './data/types.ts'
import { parseDateTime, toDateTimeText } from './plays.ts'
import { playScore } from './scoring.ts'
import { toDateText } from './sessions.ts'

/** How many plays a list shows at a time. */
export const PAGE_SIZE = 20

/** As in <input type="datetime-local">, or '' without a limit. The whole minute of `to` counts. */
export interface TimeRange {
  from: string
  to: string
}

export interface PlayFilters extends TimeRange {
  gameId: string // '' for all games
  playerIds: string[] // all of them took part
}

export type PlaySorting = 'newest' | 'highest' | 'lowest'

export interface PlaySearch extends PlayFilters {
  sorting: PlaySorting // by score only together with a game: points of different games don't compare
}

/** A play in a list by score: the score that counts, and who had it. */
export interface ScoredPlay {
  play: PlaySummary
  score: number
  playerIds: string[]
}

export type RecentDay = 'today' | 'yesterday'

export const EMPTY_SEARCH: PlaySearch = {
  gameId: '',
  playerIds: [],
  from: '',
  to: '',
  sorting: 'newest',
}

// The same words as in the address of the leaderboard.
const SLUGS = { highest: 'hoogste-score', lowest: 'laagste-score' }

export function parseSearch(query: Record<string, string>): PlaySearch {
  const { spel: gameId = '', spelers = '', van = '', tot = '', op } = query
  let sorting: PlaySorting = 'newest'
  if (gameId && op === SLUGS.highest) sorting = 'highest'
  if (gameId && op === SLUGS.lowest) sorting = 'lowest'
  const playerIds = [...new Set(spelers.split(',').filter(Boolean))]
  return { gameId, playerIds, from: validTime(van), to: validTime(tot), sorting }
}

/** The other way around: '' or a query with its question mark. */
export function searchQuery({ gameId, playerIds, from, to, sorting }: PlaySearch) {
  const query = new URLSearchParams()
  if (gameId) query.set('spel', gameId)
  if (playerIds.length) query.set('spelers', playerIds.join())
  if (from) query.set('van', from)
  if (to) query.set('tot', to)
  if (gameId && sorting !== 'newest') query.set('op', SLUGS[sorting])
  return query.size ? `?${query}` : ''
}

export function hasFilters({ gameId, playerIds, from, to }: PlayFilters) {
  return !!(gameId || playerIds.length || from || to)
}

/** The first and last moment that count, or null without a limit. */
export function timeLimits({ from, to }: TimeRange) {
  const end = parseDateTime(to)
  return { first: parseDateTime(from), last: end && new Date(end.getTime() + 59_999) }
}

export function matchesFilters(play: PlaySummary, filters: PlayFilters) {
  const { first, last } = timeLimits(filters)
  const playedAt = play.playedAt.toDate()
  const everyone = play.sides.flatMap((side) => side.playerIds)
  return (
    (!filters.gameId || play.gameId === filters.gameId) &&
    filters.playerIds.every((id) => everyone.includes(id)) &&
    (!first || playedAt >= first) &&
    (!last || playedAt <= last)
  )
}

/** In the right order, also when someone filled them in the wrong way around. */
export function orderedRange(from: string, to: string): TimeRange {
  return from && to && from > to ? { from: to, to: from } : { from, to }
}

export function dayRange(day: RecentDay, now = new Date()): TimeRange {
  const date = dayText(day, now)
  return { from: `${date}T00:00`, to: `${date}T23:59` }
}

/** Whether a 'YYYY-MM-DD' is today or yesterday. */
export function recentDay(date: string, now = new Date()): RecentDay | undefined {
  return (['today', 'yesterday'] as const).find((day) => dayText(day, now) === date)
}

/** Whether a range is exactly today or yesterday. */
export function recentRange({ from, to }: TimeRange, now = new Date()): RecentDay | undefined {
  const day = recentDay(from.slice(0, 10), now)
  if (!day) return undefined
  const whole = dayRange(day, now)
  return whole.from === from && whole.to === to ? day : undefined
}

/** Keeps the order of the plays. `date` is the local day, as 'YYYY-MM-DD'. */
export function groupByDay<T extends PlaySummary>(plays: T[]): { date: string; plays: T[] }[] {
  const days = new Map<string, T[]>()
  for (const play of plays) {
    const date = toDateText(play.playedAt.toDate())
    const sameDay = days.get(date)
    if (sameDay) sameDay.push(play)
    else days.set(date, [play])
  }
  return [...days].map(([date, plays]) => ({ date, plays }))
}

/** All plays in the results of one game, in no particular order. */
export function playsOf({ id: gameId, plays }: GameResults): PlaySummary[] {
  return Object.entries(plays).map(([id, result]) => ({ ...result, id, gameId }))
}

/**
 * Sorts by the highest or lowest score in each play, or by the score of one player. Leaves out plays
 * without points. Equal scores: newest first.
 */
export function sortByScore(
  plays: PlaySummary[],
  sorting: Exclude<PlaySorting, 'newest'>,
  playerId?: string,
): ScoredPlay[] {
  const factor = sorting === 'highest' ? -1 : 1
  return plays
    .flatMap((play) => {
      const score = playScore(play, sorting === 'highest' ? 'high' : 'low', playerId)
      if (score === null) return []
      const playerIds = playerId
        ? [playerId]
        : play.sides.filter((side) => side.score === score).flatMap((side) => side.playerIds)
      return { play, score, playerIds }
    })
    .sort(
      (a, b) =>
        factor * (a.score - b.score) ||
        b.play.playedAt.toMillis() - a.play.playedAt.toMillis() ||
        (a.play.id < b.play.id ? 1 : -1),
    )
}

function validTime(value: string) {
  const time = parseDateTime(value)
  return time ? toDateTimeText(time) : ''
}

function dayText(day: RecentDay, now: Date) {
  const daysAgo = day === 'today' ? 0 : 1
  return toDateText(new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo))
}
