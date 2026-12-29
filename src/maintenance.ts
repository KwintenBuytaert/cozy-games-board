// Compares what is stored about a session with its plays, which are the truth, and replaces a player
// in a play. src/data/maintenance.ts reads and writes.
import type { GameResult, GameResults, Participant, Play } from './data/types.ts'
import { emptyMetrics, sameMetrics, total, type Metrics, type Side } from './scoring.ts'

export interface PlayerRepair {
  playerId: string
  missing: boolean // played, but isn't in the session
  stored: Metrics
  correct: Metrics
}

export interface GameRepair {
  gameId: string
  playIds: string[] // whose results are wrong, missing or left over
  correct: Record<string, GameResult>
}

export interface MetricChange {
  metric: keyof Metrics
  otherId: string // the other player, for metrics that are counted per player. Otherwise ''.
  stored: number
  correct: number
}

/** The players whose metrics aren't the sum of these plays, and what they should be. */
export function playerRepairs(participants: Participant[], plays: Play[]): PlayerRepair[] {
  const totals = total(plays)
  const ids = union(participants.map(({ id }) => id), Object.keys(totals))
  return ids.flatMap((playerId) => {
    const participant = participants.find(({ id }) => id === playerId)
    const stored = { ...emptyMetrics(), ...participant }
    const correct = totals[playerId] ?? emptyMetrics()
    if (participant && sameMetrics(stored, correct)) return []
    return { playerId, missing: !participant, stored, correct }
  })
}

/** The games whose results aren't those of these plays, and what they should be. */
export function gameRepairs(results: GameResults[], plays: Play[]): GameRepair[] {
  const correct: Record<string, Record<string, GameResult>> = {}
  for (const { id, gameId, mode, scoring, playedAt, sides } of plays) {
    ;(correct[gameId] ??= {})[id] = { mode, scoring, playedAt, sides }
  }
  const stored = Object.fromEntries(results.map(({ id, plays }) => [id, plays]))

  return union(Object.keys(stored), Object.keys(correct)).flatMap((gameId) => {
    const before = stored[gameId] ?? {}
    const after = correct[gameId] ?? {}
    const playIds = union(Object.keys(before), Object.keys(after)).filter(
      (id) => !sameData(before[id], after[id]),
    )
    return playIds.length ? { gameId, playIds, correct: after } : []
  })
}

/** What is different, one by one. A missing entry equals 0. */
export function metricChanges(stored: Metrics, correct: Metrics): MetricChange[] {
  const counts = (value: Metrics[keyof Metrics]) => (typeof value === 'number' ? { '': value } : value)
  return (Object.keys(emptyMetrics()) as (keyof Metrics)[]).flatMap((metric) => {
    const before: Record<string, number> = counts(stored[metric])
    const after: Record<string, number> = counts(correct[metric])
    return union(Object.keys(before), Object.keys(after))
      .map((otherId) => ({
        metric,
        otherId,
        stored: before[otherId] ?? 0,
        correct: after[otherId] ?? 0,
      }))
      .filter((change) => change.stored !== change.correct)
  })
}

/** Whether two documents, or parts of them, hold the same. The order of their fields doesn't count. */
export function sameData(a: unknown, b: unknown) {
  return sortedJson(a) === sortedJson(b)
}

/** The sides with one player in the place of another. */
export function replacePlayer(sides: Side[], fromId: string, toId: string): Side[] {
  return sides.map((side) => ({
    ...side,
    playerIds: side.playerIds.map((id) => (id === fromId ? toId : id)),
  }))
}

export function inGroups<T>(items: T[], size: number): T[][] {
  const count = Math.ceil(items.length / size)
  return Array.from({ length: count }, (_, index) => items.slice(index * size, (index + 1) * size))
}

function union(a: string[], b: string[]) {
  return [...new Set([...a, ...b])]
}

function sortedJson(value: unknown) {
  return JSON.stringify(value, (_, part) =>
    part && typeof part === 'object' && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  )
}
