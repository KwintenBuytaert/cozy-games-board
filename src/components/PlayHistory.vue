<script setup lang="ts">
import { computed, watch } from 'vue'
import { gameById, games } from '../data/games'
import { pagePlays } from '../data/play-pages'
import { players } from '../data/players'
import { pageScoredPlays } from '../data/scored-plays'
import { currentSession } from '../data/sessions'
import { formatDay } from '../format'
import {
  EMPTY_SEARCH,
  groupByDay,
  hasFilters,
  parseSearch,
  recentDay,
  searchQuery,
  type PlayFilters,
  type PlaySearch,
  type PlaySorting,
  type TimeRange,
} from '../play-history'
import { go, restoreScroll, route } from '../router'
import { text } from '../text'
import EmptyState from './EmptyState.vue'
import LiveContent from './LiveContent.vue'
import LoadMore from './LoadMore.vue'
import PlayRow from './PlayRow.vue'
import PlaySearchField from './PlaySearchField.vue'
import SkeletonRows from './SkeletonRows.vue'
import TimeFilter from './TimeFilter.vue'

// The plays of the current session, to search and open. The search lives in the address of the page.
// With `playerId` it shows only the plays of that player, and sorts by their own score.
const { playerId = '' } = defineProps<{ playerId?: string }>()

// While another page opens, the address already belongs to that one. Then this keeps the last search.
const { path } = route
const search = computed<PlaySearch>({
  get: (last?: PlaySearch) => (last && route.path !== path ? last : parseSearch(route.query)),
  // Replaces the address, so back leaves the page instead of undoing each choice.
  set: (value) => go(path + searchQuery(value), { replace: true }),
})
const range = computed<TimeRange>({
  get: () => search.value,
  set: (value) => (search.value = { ...search.value, ...value }),
})

const filters = computed<PlayFilters>(() => {
  const { gameId, playerIds, from, to } = search.value
  const everyone = playerId ? [...new Set([playerId, ...playerIds])] : playerIds
  return { gameId, playerIds: everyone, from, to }
})

// Only a game with points can be sorted by score. That isn't known before the games are there.
const hasPoints = computed(() => {
  const game = gameById(search.value.gameId)
  return !!game && game.scoring !== 'order'
})
const sorting = computed(() => (hasPoints.value ? search.value.sorting : 'newest'))

const newest = pagePlays(() =>
  currentSession.value && !games.loading && sorting.value === 'newest'
    ? { sessionId: currentSession.value.id, filters: filters.value }
    : undefined,
)
const scored = pageScoredPlays(() =>
  sorting.value === 'newest'
    ? undefined
    : { filters: filters.value, sorting: sorting.value, playerId: playerId || undefined },
)
const source = computed(() => (sorting.value === 'newest' ? newest : scored))
const pages = computed(() => source.value.pages.value)
const days = computed(() => groupByDay(newest.pages.value?.items ?? []))

function sortBy(event: Event) {
  const chosen = (event.target as HTMLSelectElement).value as PlaySorting
  search.value = { ...search.value, sorting: chosen }
}

function dayTitle(date: string) {
  const recent = recentDay(date)
  return recent ? text.history.days[recent] : formatDay(date)
}

// After going back the list is usually there at once. If it had to load, the scrolling waits for it.
watch(() => pages.value?.loading === false, restoreScroll, { flush: 'post', once: true })
</script>

<template>
  <LiveContent :list="games">
    <LiveContent v-if="currentSession" :list="players">
      <div class="stack">
        <PlaySearchField v-model="search" :fixed-player="playerId">
          <!-- Sorted by score the list is live. -->
          <button
            v-if="sorting === 'newest'"
            type="button"
            class="quiet refresh"
            :aria-label="text.history.refresh"
            :title="text.history.refresh"
            @click="newest.reload"
          >
            <span aria-hidden="true">↻</span>
          </button>
        </PlaySearchField>
        <div class="tools">
          <TimeFilter v-model="range" />
          <select v-if="hasPoints" :value="sorting" :aria-label="text.history.sorting" @change="sortBy">
            <option v-for="(label, key) in text.history.sortings" :key="key" :value="key">
              {{ label }}
            </option>
          </select>
        </div>
      </div>

      <div v-if="pages" class="stack">
        <template v-if="sorting === 'newest'">
          <section v-for="{ date, plays } in days" :key="date">
            <h2>{{ dayTitle(date) }}</h2>
            <ul class="list">
              <li v-for="play in plays" :key="play.id">
                <PlayRow :play :session-id="currentSession.id" />
              </li>
            </ul>
          </section>
        </template>
        <ul v-else-if="scored.pages.value.items.length" class="list">
          <li v-for="item in scored.pages.value.items" :key="item.play.id">
            <PlayRow :play="item.play" :session-id="currentSession.id" :scored="item" />
          </li>
        </ul>

        <template v-if="pages.error">
          <p class="error" role="alert">{{ pages.error }}</p>
          <button v-if="sorting === 'newest'" type="button" class="quiet retry" @click="newest.loadMore">
            {{ text.history.retry }}
          </button>
        </template>
        <template v-else>
          <SkeletonRows v-if="pages.loading" :count="pages.items.length ? 2 : 8" />
          <EmptyState
            v-else-if="!pages.items.length && !pages.more"
            :title="hasFilters(search) ? text.history.noneFound : text.history.empty"
            :text="hasFilters(search) ? text.history.noneFoundText : undefined"
          >
            <button v-if="hasFilters(search)" type="button" class="quiet" @click="search = EMPTY_SEARCH">
              {{ text.history.clearFilters }}
            </button>
          </EmptyState>
          <!-- Stays while loading, so it keeps the focus. -->
          <LoadMore
            v-if="pages.more && (pages.items.length || !pages.loading)"
            :label="pages.paused ? text.history.searchOn : text.history.more"
            :count="pages.items.length"
            :busy="pages.loading"
            :manual="pages.paused"
            @more="source.loadMore"
          />
        </template>
      </div>
    </LiveContent>
  </LiveContent>
</template>

<style scoped>
.tools {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.tools select {
  flex: 1 1 9rem;
  width: auto;
  min-width: 0;
  max-width: 14rem;
  min-height: 2.75rem;
}

.refresh {
  flex: none;
  width: 2.75rem;
  padding: 0;
  font-size: 1.25rem;
}

.retry {
  justify-self: start;
}
</style>
