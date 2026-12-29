import { liveDocument } from './live'
import { currentSession } from './sessions'
import type { GameResults } from './types'

/**
 * Follows all results of one game in the current session, for the price of one read. An empty ID
 * follows nothing. Without results the list is empty, or holds a document with empty `plays`.
 */
export function followGameResults(gameId: () => string) {
  return liveDocument<GameResults>(
    () => `sessions/${currentSession.value?.id}/gameResults/${gameId()}`,
    () => !!currentSession.value && !!gameId(),
  )
}
