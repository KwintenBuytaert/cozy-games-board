<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import type { Player } from '../data/types'
import { matchesSearch } from '../search'
import { text } from '../text'
import AddPlayerDialog from './AddPlayerDialog.vue'
import Avatar from './Avatar.vue'

// Choose players by tapping them. The model holds their IDs, in the order in which they were chosen.
// It can hold a new player that isn't in `players` yet. For unsaved changes, read `dirty` through a
// template ref: it is about the form for a new player, not about the choice.
const props = defineProps<{
  players: Player[] // who can be chosen, in the order to show them
  empty?: string // what to say if there is nobody to choose
  others?: Player[] // who can be added to the list, next to someone new
  addTitle?: string // of the dialog to add one of them
}>()
const selected = defineModel<string[]>({ required: true })

const query = ref('')
const shown = computed(() => {
  const chosen = selected.value.flatMap((id) => props.players.find((player) => player.id === id) ?? [])
  const others = props.players.filter(({ id }) => !selected.value.includes(id))
  return [...chosen, ...others].filter(({ name }) => matchesSearch(name, query.value))
})

async function toggle(id: string, event: MouseEvent) {
  const row = event.currentTarget as HTMLElement
  const withKeyboard = event.detail === 0
  if (selected.value.includes(id)) selected.value = selected.value.filter((other) => other !== id)
  else add(id)
  await nextTick()
  // Moving a row takes away its focus. After a tap, stay where the next name is.
  row.focus({ preventScroll: !withKeyboard })
}

/** Also clears the search, ready for the next name. */
function add(id: string) {
  query.value = ''
  selected.value = [...selected.value, id]
}

const dialog = useTemplateRef('dialog')
defineExpose({ dirty: computed(() => !!dialog.value?.dirty) })
</script>

<template>
  <div class="stack">
    <div class="top">
      <input
        v-model="query"
        type="search"
        :placeholder="text.players.search"
        :aria-label="text.players.search"
      />
      <button type="button" class="quiet" aria-haspopup="dialog" @click="dialog?.open()">
        {{ others?.length ? text.playerChoice.add : text.players.new }}
      </button>
    </div>
    <p class="small" role="status">{{ text.playerChoice.chosen(selected.length) }}</p>
    <TransitionGroup v-if="shown.length" tag="ul" name="reorder" class="list columns">
      <li v-for="player in shown" :key="player.id">
        <button
          type="button"
          class="row"
          :aria-pressed="selected.includes(player.id)"
          @click="toggle(player.id, $event)"
        >
          <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
          <span class="grow">{{ player.name }}</span>
        </button>
      </li>
    </TransitionGroup>
    <p v-else class="muted" role="status">
      {{ players.length ? text.common.noResults(query) : (empty ?? text.playerChoice.empty) }}
    </p>

    <AddPlayerDialog
      ref="dialog"
      :title="(others?.length && addTitle) || text.players.new"
      :others
      @added="add"
    />
  </div>
</template>

<style scoped>
.top {
  display: flex;
  gap: 0.5rem;
}

.top input {
  flex: 1;
  min-width: 0;
}

.top button {
  flex: none;
  padding-inline: 0.75rem;
}

.reorder-move {
  transition: transform 200ms ease;
}
</style>
