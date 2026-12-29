<script setup lang="ts">
// Set `--meeple` on a parent to color it.
const front =
  'M34 33.500C35 24 39 15 50 15s15 9 16 18.500c8 2.500 17 7 23 12.500 3.500 3.500 3.500 8.500-1 10L75.500 59c-1.500.4-2 1.500-1.300 2.800C80 71 86.500 80 88 90c.3 2.500-1 4-3.500 4H65.500c-1.700 0-2.800-.6-3.600-2L51.800 78c-.9-1.400-2.700-1.400-3.600 0L38.100 92c-.8 1.400-1.900 2-3.600 2H15.500c-2.500 0-3.800-1.500-3.500-4 1.500-10 8-19 13.800-28.200.7-1.300.2-2.400-1.300-2.800L12 56c-4.500-1.500-4.500-6.500-1-10 6-5.500 15-10 23-12.500z'
</script>

<template>
  <svg viewBox="0 0 100 100" aria-hidden="true">
    <!-- The edge is the same outline, 8 units higher, plus the gaps in between. -->
    <g class="edge">
      <path :d="front" transform="translate(0 -8)" />
      <path d="M8.500 43.700h83v8h-83zM12 82h13v8H12zM75 82h13v8H75z" />
    </g>
    <path class="front" :d="front" />
  </svg>
</template>

<style scoped>
.edge {
  fill: color-mix(in srgb, var(--meeple) 55%, #ffffff);
}

.front {
  fill: var(--meeple);
}
</style>
