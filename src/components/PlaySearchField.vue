<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { gameById, games } from '../data/games'
import { playerById, players } from '../data/players'
import { participantById } from '../data/sessions'
import type { PlaySearch } from '../play-history'
import { matchesSearch } from '../search'
import { text } from '../text'
import Avatar from './Avatar.vue'
import ChipButton from './ChipButton.vue'

// Suggests games and players of this session while typing. A choice becomes a chip that can be removed:
// one game and any number of players.
const { fixedPlayer = '' } = defineProps<{ fixedPlayer?: string }>()
const search = defineModel<PlaySearch>({ required: true })

const MAX_SUGGESTIONS = 5 // of each kind

interface Choice {
  kind: 'game' | 'player'
  id: string
  name: string
  thumbnail: string
}

const field = useTemplateRef('field')
const typed = ref('')

const suggestions = computed<Choice[]>(() => {
  if (!typed.value.trim()) return []
  const { gameId, playerIds } = search.value
  const chosen = [gameId, fixedPlayer, ...playerIds]
  const find = (kind: Choice['kind'], items: Omit<Choice, 'kind'>[]) =>
    items
      .filter(({ id, name }) => !chosen.includes(id) && matchesSearch(name, typed.value))
      .slice(0, MAX_SUGGESTIONS)
      .map(({ id, name, thumbnail }) => ({ kind, id, name, thumbnail }))
  const inSession = players.items.filter(({ id }) => participantById(id))
  return [...find('game', games.items), ...find('player', inSession)]
})

const chips = computed<Choice[]>(() => {
  const { gameId, playerIds } = search.value
  const { name = text.history.unknownGame, thumbnail = '' } = gameById(gameId) ?? {}
  const chosenPlayers = playerIds.map((id): Choice => {
    const { name = text.players.unknown, thumbnail = '' } = playerById(id) ?? {}
    return { kind: 'player', id, name, thumbnail }
  })
  return gameId ? [{ kind: 'game', id: gameId, name, thumbnail }, ...chosenPlayers] : chosenPlayers
})

function choose({ kind, id }: Choice) {
  typed.value = ''
  search.value =
    kind === 'game'
      ? { ...search.value, gameId: id }
      : { ...search.value, playerIds: [...search.value.playerIds, id] }
  field.value!.focus()
}

async function remove({ kind, id }: Choice) {
  search.value =
    kind === 'game'
      ? { ...search.value, gameId: '', sorting: 'newest' }
      : { ...search.value, playerIds: search.value.playerIds.filter((other) => other !== id) }
  await nextTick()
  // The chip had the focus. Not on a touch screen: that would open the keyboard.
  if (matchMedia('(pointer: fine)').matches) field.value?.focus()
}
</script>

<template>
  <form role="search" @submit.prevent="suggestions.length && choose(suggestions[0])">
    <input
      ref="field"
      v-model="typed"
      type="search"
      autocomplete="off"
      enterkeyhint="search"
      :placeholder="text.history.search"
      :aria-label="text.history.search"
      @keydown.esc="typed = ''"
    />
    <!-- For a button next to the field. -->
    <slot />
    <div v-if="typed.trim()" class="suggestions">
      <ul v-if="suggestions.length" class="list">
        <li v-for="choice in suggestions" :key="`${choice.kind} ${choice.id}`">
          <button type="button" class="row" @click="choose(choice)">
            <Avatar :kind="choice.kind" :id="choice.id" :name="choice.name" :thumbnail="choice.thumbnail" size="s" />
            <span class="grow">{{ choice.name }}</span>
            <span class="small">
              {{ choice.kind === 'game' ? text.history.game : text.leaderboard.player }}
            </span>
          </button>
        </li>
      </ul>
      <p v-else class="muted" role="status">{{ text.common.noResults(typed) }}</p>
    </div>
  </form>
  <div v-if="chips.length" class="chips">
    <ChipButton
      v-for="chip in chips"
      :id="chip.id"
      :key="`${chip.kind} ${chip.id}`"
      :kind="chip.kind"
      :name="chip.name"
      :thumbnail="chip.thumbnail"
      :aria-label="text.history.removeFilter(chip.name)"
      @click="remove(chip)"
    >
      <span aria-hidden="true">✕</span>
    </ChipButton>
  </div>
</template>

<style scoped>
form {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

input {
  flex: 1;
  min-width: 0;
}

/* Over the list, so nothing moves while typing. */
.suggestions {
  position: absolute;
  z-index: 2;
  inset: calc(100% + 0.25rem) 0 auto;
  max-height: 24rem;
  padding: 0.5rem 1rem;
  overflow-y: auto;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
  background: var(--surface);
  box-shadow: var(--shadow);
}

.suggestions li:last-child {
  border-bottom: 0;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
