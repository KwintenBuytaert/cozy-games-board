<script setup lang="ts">
import { computed } from 'vue'
import { playerById, players } from '../data/players'
import {
  DEFAULT_SORTING,
  isDescending,
  metricByKey,
  METRICS,
  showMetric,
  sortPlayers,
  type MetricKey,
  type Sorting,
  type Standing,
} from '../leaderboard'
import { go } from '../router'
import { text } from '../text'
import Avatar from './Avatar.vue'
import LiveContent from './LiveContent.vue'

// Ranks players: a list with one metric on phones, a table with all of them from 48rem. The figures
// are those of the participants of a session, or come from `standingsOf()` for a single game.
const { standings, highlight = [] } = defineProps<{
  standings: Standing[]
  highlight?: string[] // player IDs
}>()

// Keeps the sorting itself when a page doesn't bind it.
const sorting = defineModel<Sorting>('sorting', { default: () => DEFAULT_SORTING })

const metrics = computed(() => {
  const hasPoints = standings.some(({ high }) => high !== undefined)
  return METRICS.filter(({ points }) => !points || hasPoints)
})
const sortable = computed(() => metrics.value.filter(({ best }) => best))
// Falls back when sorting by score is no longer possible.
const shown = computed(() =>
  sortable.value.some(({ key }) => key === sorting.value.metric) ? sorting.value : DEFAULT_SORTING,
)
const chosen = computed(() => metricByKey(shown.value.metric))
const record = metricByKey('record')

const rows = computed(() => {
  const named = standings.map((standing) => {
    const { name = text.leaderboard.unknownPlayer, thumbnail = '' } = playerById(standing.id) ?? {}
    return { ...standing, name, thumbnail, highlighted: highlight.includes(standing.id) }
  })
  return sortPlayers(named, shown.value)
})

const descending = computed(() => isDescending(shown.value))
const order = computed(() =>
  descending.value ? text.leaderboard.highToLow : text.leaderboard.lowToHigh,
)

function sortBy(metric: MetricKey) {
  sorting.value = { metric, reversed: false }
}

function reverse() {
  sorting.value = { ...shown.value, reversed: !shown.value.reversed }
}

function ariaSort(key: MetricKey) {
  if (key !== shown.value.metric) return undefined
  return descending.value ? 'descending' : 'ascending'
}

// The link in the row does the same, and also works with the keyboard or in a new tab.
function openRow(event: MouseEvent, id: string) {
  if (!(event.target as Element).closest('a')) go(`/spelers/${id}`)
}
</script>

<template>
  <LiveContent :list="players">
    <div class="phone stack">
      <div class="tools">
        <select
          :value="shown.metric"
          :aria-label="text.leaderboard.metric"
          @change="sortBy(($event.target as HTMLSelectElement).value as MetricKey)"
        >
          <option v-for="{ key } in sortable" :key="key" :value="key">
            {{ text.leaderboard.metrics[key] }}
          </option>
        </select>
        <button
          type="button"
          class="quiet"
          :aria-label="text.leaderboard.reverse(order)"
          @click="reverse"
        >
          {{ order }}
        </button>
      </div>
      <p v-if="shown.metric === 'averageRank'" class="small">
        {{ text.leaderboard.averageRankHint }}
      </p>
      <ul class="list">
        <li v-for="row in rows" :key="row.id" :class="{ highlighted: row.highlighted }">
          <a class="row" :href="`#/spelers/${row.id}`">
            <span class="place">{{ row.place ?? '–' }}</span>
            <Avatar kind="player" :id="row.id" :name="row.name" :thumbnail="row.thumbnail" size="s" />
            <span class="grow">
              <component :is="row.highlighted ? 'strong' : 'span'" class="name">{{ row.name }}</component>
              <span class="small">
                <template v-if="row.plays">
                  <span
                    role="img"
                    :aria-label="`${text.leaderboard.metrics.record}: ${showMetric(record, row)}`"
                    >{{ showMetric(record, row) }}</span
                  >
                  · {{ text.leaderboard.playCount(row.plays) }}
                </template>
                <template v-else>{{ text.leaderboard.noPlays }}</template>
              </span>
            </span>
            <span
              class="value"
              role="img"
              :aria-label="`${text.leaderboard.metrics[chosen.key]}: ${showMetric(chosen, row)}`"
              >{{ showMetric(chosen, row) }}</span
            >
          </a>
        </li>
      </ul>
    </div>

    <div class="wide stack">
      <table>
        <thead>
          <tr>
            <th scope="col" :aria-label="text.leaderboard.place">#</th>
            <th scope="col" class="who">{{ text.leaderboard.player }}</th>
            <th v-for="{ key, best } in metrics" :key="key" scope="col" :aria-sort="ariaSort(key)">
              <button
                v-if="best"
                type="button"
                class="quiet"
                @click="key === shown.metric ? reverse() : sortBy(key)"
              >
                <span>
                  {{ text.leaderboard.metrics[key] }}
                  <span v-if="key === shown.metric" aria-hidden="true">{{ descending ? '▾' : '▴' }}</span>
                </span>
              </button>
              <template v-else>{{ text.leaderboard.metrics[key] }}</template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in rows"
            :key="row.id"
            :class="{ highlighted: row.highlighted }"
            @click="openRow($event, row.id)"
          >
            <td>{{ row.place ?? '–' }}</td>
            <th scope="row" class="who">
              <a :href="`#/spelers/${row.id}`">
                <Avatar kind="player" :id="row.id" :name="row.name" :thumbnail="row.thumbnail" size="s" />
                <component :is="row.highlighted ? 'strong' : 'span'" class="grow">{{ row.name }}</component>
              </a>
            </th>
            <td v-for="metric in metrics" :key="metric.key" :class="{ chosen: metric === chosen }">
              {{ showMetric(metric, row) }}
            </td>
          </tr>
        </tbody>
      </table>
      <p class="small">{{ text.leaderboard.averageRankHint }}</p>
    </div>
  </LiveContent>
</template>

<style scoped>
@media (min-width: 48rem) {
  .phone {
    display: none;
  }
}

@media (max-width: 47.99rem) {
  .wide {
    display: none;
  }
}

.tools {
  display: flex;
  gap: 0.5rem;
}

.tools select {
  flex: 1;
  min-width: 0;
}

.tools button {
  flex: none;
  min-width: 7rem; /* the same for both orders */
}

.place,
.value,
td {
  font-variant-numeric: tabular-nums;
}

.place {
  flex: none;
  min-width: 1.25rem;
  color: var(--muted);
  text-align: center;
}

.row .grow {
  display: grid;
  line-height: 1.35;
}

strong {
  font-weight: 700;
}

.value {
  flex: none;
  font: 700 1.375rem/1 var(--font-title);
}

/* A bar at the start of the row, next to the bold name: visible without telling colors apart. */
li.highlighted .row,
tr.highlighted > :first-child {
  box-shadow: inset 3px 0 var(--accent);
}

table {
  width: calc(100% + 1rem);
  margin: 0 -0.5rem; /* as wide as a list */
  border-collapse: collapse;
}

th,
td {
  padding: 0.375rem 0.125rem;
  font-weight: 400;
  text-align: center;
}

thead th {
  height: 1px; /* lets the buttons fill the height of the row */
  color: var(--muted);
  font-size: 0.8125rem;
  line-height: 1.25;
}

thead button {
  width: 100%;
  height: 100%;
  padding: 0.375rem 0.25rem;
  font-weight: 600;
}

thead [aria-sort] button {
  box-shadow: inset 0 0 0 2px var(--accent);
}

tbody tr {
  border-top: 1px solid var(--line);
  cursor: pointer;
}

tbody tr:first-child {
  border-top: 0;
}

tbody tr:hover {
  background: var(--soft);
}

th:first-child,
td:first-child {
  min-width: 2rem;
}

.who {
  width: 30%;
  text-align: start;
}

.who a {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-height: 2.75rem;
  color: var(--text);
  text-decoration: none;
}

.chosen {
  font-weight: 700;
}
</style>
