<script setup lang="ts">
import { computed } from 'vue'
import Avatar from '../components/Avatar.vue'
import { playerById } from '../data/players'

// Small buttons to pick one player at a time. Pressing the picked one again picks nobody.
const props = defineProps<{ playerIds: string[] }>()
const picked = defineModel<string>({ required: true })

const shown = computed(() => props.playerIds.flatMap((id) => playerById(id) ?? []))
</script>

<template>
  <div class="chips">
    <button
      v-for="{ id, name, thumbnail } in shown"
      :key="id"
      type="button"
      :aria-pressed="picked === id"
      @click="picked = picked === id ? '' : id"
    >
      <Avatar kind="player" :id :name :thumbnail size="s" />
      <span>{{ name }}</span>
    </button>
  </div>
</template>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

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
