<script setup lang="ts">
import type { Session } from '../data/types'
import { formatPeriod } from '../format'

// The name and dates of a session, as the wide part of a .row.
defineProps<{ session: Session }>()
</script>

<template>
  <span class="grow">
    <span class="name">{{ session.name }}</span>
    <span class="small">{{ formatPeriod(session.startDate, session.endDate) }}</span>
  </span>
</template>

<style scoped>
.grow {
  display: grid;
  line-height: 1.35;
}

.name {
  font-weight: 600;
}

@media (min-width: 48rem) {
  .grow {
    /* A fixed first column, so the dates line up whatever else is in the row. */
    grid-template-columns: minmax(0, 18rem) minmax(0, 1fr);
    align-items: center;
    column-gap: 0.75rem;
  }
}
</style>
