<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import type { Player } from '../data/types'
import { matchesSearch } from '../search'
import { text } from '../text'
import Avatar from './Avatar.vue'
import PlayerForm from './PlayerForm.vue'

// Choose players by tapping them. The model holds their IDs, in the order in which they were chosen.
// It can hold a new player that isn't in `players` yet. For unsaved changes, read `dirty` through a
// template ref: it is about the form for a new player, not about the choice.
const props = defineProps<{
  players: Player[] // who can be chosen, in the order to show them
  empty?: string // what to say if there is nobody to choose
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
  selected.value = selected.value.includes(id)
    ? selected.value.filter((other) => other !== id)
    : [...selected.value, id]
  await nextTick()
  // Moving a row takes away its focus. After a tap, stay where the next name is.
  row.focus({ preventScroll: !withKeyboard })
}

// "Nieuwe speler"
const dialog = useTemplateRef('dialog')
const form = useTemplateRef('form')
const titleId = useId()
const formOpen = ref(false)
const formNumber = ref(0) // each time an empty form

const dirty = computed(() => formOpen.value && !!form.value?.dirty)
defineExpose({ dirty })

async function openForm() {
  formNumber.value++
  formOpen.value = true
  await nextTick()
  dialog.value!.showModal()
}

function added(id: string) {
  query.value = ''
  selected.value = [...selected.value, id]
  dialog.value!.close()
}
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
      <button type="button" class="quiet" aria-haspopup="dialog" @click="openForm">
        {{ text.players.new }}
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
          <span v-if="selected.includes(player.id)" class="check" aria-hidden="true">✓</span>
        </button>
      </li>
    </TransitionGroup>
    <p v-else class="muted" role="status">
      {{ players.length ? text.common.noResults(query) : (empty ?? text.playerChoice.empty) }}
    </p>

    <dialog ref="dialog" :aria-labelledby="titleId" @close="formOpen = false">
      <div class="new">
        <div class="title">
          <h2 :id="titleId">{{ text.players.new }}</h2>
          <button type="button" class="quiet" @click="dialog?.close()">
            {{ text.common.cancel }}
          </button>
        </div>
        <!-- Stays after closing, so a player that was still being saved gets selected too. -->
        <PlayerForm v-if="formNumber" ref="form" :key="formNumber" @saved="added" />
      </div>
    </dialog>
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

/* A border inside the row, so nothing moves or grows. */
.row[aria-pressed='true'] {
  border-radius: var(--radius-s);
  box-shadow: inset 0 0 0 2px var(--selected);
}

.check {
  padding-right: 0.25rem;
  color: var(--selected);
  font-weight: 700;
}

.reorder-move {
  transition: transform 200ms ease;
}

.new {
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
}

.title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

h2 {
  color: var(--text);
  font-size: 1.25rem;
}
</style>
