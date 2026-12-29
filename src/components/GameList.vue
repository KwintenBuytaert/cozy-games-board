<script setup lang="ts">
import { computed, ref } from 'vue'
import { games } from '../data/games'
import type { Game } from '../data/types'
import { matchesSearch } from '../search'
import { text } from '../text'
import Avatar from './Avatar.vue'
import EmptyState from './EmptyState.vue'
import LiveContent from './LiveContent.vue'
import Meeple from './Meeple.vue'

// All games, to search and choose from. Rows are buttons that emit `choose`, or links with `link`.
defineProps<{
  link?: (game: Game) => string // the path of a page, such as '/spellen/12'
}>()
const emit = defineEmits<{ choose: [game: Game] }>()

const query = ref('')
const descending = ref(false)

const order = computed(() => (descending.value ? text.games.descending : text.games.ascending))
const found = computed(() => {
  const list = games.items.filter(({ name }) => matchesSearch(name, query.value))
  return descending.value ? list.reverse() : list
})
</script>

<template>
  <LiveContent :list="games">
    <EmptyState v-if="!games.items.length" :title="text.games.empty" />
    <div v-else class="stack">
      <div class="tools">
        <input
          v-model="query"
          type="search"
          :placeholder="text.games.search"
          :aria-label="text.games.search"
        />
        <button
          type="button"
          class="quiet"
          :aria-label="text.common.reverse(order)"
          @click="descending = !descending"
        >
          {{ order }}
        </button>
      </div>
      <ul v-if="found.length" class="list">
        <li v-for="game in found" :key="game.id">
          <component
            :is="link ? 'a' : 'button'"
            class="row"
            :href="link && `#${link(game)}`"
            :type="link ? undefined : 'button'"
            @click="link || emit('choose', game)"
          >
            <Avatar kind="game" :id="game.id" :name="game.name" :thumbnail="game.thumbnail" size="s" />
            <span class="grow">{{ game.name }}</span>
            <span
              class="small players"
              role="img"
              :aria-label="text.games.players(game.minPlayers, game.maxPlayers)"
            >
              <Meeple />{{ text.games.range(game.minPlayers, game.maxPlayers) }}
            </span>
            <span
              class="small complexity"
              role="img"
              :aria-label="`${text.games.complexity}: ${text.games.complexities[game.complexity - 1]}`"
            >
              <span class="dots">
                <i v-for="level in 5" :key="level" :class="{ on: level <= game.complexity }" />
              </span>
              <span class="word">{{ text.games.complexities[game.complexity - 1] }}</span>
            </span>
          </component>
        </li>
      </ul>
      <p v-else class="muted" role="status">{{ text.common.noResults(query) }}</p>
    </div>
  </LiveContent>
</template>

<style scoped>
.tools {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.tools input {
  flex: 1;
  min-width: 0;
}

.tools button {
  flex: none;
  min-width: 4rem;
}

/* The browser skips rows outside the screen, so a long list stays smooth. */
li {
  content-visibility: auto;
  contain-intrinsic-height: auto 3rem;
}

.players,
.complexity,
.dots {
  display: flex;
  flex: none;
  align-items: center;
}

/* Fixed widths, so that these line up between rows. */
.players {
  --meeple: var(--muted);
  gap: 0.25rem;
  min-width: 3.5rem;
  font-variant-numeric: tabular-nums;
}

.players svg {
  flex: none;
  width: 1rem;
  height: 1rem;
}

.complexity {
  gap: 0.5rem;
}

.dots {
  gap: 0.1875rem;
}

.dots i {
  width: 0.4375rem;
  height: 0.4375rem;
  border: 1px solid var(--muted);
  border-radius: 50%;
}

.dots .on {
  background: var(--muted);
}

.word {
  width: 5rem;
}

@media (max-width: 47.99rem) {
  .row {
    gap: 0.625rem;
  }

  .word {
    display: none;
  }
}
</style>
