/**
 * How many documents to write in one transaction when they don't have to be saved together. The rules
 * may look up 20 documents per transaction and evaluate 1,000 expressions. Adding someone to a session
 * takes up to 3 lookups, and Firestore doesn't promise to reuse any.
 */
export const DOCUMENTS_AT_ONCE = 5

export function inGroups<T>(items: T[], size: number): T[][] {
  const count = Math.ceil(items.length / size)
  return Array.from({ length: count }, (_, index) => items.slice(index * size, (index + 1) * size))
}
