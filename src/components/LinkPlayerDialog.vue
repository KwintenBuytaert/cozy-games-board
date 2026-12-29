<script setup lang="ts">
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import { isTaken, linkPlayer } from '../data/members'
import { playerById, players, type PlayerInput } from '../data/players'
import { errorMessage } from '../data/save'
import type { Member } from '../data/types'
import { matchesSearch, similarity } from '../search'
import { text } from '../text'
import { showToast } from '../toast'
import Avatar from './Avatar.vue'
import LiveContent from './LiveContent.vue'
import PlayerForm from './PlayerForm.vue'

// "Wie is dit?": the admin links an account to a player. Someone who waits also gets access.
const dialog = useTemplateRef('dialog')
const titleId = useId()
const member = ref<Member>()
const mode = ref<'existing' | 'new'>('existing')
const query = ref('')
const chosenId = ref('')
const saving = ref(false)
const error = ref('')

const name = computed(() => member.value?.name || member.value?.email || '')
const chosen = computed(() => playerById(chosenId.value))

// Similar names first. Sorting keeps the order by name for the rest.
const free = computed(() => {
  const { id, name } = member.value!
  return players.items
    .filter((player) => !isTaken(player.id, id))
    .sort((a, b) => similarity(b.name, name) - similarity(a.name, name))
})
const found = computed(() => free.value.filter(({ name }) => matchesSearch(name, query.value)))

const waiting = computed(() => member.value?.role === 'pending')
const submitText = computed(() => {
  const player = mode.value === 'existing' ? chosen.value?.name : undefined
  if (waiting.value) return player ? text.admin.approveAs(player) : text.admin.approve
  return player ? text.admin.linkTo(player) : text.admin.link
})

async function open(who: Member) {
  member.value = who
  mode.value = 'existing'
  query.value = chosenId.value = error.value = ''
  await nextTick()
  dialog.value!.showModal()
}

function close() {
  if (!saving.value) dialog.value!.close()
}

async function link(playerId: string, newPlayer?: PlayerInput) {
  const message = waiting.value ? text.admin.approved(name.value) : text.admin.linked(name.value)
  saving.value = true
  try {
    await linkPlayer(member.value!, playerId, newPlayer)
    showToast(message)
  } finally {
    saving.value = false
  }
}

async function linkChosen() {
  if (saving.value || !chosen.value) return
  error.value = ''
  try {
    await link(chosen.value.id)
    close()
  } catch (reason) {
    error.value = errorMessage(reason)
  }
}

defineExpose({ open })
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    @cancel="saving && $event.preventDefault()"
    @close="member = undefined"
  >
    <div v-if="member" class="content">
      <div class="top">
        <h2 :id="titleId">{{ text.admin.who }}</h2>
        <button class="quiet" :aria-disabled="saving" @click="close">
          {{ text.common.cancel }}
        </button>
      </div>
      <p class="who">
        {{ name }}
        <span v-if="member.name" class="small">{{ member.email }}</span>
      </p>

      <div class="modes">
        <button class="quiet" :aria-pressed="mode === 'existing'" @click="mode = 'existing'">
          {{ text.admin.existing }}
        </button>
        <button class="quiet" :aria-pressed="mode === 'new'" @click="mode = 'new'">
          {{ text.admin.new }}
        </button>
      </div>

      <LiveContent v-if="mode === 'existing'" :list="players">
        <p v-if="!free.length" class="muted">{{ text.admin.noFreePlayers }}</p>
        <form v-else @submit.prevent="linkChosen">
          <input
            v-model="query"
            type="search"
            :placeholder="text.players.search"
            :aria-label="text.players.search"
            @keydown.enter.prevent
          />
          <div class="scroll">
            <ul v-if="found.length" class="list">
              <li v-for="player in found" :key="player.id">
                <label class="row">
                  <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
                  <span class="grow">{{ player.name }}</span>
                  <input v-model="chosenId" type="radio" name="player" :value="player.id" />
                </label>
              </li>
            </ul>
            <p v-else class="muted" role="status">{{ text.common.noResults(query) }}</p>
          </div>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button :aria-disabled="saving || !chosen">{{ submitText }}</button>
        </form>
      </LiveContent>
      <PlayerForm v-else :name="member.name" :submit="submitText" :save="link" @saved="close" />
    </div>
  </dialog>
</template>

<style scoped>
.content,
form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
}

.content {
  padding: 1.25rem;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.who {
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.who .small {
  display: block;
}

h2 {
  color: var(--text);
  font-size: 1.25rem;
}

.modes {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.modes button {
  padding-inline: 0.25rem;
  font-size: 0.875rem;
}

.modes [aria-pressed='true'] {
  box-shadow: inset 0 0 0 2px var(--accent);
}

/* A fixed height, so the dialog doesn't jump while searching. */
.scroll {
  height: clamp(9rem, 100dvh - 25rem, 20rem);
  padding: 0 0.5rem;
  overflow-y: auto;
}

[type='radio'] {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  margin: 0;
}
</style>
