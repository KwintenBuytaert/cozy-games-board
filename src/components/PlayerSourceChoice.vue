<script setup lang="ts">
import { text } from '../text'

// Whether to use a player that exists, or to make a new one.
const source = defineModel<'existing' | 'new'>({ required: true })
</script>

<template>
  <div class="choice">
    <button
      v-for="option in ['existing', 'new'] as const"
      :key="option"
      type="button"
      class="quiet"
      :aria-pressed="source === option"
      @click="source = option"
    >
      {{ text.players[option] }}
    </button>
  </div>
</template>

<style scoped>
.choice {
  display: grid;
  grid-template-columns: auto auto; /* leaves room for the check mark on a phone */
  gap: 0.5rem;
}

button {
  padding-inline: 0.25rem;
  font-size: 0.875rem;
}
</style>
