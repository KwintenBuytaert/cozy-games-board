const COLORS = 10 // --meeple-0 to --meeple-9 in app.css

/** The same ID always gives the same color, on every device, so nothing has to be stored. */
export function meepleColor(playerId: string) {
  let sum = 0
  for (let i = 0; i < playerId.length; i++) sum += playerId.charCodeAt(i)
  return `var(--meeple-${sum % COLORS})`
}
