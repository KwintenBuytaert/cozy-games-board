<script setup lang="ts">
import LeaderboardTable from '../components/LeaderboardTable.vue'
import LiveContent from '../components/LiveContent.vue'
import { currentSession, participants } from '../data/sessions'
import { text } from '../text'
import { openWizard } from './draft'

// After saving. Finishing the wizard made its session the current one.
defineProps<{
  playerIds: string[] // who just played, to highlight
}>()

function another() {
  if (currentSession.value) openWizard(currentSession.value.id, { replace: true })
}

// Back to where the wizard was opened.
function done() {
  history.back()
}
</script>

<template>
  <p role="status">{{ text.wizard.saved }}</p>

  <LiveContent :list="participants">
    <LeaderboardTable :standings="participants.items" :highlight="playerIds" />
  </LiveContent>

  <div class="bottom-action">
    <button type="button" class="quiet" @click="another">{{ text.wizard.another }}</button>
    <button type="button" @click="done">{{ text.wizard.done }}</button>
  </div>
</template>

<style scoped>
.bottom-action {
  grid-template-columns: 1fr 1fr;
}
</style>
