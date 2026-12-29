<script setup lang="ts">
import { formatScore } from '../plays'
import type { Side } from '../scoring'
import PlaceLabel from './PlaceLabel.vue'
import SideLabel from './SideLabel.vue'

// The result of a play that wasn't cooperative: every side with its place and points.
defineProps<{
  sides: Side[]
  linked?: boolean // the players link to their profile
}>()
</script>

<template>
  <ol>
    <li v-for="side in sides" :key="side.playerIds.join()">
      <PlaceLabel :place="side.position" />
      <SideLabel :player-ids="side.playerIds" :linked />
      <span v-if="side.score !== null" class="score">{{ formatScore(side.score) }}</span>
    </li>
  </ol>
</template>

<style scoped>
ol {
  margin: 0;
  padding: 0;
  list-style: none;
}

li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.5rem;
}

.score {
  flex: none;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
