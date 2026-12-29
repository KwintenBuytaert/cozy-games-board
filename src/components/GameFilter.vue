<script setup lang="ts">
import { computed } from 'vue'
import { gameById } from '../data/games'
import { text } from '../text'
import ChoiceDialog from './ChoiceDialog.vue'
import GameList from './GameList.vue'

// Chooses one game, or all of them with ''.
const gameId = defineModel<string>({ required: true })

const current = computed(() => gameById(gameId.value)?.name ?? text.leaderboard.allGames)
</script>

<template>
  <ChoiceDialog v-slot="{ close }" :current :title="text.leaderboard.chooseGame">
    <div class="stack games">
      <button type="button" class="quiet" @click="(gameId = ''), close()">
        {{ text.leaderboard.allGames }}
      </button>
      <GameList @choose="(game) => ((gameId = game.id), close())" />
    </div>
  </ChoiceDialog>
</template>

<style scoped>
/* So the dialog doesn't jump while searching. */
.games {
  align-content: start;
  min-height: min(26rem, 100dvh - 9rem);
}
</style>
