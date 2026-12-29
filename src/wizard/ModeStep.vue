<script setup lang="ts">
import { computed, useId } from 'vue'
import { text } from '../text'
import StepFooter from './StepFooter.vue'
import TeamPicker from './TeamPicker.vue'
import { offeredModes, problemOf, unassignedPlayers, type Draft } from './steps'

const props = defineProps<{ draft: Draft }>()
const emit = defineEmits<{ next: [] }>()

const name = useId()
const problem = computed(() => problemOf(props.draft, 'speelwijze'))
const hint = computed(() => {
  switch (problem.value) {
    case 'no-mode':
      return text.wizard.chooseMode
    case 'needs-two-players':
      return text.wizard.needsTwo
    case 'unassigned':
      return text.wizard.toDivide(unassignedPlayers(props.draft).length)
    case 'empty-team':
      return text.wizard.emptyTeam
  }
})
</script>

<template>
  <ul class="list">
    <li v-for="mode in offeredModes(draft)" :key="mode">
      <label class="row">
        <input v-model="draft.mode" type="radio" :name :value="mode" />
        <span class="grow">{{ text.games.modeNames[mode] }}</span>
      </label>
    </li>
  </ul>
  <TeamPicker v-if="draft.mode === 'teams' && problem !== 'needs-two-players'" :draft />
  <StepFooter :hint :blocked="!!problem" @next="emit('next')" />
</template>
