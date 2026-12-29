// Turns results into places, and plays into metrics. Saving, correcting and recalculating all use
// this file, so they can't disagree.

export type Mode = 'solo' | 'teams' | 'coop'
export type Scoring = 'order' | 'highest' | 'lowest'

/** All of them, in the order to show them. */
export const MODES: Mode[] = ['solo', 'teams', 'coop']

/** Solo has one player per side. Cooperative has one side, with position 1 (won) or 2 (lost). */
export interface Side {
  playerIds: string[]
  score: number | null
  position: number
}

export type UnrankedSide = Omit<Side, 'position'>

/** The part of a play that counts for the metrics. */
export interface PlayResult {
  mode: Mode
  sides: Side[]
}

export interface Metrics {
  plays: number
  wins: number
  rankedPlays: number // plays that count for the average ranking
  rankSum: number // in thousandths, so adding and subtracting stays exact
  playedWith: Record<string, number>
  lostTo: Record<string, number>
  assistedBy: Record<string, number>
}

export type SideProblem = 'too-few-sides' | 'empty-side' | 'duplicate-player' | 'missing-score'

const NUMBERS = ['plays', 'wins', 'rankedPlays', 'rankSum'] as const
const MAPS = ['playedWith', 'lostTo', 'assistedBy'] as const

export function emptyMetrics(): Metrics {
  return {
    plays: 0,
    wins: 0,
    rankedPlays: 0,
    rankSum: 0,
    playedWith: {},
    lostTo: {},
    assistedBy: {},
  }
}

/**
 * Sorts the sides and gives them positions. With 'order', the array already is the result, winner
 * first. With points, ties keep the order they were entered in, and sides without a score go last.
 * Not for cooperative plays: there the position says whether they won. Anything else that is in a
 * side stays there.
 */
export function rankSides<T extends UnrankedSide>(sides: T[], scoring: Scoring): (T & Side)[] {
  if (scoring === 'order') return sides.map((side, index) => ({ ...side, position: index + 1 }))

  const sorted = [...sides].sort((a, b) => {
    if (a.score === null || b.score === null) {
      return Number(a.score === null) - Number(b.score === null)
    }
    return scoring === 'highest' ? b.score - a.score : a.score - b.score
  })
  // A shared place is that of the first side with the same score.
  return sorted.map((side) => ({
    ...side,
    position: sorted.findIndex((other) => other.score === side.score) + 1,
  }))
}

/** The place as if four sides played, from 1000 (first) to 4000 (last). */
export function scaledRank(position: number, sideCount: number) {
  if (sideCount < 2) return 1000
  return Math.round(1000 + (3000 * (position - 1)) / (sideCount - 1))
}

/** What one play adds to the metrics of each player. */
export function metricsOf({ mode, sides }: PlayResult): Record<string, Metrics> {
  const everyone = sides.flatMap((side) => side.playerIds)
  const playersAt = (position: number) =>
    sides.filter((side) => side.position === position).flatMap((side) => side.playerIds)
  const winners = playersAt(1)
  const lastPosition = Math.max(...sides.map((side) => side.position))
  const last = lastPosition > 1 ? playersAt(lastPosition) : []

  const result: Record<string, Metrics> = {}
  for (const { playerIds, position } of sides) {
    const won = position === 1
    for (const playerId of playerIds) {
      const metrics = emptyMetrics()
      metrics.plays = 1
      metrics.wins = won ? 1 : 0
      metrics.playedWith = countOnce(everyone.filter((other) => other !== playerId))
      if (mode !== 'coop') {
        metrics.rankedPlays = 1
        metrics.rankSum = scaledRank(position, sides.length)
        if (won) metrics.assistedBy = countOnce(last)
        else metrics.lostTo = countOnce(winners)
      }
      result[playerId] = metrics
    }
  }
  return result
}

/**
 * What to add to the metrics to go from one play to another. `null` means that the play is new or
 * deleted. Leaves out players and map entries that don't change.
 */
export function difference(before: PlayResult | null, after: PlayResult | null) {
  const changes: Record<string, Metrics> = {}
  if (before) addPlay(changes, before, -1)
  if (after) addPlay(changes, after, 1)

  for (const [playerId, metrics] of Object.entries(changes)) {
    for (const map of MAPS) {
      metrics[map] = Object.fromEntries(Object.entries(metrics[map]).filter(([, count]) => count))
    }
    if (sameMetrics(metrics, emptyMetrics())) delete changes[playerId]
  }
  return changes
}

/** The metrics of each player over all these plays. */
export function total(plays: PlayResult[]) {
  const totals: Record<string, Metrics> = {}
  for (const play of plays) addPlay(totals, play, 1)
  return totals
}

/** The highest and lowest score of each player. Players without any score are left out. */
export function scoreRange(plays: PlayResult[]) {
  const ranges: Record<string, { high: number; low: number }> = {}
  for (const { playerIds, score } of plays.flatMap((play) => play.sides)) {
    if (score === null) continue
    for (const playerId of playerIds) {
      const { high, low } = ranges[playerId] ?? { high: score, low: score }
      ranges[playerId] = { high: Math.max(high, score), low: Math.min(low, score) }
    }
  }
  return ranges
}

/** The highest or lowest score in a play, or the score of one player. `null` without points. */
export function playScore(play: PlayResult, which: 'high' | 'low', playerId?: string) {
  const scores = play.sides
    .filter((side) => playerId === undefined || side.playerIds.includes(playerId))
    .map((side) => side.score)
    .filter((score) => score !== null)
  if (!scores.length) return null
  return which === 'high' ? Math.max(...scores) : Math.min(...scores)
}

/** From 1 (always first) to 4 (always last), or `null` without plays that count for it. */
export function averageRank(metrics: Metrics) {
  return metrics.rankedPlays ? metrics.rankSum / metrics.rankedPlays / 1000 : null
}

/** A ratio from 0 to 1, or `null` without plays. */
export function winRate(metrics: Metrics) {
  return metrics.plays ? metrics.wins / metrics.plays : null
}

export function losses(metrics: Metrics) {
  return metrics.plays - metrics.wins
}

/** Everyone who shares the highest count. Without any count above zero: no IDs and count 0. */
export function top(map: Record<string, number>) {
  const count = Math.max(0, ...Object.values(map))
  const ids = count ? Object.keys(map).filter((id) => map[id] === count) : []
  return { ids, count }
}

/** Compares the metrics of one player. A missing map entry equals 0. */
export function sameMetrics(a: Metrics, b: Metrics) {
  return (
    NUMBERS.every((key) => a[key] === b[key]) &&
    MAPS.every((map) =>
      Object.keys({ ...a[map], ...b[map] }).every((id) => (a[map][id] ?? 0) === (b[map][id] ?? 0)),
    )
  )
}

/** What is wrong with the sides of a play, each problem once. Empty when it can be saved. */
export function checkSides(sides: UnrankedSide[], mode: Mode, scoring: Scoring) {
  const players = sides.flatMap((side) => side.playerIds)
  const needsScores = mode !== 'coop' && scoring !== 'order'

  const problems: SideProblem[] = []
  if (sides.length < (mode === 'coop' ? 1 : 2)) problems.push('too-few-sides')
  if (sides.some((side) => !side.playerIds.length)) problems.push('empty-side')
  if (new Set(players).size < players.length) problems.push('duplicate-player')
  if (needsScores && sides.some((side) => side.score === null)) problems.push('missing-score')
  return problems
}

function countOnce(playerIds: string[]): Record<string, number> {
  return Object.fromEntries(playerIds.map((id) => [id, 1]))
}

/** Changes `totals`. A factor of -1 takes the play away again. */
function addPlay(totals: Record<string, Metrics>, play: PlayResult, factor: 1 | -1) {
  for (const [playerId, added] of Object.entries(metricsOf(play))) {
    const metrics = (totals[playerId] ??= emptyMetrics())
    for (const key of NUMBERS) metrics[key] += factor * added[key]
    for (const map of MAPS) {
      for (const [id, count] of Object.entries(added[map])) {
        metrics[map][id] = (metrics[map][id] ?? 0) + factor * count
      }
    }
  }
}
