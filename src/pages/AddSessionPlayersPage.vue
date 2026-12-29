<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import PlayerToggleList from '../components/PlayerToggleList.vue'
import { players } from '../data/players'
import { errorMessage } from '../data/save'
import { addParticipants, followParticipants, inSession } from '../data/sessions'
import { beforeLeave, goBack, route } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const { id } = route.params
const detail = `/sessies/${id}`
const participants = followParticipants(() => id)

const present = computed(() => new Set(participants.items.map((participant) => participant.id)))
const candidates = computed(() => players.items.filter((player) => !present.value.has(player.id)))

const chosen = ref<string[]>([])
const saving = ref(false)
const error = ref('')

const list = useTemplateRef('list')
beforeLeave(() => !!chosen.value.length || !!list.value?.dirty)

async function add() {
  if (saving.value || !chosen.value.length) return
  const count = chosen.value.length
  saving.value = true
  error.value = ''
  try {
    await addParticipants(id, chosen.value)
    chosen.value = []
    showToast(text.sessions.added(count))
    goBack(detail)
  } catch (reason) {
    error.value = errorMessage(reason)
    // Some of them may be in it already.
    chosen.value = chosen.value.filter((playerId) => !present.value.has(playerId))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageHeader :title="text.sessions.addPlayers" :back="detail" />
  <p v-if="inSession(id) === false">{{ text.sessions.private }}</p>
  <LiveContent v-else :list="participants">
    <LiveContent :list="players">
      <PlayerToggleList
        ref="list"
        v-model="chosen"
        :players="candidates"
        :empty="text.sessions.everyoneIn"
      />
      <div class="bottom-action">
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button :aria-disabled="saving || !chosen.length" @click="add">
          {{ text.sessions.add(chosen.length) }}
        </button>
      </div>
    </LiveContent>
  </LiveContent>
</template>
