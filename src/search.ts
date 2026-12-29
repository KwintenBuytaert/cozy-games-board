// Without case and accents: 'Zoë' becomes 'zoe'.
function simplify(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

function words(name: string) {
  return simplify(name).split(/[^\p{L}\p{N}]+/u).filter(Boolean)
}

/** Whether a name contains what someone typed, ignoring case and accents. */
export function matchesSearch(name: string, query: string) {
  return simplify(name).includes(simplify(query.trim()))
}

/** How many words of `name` also start a word of `other`: 'Jan P.' and 'Jan Peeters' gives 2. */
export function similarity(name: string, other: string) {
  const others = words(other)
  return words(name).filter((word) => others.some((candidate) => candidate.startsWith(word))).length
}
