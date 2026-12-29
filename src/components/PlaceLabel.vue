<script setup lang="ts">
import { text } from '../text'

// The place of someone in a result: "1e" with a crown, "2e", … Without a place it keeps the width.
defineProps<{ place?: number }>()
</script>

<template>
  <span :class="['place', { first: place === 1 }]">
    <svg v-if="place === 1" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 18h16l1.5-10-5.5 4-4-7-4 7-5.5-4z" />
    </svg>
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

svg {
  width: 1.125rem;
  height: 1.125rem;
  fill: none;
  stroke: currentcolor;
  stroke-linejoin: round;
  stroke-width: 2;
}
</style>
