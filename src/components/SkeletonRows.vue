<script setup lang="ts">
import { text } from '../text'

// Shows where rows will come while a list loads.
defineProps<{ count: number }>()
</script>

<template>
  <div role="status" :aria-label="text.common.loading">
    <ul class="list" aria-hidden="true">
      <li v-for="row in count" :key="row">
        <div class="row">
          <i class="picture" />
          <span class="grow"><i /><i /></span>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
i {
  display: block;
  width: 40%;
  height: 0.75rem;
  margin: 0.375rem 0;
  border-radius: var(--radius-full);
  background: var(--soft);
}

i + i {
  width: 65%;
}

.picture {
  flex: none;
  width: 2rem;
  height: 2rem;
  border-radius: 25%;
}

.list {
  animation: pulse 1s ease-in-out infinite alternate;
}

@keyframes pulse {
  to {
    opacity: 0.5;
  }
}
</style>
