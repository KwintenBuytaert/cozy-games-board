import type { Session } from './data/types.ts'

type Dates = Pick<Session, 'startDate' | 'endDate'>

/** The local date as 'YYYY-MM-DD'. toISOString() would give the date in UTC. */
export function toDateText(date: Date) {
  const pad = (value: number, length = 2) => String(value).padStart(length, '0')
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** A week, with the first day included. */
export function weekFrom(start: Date): Dates {
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
  return { startDate: toDateText(start), endDate: toDateText(end) }
}

export function newestFirst(a: Session, b: Session) {
  return b.startDate.localeCompare(a.startDate) || b.endDate.localeCompare(a.endDate)
}

/**
 * Which session to show: the last one used, one that runs today, or else the most recent one. If all
 * of them still have to start, the first to start. Expects the newest first.
 *
 * `takesPart` gives undefined while that isn't known yet. Then the result can be undefined too, so
 * that the app doesn't show one session and jump to another a moment later.
 */
export function pickSession(
  sessions: Session[],
  takesPart: (session: Session) => boolean | undefined,
  lastId: string,
  today: string,
): Session | undefined {
  const last = sessions.find(({ id }) => id === lastId)
  if (last && takesPart(last)) return last
  if (sessions.some((session) => takesPart(session) === undefined)) return undefined

  const mine = sessions.filter(takesPart)
  const started = mine.filter(({ startDate }) => startDate <= today)
  return started.find(({ endDate }) => endDate >= today) ?? started[0] ?? mine.at(-1)
}
