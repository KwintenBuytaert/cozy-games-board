<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import { isTaken, linkPlayer } from '../data/members'
import { playerById, players, type PlayerInput } from '../data/players'
import { errorMessage } from '../data/save'
import type { Member, Player } from '../data/types'
import { similarity } from '../search'
import { text } from '../text'
import { showToast } from '../toast'
import Avatar from './Avatar.vue'
import LiveContent from './LiveContent.vue'
import ModalDialog from './ModalDialog.vue'
import PlayerForm from './PlayerForm.vue'
import PlayerSearch from './PlayerSearch.vue'
import PlayerSourceChoice from './PlayerSourceChoice.vue'

// "Wie is dit?": the admin links an account to a player. Someone who waits also gets access.
const dialog = useTemplateRef('dialog')
const member = ref<Member>()
const source = ref<'existing' | 'new'>('existing')
const chosenId = ref('')
const saving = ref(false)
const error = ref('')

const name = computed(() => member.value?.name || member.value?.email || '')
const chosen = computed(() => playerById(chosenId.value))

// The player from before access was revoked comes first, then similar names. Sorting keeps the order
// by name for the rest.
const free = computed(() => {
  const { id, name, playerId } = member.value!
  const rank = (player: Player) => (player.id === playerId ? Infinity : similarity(player.name, name))
  return players.items.filter((player) => !isTaken(player.id, id)).sort((a, b) => rank(b) - rank(a))
})

const waiting = computed(() => member.value?.role === 'pending')
const submitText = computed(() => {
  const player = source.value === 'existing' ? chosen.value?.name : undefined
  if (waiting.value) return player ? text.admin.approveAs(player) : text.admin.approve
  return player ? text.admin.linkTo(player) : text.admin.link
})

async function open(who: Member) {
  member.value = who
  source.value = 'existing'
  error.value = ''
  chosenId.value = who.playerId && !isTaken(who.playerId, who.id) ? who.playerId : ''
  await nextTick()
  dialog.value!.open()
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
    dialog.value?.close()
  } catch (reason) {
    error.value = errorMessage(reason)
  }
}

defineExpose({ open })
</script>

<template>
  <ModalDialog
    ref="dialog"
    :title="text.admin.who"
    :close-text="text.common.cancel"
    keep-open
    :busy="saving"
    @close="member = undefined"
  >
    <template v-if="member">
      <p class="who">
        {{ name }}
        <span v-if="member.name" class="small">{{ member.email }}</span>
      </p>

      <PlayerSourceChoice v-model="source" />

      <LiveContent v-if="source === 'existing'" :list="players">
        <p v-if="!free.length" class="muted">{{ text.admin.noFreePlayers }}</p>
        <form v-else @submit.prevent="linkChosen">
          <PlayerSearch v-slot="{ player }" :players="free">
            <label class="row">
              <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
              <span class="grow">{{ player.name }}</span>
              <input v-model="chosenId" type="radio" name="player" :value="player.id" />
            </label>
          </PlayerSearch>
          <p v-if="error" class="error" role="alert">{{ error }}</p>
          <button :aria-disabled="saving || !chosen">{{ submitText }}</button>
        </form>
      </LiveContent>
      <PlayerForm v-else :name="member.name" :submit="submitText" :save="link" @saved="dialog?.close()" />
    </template>
  </ModalDialog>
</template>

<style scoped>
form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
}

.who {
  line-height: 1.35;
  overflow-wrap: anywhere;
}

.who .small {
  display: block;
}
</style>
