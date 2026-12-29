<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Player } from '../data/types'
import { matchesSearch } from '../search'
import { text } from '../text'

// Finds one player, in a dialog. The slot is the row of a player.
const props = defineProps<{ players: Player[] }>()

const query = ref('')
const found = computed(() => props.players.filter(({ name }) => matchesSearch(name, query.value)))
</script>

<template>
  <div class="stack">
    <input
      v-model="query"
      type="search"
      :placeholder="text.players.search"
      :aria-label="text.players.search"
      @keydown.enter.prevent
    />
    <div class="scroll">
      <ul v-if="found.length" class="list">
        <li v-for="player in found" :key="player.id"><slot :player /></li>
      </ul>
      <p v-else class="muted" role="status">{{ text.common.noResults(query) }}</p>
    </div>
  </div>
</template>

<style scoped>
/* A fixed height, so the dialog doesn't jump while searching. */
.scroll {
  height: clamp(9rem, 100dvh - 25rem, 20rem);
  padding: 0 0.5rem;
  overflow-y: auto;
}
</style>
