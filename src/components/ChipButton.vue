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
  <button type="button" class="quiet">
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
  border-radius: var(--radius-full);
  font-weight: 400;
  overflow-wrap: anywhere;
  text-align: start;
}
</style>
