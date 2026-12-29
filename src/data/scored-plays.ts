import { computed, ref, watch } from 'vue'
import {
  matchesFilters,
  PAGE_SIZE,
  playsOf,
  sortByScore,
  type PlayFilters,
  type PlaySorting,
  type ScoredPlay,
} from '../play-history'
import { keep, recall } from '../router'
import { text } from '../text'
import { followGameResults } from './game-results'
import type { Pages } from './play-pages'

export interface ScoreQuery {
  filters: PlayFilters // with a game
  sorting: Exclude<PlaySorting, 'newest'>
  playerId?: string // sort by the score of this player
}

const KEPT = 'scores'

/**
 * The plays of one game in the current session, sorted by score. It costs one read for all of them,
 * and stays live. Shows them in parts, like `pagePlays()`. Undefined follows nothing.
 */
export function pageScoredPlays(source: () => ScoreQuery | undefined) {
  const results = followGameResults(() => source()?.filters.gameId ?? '')
  const key = computed(() => JSON.stringify(source()))
  const count = ref(PAGE_SIZE)

  watch(
    key,
    (current) => {
      const earlier = recall<{ key: string; count: number }>(KEPT)
      count.value = earlier && earlier.key === current ? earlier.count : PAGE_SIZE
    },
    { immediate: true },
  )

  const sorted = computed(() => {
    const query = source()
    if (!query) return []
    const plays = results.items.flatMap(playsOf)
    const matching = plays.filter((play) => matchesFilters(play, query.filters))
    return sortByScore(matching, query.sorting, query.playerId)
  })

  const pages = computed<Pages<ScoredPlay>>(() => ({
    items: sorted.value.slice(0, count.value),
    loading: results.loading,
    more: sorted.value.length > count.value,
    paused: false,
    error: results.failed ? text.common.loadFailed : '',
  }))

  function loadMore() {
    count.value += PAGE_SIZE
    keep(KEPT, { key: key.value, count: count.value })
  }

  return { pages, loadMore }
}
