<script setup lang="ts">
import { computed, useId } from 'vue'
import { text } from '../text'
import Meeple from './Meeple.vue'

// From 1 to 5: the heavier the game, the more meeples. Each one stands above its stop on the slider.
const complexity = defineModel<number>({ required: true })

const id = useId()
const LEVELS = text.games.complexities.length
const name = computed(() => text.games.complexities[complexity.value - 1])
</script>

<template>
  <div>
    <div class="top">
      <label :for="id">{{ text.games.complexity }}</label>
      <output :for="id">{{ name }}</output>
    </div>
    <div class="meeples">
      <Meeple v-for="level in LEVELS" :key="level" :class="{ on: level <= complexity }" />
    </div>
    <input
      :id
      v-model.number="complexity"
      type="range"
      min="1"
      :max="LEVELS"
      step="1"
      :aria-valuetext="name"
    />
  </div>
</template>

<style scoped>
.top,
.meeples {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
}

.top {
  font-weight: 600;
}

output {
  font-weight: 400;
}

.meeples {
  margin-top: 0.375rem;
}

svg {
  --meeple: var(--accent);
  width: 1.75rem;
  height: 1.75rem;
  transition:
    opacity 150ms,
    scale 150ms;
}

svg:not(.on) {
  opacity: 0.15;
  scale: 0.75;
}

/* Narrower, so the middle of its handle ends below the middle of the outer meeples. */
input {
  display: block;
  width: calc(100% - 0.75rem);
  height: 2rem;
  margin: 0.375rem 0.375rem 0;
}
</style>
