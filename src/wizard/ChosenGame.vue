<script setup lang="ts">
import { computed } from 'vue'
import Avatar from '../components/Avatar.vue'
import { gameById } from '../data/games'

// The game that this play is about, with its picture.
const props = defineProps<{ gameId: string }>()

const game = computed(() => gameById(props.gameId))
</script>

<template>
  <span v-if="game" class="chosen">
    <Avatar kind="game" :id="game.id" :name="game.name" :thumbnail="game.thumbnail" size="s" />
    <span>{{ game.name }}</span>
  </span>
</template>

<style scoped>
.chosen {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  overflow-wrap: anywhere;
}
</style>
