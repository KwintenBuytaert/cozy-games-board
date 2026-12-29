<script setup lang="ts">
import { text } from '../text'
import Crown from './Crown.vue'

// The place of someone in a result: "1e" with a crown, "2e", … Without a place it keeps the width.
defineProps<{ place?: number }>()
</script>

<template>
  <span :class="['place', { first: place === 1 }]">
    <Crown v-if="place === 1" />
    {{ place ? text.plays.place(place) : '' }}
  </span>
</template>

<style scoped>
.place {
  display: grid;
  flex: none;
  justify-items: center;
  width: 1.75rem;
  color: var(--muted);
  font-size: 0.9375rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.first {
  color: var(--accent);
  font-weight: 700;
}
</style>
