<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Player } from '../data/types'
import { matchesSearch } from '../search'
import { text } from '../text'
import Avatar from './Avatar.vue'

// Finds one player, in a dialog. Tapping someone chooses them; the slot can replace that row.
const props = defineProps<{ players: Player[] }>()
const emit = defineEmits<{ choose: [id: string] }>()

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
        <li v-for="player in found" :key="player.id">
          <slot :player>
            <button type="button" class="row" @click="emit('choose', player.id)">
              <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
              <span class="grow">{{ player.name }}</span>
            </button>
          </slot>
        </li>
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
