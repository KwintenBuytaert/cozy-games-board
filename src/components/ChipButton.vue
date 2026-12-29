<script setup lang="ts">
import Avatar from './Avatar.vue'

// A small round button with a picture and a name. The slot comes after the name.
defineProps<{
  kind: 'player' | 'game'
  id: string
  name: string
  thumbnail: string
}>()
</script>

<template>
  <button type="button">
    <Avatar :kind :id :name :thumbnail size="s" />
    <span>{{ name }}</span>
    <slot />
  </button>
</template>

<style scoped>
button {
  gap: 0.5rem;
  max-width: 100%;
  padding: 0.25rem 0.875rem 0.25rem 0.375rem;
  border: 1px solid var(--line);
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--text);
  font-weight: 400;
  overflow-wrap: anywhere;
  text-align: start;
}

button[aria-pressed='true'] {
  border-color: var(--accent);
  box-shadow: inset 0 0 0 1px var(--accent);
  font-weight: 600;
}
</style>
