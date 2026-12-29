<script setup lang="ts">
import { computed } from 'vue'
import { playerById } from '../data/players'
import Avatar from './Avatar.vue'

// The pictures of the first players, overlapping. Screen readers skip them, so show or say the names.
const props = defineProps<{ playerIds: string[]; max: number }>()

const shown = computed(() =>
  props.playerIds.slice(0, props.max).flatMap((id) => playerById(id) ?? []),
)
</script>

<template>
  <span class="avatars">
    <Avatar
      v-for="player in shown"
      :id="player.id"
      :key="player.id"
      kind="player"
      :name="player.name"
      :thumbnail="player.thumbnail"
      size="s"
    />
  </span>
</template>

<style scoped>
.avatars {
  display: flex;
  flex: none;
  align-items: center;
}

.avatars > * + * {
  margin-left: -1rem;
  box-shadow: 0 0 0 2px var(--bg);
}
</style>
