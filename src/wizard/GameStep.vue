<script setup lang="ts">
import { computed } from 'vue'
import GameList from '../components/GameList.vue'
import { gameById } from '../data/games'
import type { Game } from '../data/types'
import { text } from '../text'
import { wizardPath } from './draft'
import StepFooter from './StepFooter.vue'
import { chooseGame, type Draft } from './steps'

const props = defineProps<{ draft: Draft }>()
const emit = defineEmits<{ next: [] }>()

const chosen = computed(() => gameById(props.draft.gameId))

function choose(game: Game) {
  chooseGame(props.draft, game)
  emit('next')
}
</script>

<template>
  <a class="button quiet" :href="`#${wizardPath('nieuw-spel')}`">{{ text.games.new }}</a>
  <GameList @choose="choose" />
  <StepFooter v-if="chosen" :label="text.wizard.continueWith(chosen.name)" @next="emit('next')" />
</template>

<style scoped>
a {
  align-self: start;
}
</style>
