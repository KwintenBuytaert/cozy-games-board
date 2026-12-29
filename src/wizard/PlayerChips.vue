<script setup lang="ts">
import { computed } from 'vue'
import ChipButton from '../components/ChipButton.vue'
import { playerById } from '../data/players'

// Small buttons to pick one player at a time. Pressing the picked one again picks nobody.
const props = defineProps<{ playerIds: string[] }>()
const picked = defineModel<string>({ required: true })

const shown = computed(() => props.playerIds.flatMap((id) => playerById(id) ?? []))
</script>

<template>
  <div class="chips">
    <ChipButton
      v-for="{ id, name, thumbnail } in shown"
      :id
      :key="id"
      kind="player"
      :name
      :thumbnail
      :aria-pressed="picked === id"
      @click="picked = picked === id ? '' : id"
    />
  </div>
</template>

<style scoped>
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
