const LANGUAGE = 'nl-BE'

const dateTime = new Intl.DateTimeFormat(LANGUAGE, { dateStyle: 'medium', timeStyle: 'short' })
const longDate = new Intl.DateTimeFormat(LANGUAGE, { dateStyle: 'long' })
const shortDate = new Intl.DateTimeFormat(LANGUAGE, { dateStyle: 'medium' })
const fullDate = new Intl.DateTimeFormat(LANGUAGE, { dateStyle: 'full' })
const time = new Intl.DateTimeFormat(LANGUAGE, { timeStyle: 'short' })
const list = new Intl.ListFormat(LANGUAGE, { type: 'conjunction' })
const names = new Intl.Collator(LANGUAGE, { sensitivity: 'base', numeric: true })

// As a local date: new Date('2027-01-01') would be midnight in UTC.
function parseDate(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function formatDateTime(date: Date) {
  return dateTime.format(date)
}

/** Leaves out what they share: "28 dec 2026, 18:00–19:00". */
export function formatDateTimeRange(start: Date, end: Date) {
  return dateTime.formatRange(start, end)
}

/** "28 dec 2026" */
export function formatShortDate(date: Date) {
  return shortDate.format(date)
}

export function formatTime(date: Date) {
  return time.format(date)
}

/** Takes 'YYYY-MM-DD'. */
export function formatDate(date: string) {
  return longDate.format(parseDate(date))
}

/** Takes 'YYYY-MM-DD', and adds the day of the week. */
export function formatDay(date: string) {
  return fullDate.format(parseDate(date))
}

/** Takes two times 'YYYY-MM-DD', and leaves out what they share: "1–5 januari 2027". */
export function formatPeriod(start: string, end: string) {
  return longDate.formatRange(parseDate(start), parseDate(end))
}

/** "Ada, Pip en Noor" */
export function formatList(items: string[]) {
  return list.format(items)
}

/** The same in parts: each item is an 'element', and what comes between them a 'literal'. */
export function listParts(items: string[]) {
  return list.formatToParts(items)
}

/** Always shows the given number of decimals. */
export function formatNumber(value: number, decimals = 0) {
  return value.toLocaleString(LANGUAGE, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** Takes a ratio: 0.37 becomes "37%". */
export function formatPercent(ratio: number) {
  return ratio.toLocaleString(LANGUAGE, { style: 'percent' })
}

/** For sorting: ignores case and accents, and puts "Speler 2" before "Speler 10". */
export function compareNames(a: string, b: string) {
  return names.compare(a, b)
}
