import { compareNames } from './format.ts'
import { top, type Metrics } from './scoring.ts'

/** Also the keys of the texts in `text.profile.relations`. In the order to show them. */
export const RELATIONS = ['playedWith', 'lostTo', 'assistedBy'] as const satisfies (keyof Metrics)[]

const MAX_SHOWN = 3

/**
 * Who to show for a relation: those who share the highest count, by name. With more than three, the
 * first three and how many `others` there are. Without anyone the count is 0.
 */
export function topRelation(counts: Record<string, number>, nameOf: (id: string) => string) {
  const { ids, count } = top(counts)
  const sorted = ids.sort((a, b) => compareNames(nameOf(a), nameOf(b)))
  const shown = sorted.slice(0, MAX_SHOWN)
  return { ids: shown, others: sorted.length - shown.length, count }
}
