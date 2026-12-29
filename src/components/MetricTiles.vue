<script setup lang="ts">
import { METRICS, showMetric, type Standing } from '../leaderboard'
import { text } from '../text'

// The figures of one player over all games, the same as on the leaderboard.
defineProps<{ standing: Standing }>()

const metrics = METRICS.filter(({ points }) => !points)
</script>

<template>
  <dl>
    <div v-for="metric in metrics" :key="metric.key">
      <dt class="small">{{ text.leaderboard.metrics[metric.key] }}</dt>
      <dd>{{ showMetric(metric, standing) }}</dd>
    </div>
  </dl>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem 0.5rem;
  margin: 0;
}

/* The label comes first for a screen reader, but goes below the number. */
div {
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-end;
}

dt {
  line-height: 1.25;
}

dd {
  margin: 0;
  font: 700 1.375rem/1.2 var(--font-title);
  font-variant-numeric: tabular-nums;
}

@media (min-width: 48rem) {
  dl {
    grid-template-columns: repeat(6, auto);
    justify-content: space-between;
  }
}
</style>
