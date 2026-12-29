<script setup lang="ts">
import { computed, useId, useTemplateRef } from 'vue'
import PlaceLabel from '../components/PlaceLabel.vue'
import SideLabel from '../components/SideLabel.vue'
import SortableList from '../components/SortableList.vue'
import { namesOf } from '../data/players'
import { rankSides } from '../scoring'
import { text } from '../text'
import PointsEntry from './PointsEntry.vue'
import StepFooter from './StepFooter.vue'
import { confirmOrder, reorderSides, sidesOf, type Draft } from './steps'

const props = defineProps<{ draft: Draft }>()
const emit = defineEmits<{ next: [] }>()

const screen = computed(() => {
  if (props.draft.mode === 'coop') return 'coop'
  return props.draft.scoring === 'order' ? 'order' : 'points'
})
const sides = computed({
  get: () => sidesOf(props.draft),
  set: (order) => reorderSides(props.draft, order),
})
const places = computed(() => rankSides(sides.value, 'order').map(({ position }) => position))
const scoresLeft = computed(() => sides.value.filter(({ score }) => score === null).length)

const hint = computed(() => {
  switch (screen.value) {
    case 'coop':
      return props.draft.won === null ? text.wizard.chooseOutcome : ''
    case 'order':
      return text.wizard.orderHint
    case 'points':
      // Never empty: the button would move just when someone wants to press it.
      return scoresLeft.value ? text.wizard.scoresLeft(scoresLeft.value) : text.wizard.scoresDone
  }
})

const name = useId()
const points = useTemplateRef('points')
const footer = useTemplateRef('footer')

function setScore(key: string, score: number | null) {
  const side = sides.value.find((other) => other.key === key)
  if (side) side.score = score
}

function next() {
  if (points.value && !points.value.next()) return
  if (screen.value === 'order') confirmOrder(props.draft)
  emit('next')
}
</script>

<template>
  <ul v-if="screen === 'coop'" class="list">
    <li v-for="won in [true, false]" :key="String(won)">
      <label class="row">
        <input v-model="draft.won" type="radio" :name :value="won" />
        <span class="grow">{{ won ? text.plays.won : text.plays.lost }}</span>
      </label>
    </li>
  </ul>
  <SortableList
    v-else-if="screen === 'order'"
    v-model="sides"
    :item-key="(side) => side.key"
    :item-name="(side) => namesOf(side.playerIds)"
  >
    <template #default="{ item, index }">
      <PlaceLabel :place="places[index]" />
      <SideLabel :player-ids="item.playerIds" />
    </template>
  </SortableList>
  <PointsEntry
    v-else
    ref="points"
    :sides
    :scoring="draft.scoring"
    @score="setScore"
    @complete="footer?.focus()"
  />
  <StepFooter
    ref="footer"
    :hint
    :blocked="screen === 'coop' && draft.won === null"
    @next="next"
  />
</template>
