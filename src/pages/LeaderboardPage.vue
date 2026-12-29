<script setup lang="ts">
import { computed, watch } from 'vue'
import EmptyState from '../components/EmptyState.vue'
import GameFilter from '../components/GameFilter.vue'
import LeaderboardTable from '../components/LeaderboardTable.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import SessionSwitcher from '../components/SessionSwitcher.vue'
import { followGameResults } from '../data/game-results'
import { gameById, games } from '../data/games'
import { currentSession, participants } from '../data/sessions'
import { DEFAULT_SORTING, metricByKey, METRICS, standingsOf, type Sorting } from '../leaderboard'
import { go, restoreScroll, route } from '../router'
import { text } from '../text'

// The address holds the game and the sorting: '?spel=catan&op=winst&volgorde=omgekeerd'.
const REVERSED = 'omgekeerd'

// An address with an unknown game shows all games.
const game = computed(() => gameById(route.query.spel ?? ''))
const gameId = computed({
  get: () => game.value?.id ?? '',
  set: (id) => {
    const needsGame = !!metricByKey(sorting.value.metric).points
    remember(id, !id && needsGame ? DEFAULT_SORTING : sorting.value)
  },
})

const sorting = computed<Sorting>({
  get: () => {
    const metric = METRICS.find(({ slug }) => slug && slug === route.query.op)
    if (!metric) return DEFAULT_SORTING
    return { metric: metric.key, reversed: route.query.volgorde === REVERSED }
  },
  set: (value) => remember(gameId.value, value),
})

// Replaces the address, so back leaves the page instead of undoing each choice.
function remember(spel: string, { metric, reversed }: Sorting) {
  const query = new URLSearchParams({ op: metricByKey(metric).slug! })
  if (spel) query.set('spel', spel)
  if (reversed) query.set('volgorde', REVERSED)
  go(`${route.path}?${query}`, { replace: true })
}

const results = followGameResults(() => gameId.value)
// Until the games are there, it isn't known whether the one in the address exists.
const source = computed(() => {
  if (game.value) return results
  return route.query.spel && !games.items.length ? games : participants
})
const standings = computed(() =>
  game.value
    ? standingsOf(Object.values(results.items[0]?.plays ?? {}))
    : participants.items,
)

watch(() => source.value.loading, restoreScroll, { flush: 'post' })
</script>

<template>
  <PageHeader :title="text.leaderboard.title" />
  <div :class="{ filters: currentSession }">
    <SessionSwitcher />
    <GameFilter v-if="currentSession" v-model="gameId" />
  </div>
  <LiveContent v-if="currentSession" :list="source">
    <EmptyState
      v-if="!standings.some(({ plays }) => plays)"
      :title="game ? text.leaderboard.emptyGame : text.leaderboard.empty"
    />
    <div v-else class="stack">
      <p v-if="game" class="small">{{ text.leaderboard.onlyGame(game.name) }}</p>
      <LeaderboardTable v-model:sorting="sorting" :standings />
    </div>
  </LiveContent>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
