import { compareNames, formatNumber, formatPercent } from './format.ts'
import { formatScore } from './plays.ts'
import {
  averageRank,
  losses,
  scoreRange,
  total,
  winRate,
  type Metrics,
  type PlayResult,
} from './scoring.ts'

/** The figures of one player. A `Participant` fits too. */
export interface Standing extends Metrics {
  id: string // of the player
  high?: number // only for a single game, and only if this player has points
  low?: number
}

/** Also the keys of the labels in `text.leaderboard.metrics`. */
export type MetricKey =
  | 'wins'
  | 'losses'
  | 'record'
  | 'winRate'
  | 'averageRank'
  | 'plays'
  | 'high'
  | 'low'

export interface Metric {
  key: MetricKey
  slug?: string // in the address. Without it, the metric is only shown and can't be sorted.
  best?: 'high' | 'low'
  points?: true // needs a single game with points
  value: (standing: Standing) => number | null
  format: (value: number, standing: Standing) => string
}

export interface Sorting {
  metric: MetricKey
  reversed: boolean // false shows the best first
}

export const DEFAULT_SORTING: Sorting = { metric: 'wins', reversed: false }

const whole = (value: number) => formatNumber(value)

export const METRICS: Metric[] = [
  { key: 'wins', slug: 'winst', best: 'high', value: ({ wins }) => wins, format: whole },
  { key: 'losses', slug: 'verlies', best: 'low', value: losses, format: whole },
  {
    key: 'record',
    value: ({ wins }) => wins,
    format: (wins, standing) => `${whole(wins)}/${whole(losses(standing))}`,
  },
  { key: 'winRate', slug: 'winstpercentage', best: 'high', value: winRate, format: formatPercent },
  {
    key: 'averageRank',
    slug: 'plaats',
    best: 'low',
    value: averageRank,
    format: (value) => formatNumber(value, 1),
  },
  { key: 'plays', slug: 'gespeeld', best: 'high', value: ({ plays }) => plays, format: whole },
  {
    key: 'high',
    slug: 'hoogste-score',
    best: 'high',
    points: true,
    value: ({ high }) => high ?? null,
    format: formatScore,
  },
  {
    key: 'low',
    slug: 'laagste-score',
    best: 'low',
    points: true,
    value: ({ low }) => low ?? null,
    format: formatScore,
  },
]

export function metricByKey(key: MetricKey) {
  return METRICS.find((metric) => metric.key === key)!
}

/** The metric as text, or "–" for someone without a value. */
export function showMetric(metric: Metric, standing: Standing) {
  const value = valueOf(metric, standing)
  return value === null ? '–' : metric.format(value, standing)
}

/** Whether the numbers go down from the first row to the last. */
export function isDescending({ metric, reversed }: Sorting) {
  return (metricByKey(metric).best === 'high') !== reversed
}

/** The figures of everyone who played, over the plays of a single game. */
export function standingsOf(plays: PlayResult[]): Standing[] {
  const ranges = scoreRange(plays)
  return Object.entries(total(plays)).map(([id, metrics]) => ({ id, ...metrics, ...ranges[id] }))
}

/**
 * Sorts the players and gives them a place, which equal values share: 1, 1, 3. Players without a
 * value always go last, without a place.
 * Place 1 is always the best. Reversing changes only the order of the rows, so it starts with the
 * highest place number and nobody's place changes.
 */
export function sortPlayers<T extends Standing & { name: string }>(
  players: T[],
  { metric: key, reversed }: Sorting,
): (T & { place: number | null })[] {
  const metric = metricByKey(key)
  const factor = metric.best === 'low' ? 1 : -1
  // Lower is better in `rank`, whatever the metric.
  const ranked = players.map((player) => {
    const value = valueOf(metric, player)
    return { player, rank: value === null ? null : value * factor }
  })

  return ranked
    .sort((a, b) => {
      if (a.rank !== b.rank) {
        if (a.rank === null) return 1
        if (b.rank === null) return -1
        return reversed ? b.rank - a.rank : a.rank - b.rank
      }
      return b.player.plays - a.player.plays || compareNames(a.player.name, b.player.name)
    })
    .map(({ player, rank }) => ({
      ...player,
      place:
        rank === null
          ? null
          : 1 + ranked.filter((other) => other.rank !== null && other.rank < rank).length,
    }))
}

/** Someone who hasn't played has no value for any metric, not even zero wins. */
function valueOf(metric: Metric, standing: Standing) {
  return standing.plays ? metric.value(standing) : null
}
