<script setup lang="ts">
import { computed } from 'vue'
import { playerById } from '../data/players'
import type { Player } from '../data/types'
import { text } from '../text'
import Avatar from './Avatar.vue'
import ChoiceDialog from './ChoiceDialog.vue'
import PlayerSearch from './PlayerSearch.vue'

// Chooses one player in a dialog. The model is their ID, or ''. The slot says more about who is chosen.
defineProps<{ title: string; players: Player[] }>()
const chosenId = defineModel<string>({ required: true })

const chosen = computed(() => playerById(chosenId.value))
</script>

<template>
  <section class="stack">
    <h2>{{ title }}</h2>
    <ChoiceDialog v-slot="{ close }" :current="chosen?.name ?? text.merge.choose" :title>
      <PlayerSearch v-slot="{ player }" :players>
        <button type="button" class="row" @click="(chosenId = player.id), close()">
          <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
          <span class="grow">{{ player.name }}</span>
        </button>
      </PlayerSearch>
    </ChoiceDialog>
    <div v-if="chosen" class="chosen">
      <Avatar kind="player" :id="chosen.id" :name="chosen.name" :thumbnail="chosen.thumbnail" />
      <div class="grow"><slot /></div>
    </div>
  </section>
</template>

<style scoped>
.chosen {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
</style>
