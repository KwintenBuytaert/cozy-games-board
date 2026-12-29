<script setup lang="ts">
import { toastMessage } from '../toast'
</script>

<template>
  <!-- Always on the page: screen readers only announce changes inside an existing region. -->
  <div class="region" aria-live="polite">
    <p v-if="toastMessage" :key="toastMessage" class="toast">{{ toastMessage }}</p>
  </div>
</template>

<style scoped>
.region {
  position: fixed;
  z-index: 2;
  inset: auto 1.25rem calc(var(--bottom-bar) + 1rem);
  display: grid;
  justify-items: center;
  pointer-events: none;
}

.toast {
  max-width: 100%;
  padding: 0.75rem 1.25rem;
  border-radius: var(--radius-s);
  background: var(--text);
  color: var(--bg);
  box-shadow: var(--shadow);
  overflow-wrap: anywhere;
  animation: appear 150ms ease-out;
}
</style>
