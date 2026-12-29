<script setup lang="ts">
import { computed } from 'vue'
import LargePicture from '../components/LargePicture.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import { gameById, games } from '../data/games'
import { route } from '../router'
import { text } from '../text'

const { id } = route.params
const game = computed(() => gameById(id))

const details = computed(() => {
  if (!game.value) return []
  const { minPlayers, maxPlayers, complexity, scoring, modes } = game.value
  return [
    { label: text.games.playerCount, value: text.games.players(minPlayers, maxPlayers) },
    { label: text.games.complexity, value: text.games.complexities[complexity - 1] },
    { label: text.games.scoring, value: text.games.scorings[scoring] },
    // The first space doesn't break, so a line never starts with the dot.
    { label: text.games.modes, value: modes.map((mode) => text.games.modeNames[mode]).join('\u00a0· ') },
  ]
})
</script>

<template>
  <PageHeader :title="game?.name ?? text.games.title" back="/spellen">
    <template v-if="game" #action>
      <a class="button quiet" :href="`#/spellen/${id}/bewerken`">{{ text.common.edit }}</a>
    </template>
  </PageHeader>
  <LiveContent :list="games">
    <div v-if="game" class="columns">
      <LargePicture kind="game" :id :name="game.name" :thumbnail="game.thumbnail" />
      <dl>
        <div v-for="{ label, value } in details" :key="label">
          <dt class="muted">{{ label }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
    </div>
    <p v-else>{{ text.games.notFound }}</p>
  </LiveContent>
</template>

<style scoped>
.columns {
  display: grid;
  gap: 1.25rem;
}

dl {
  margin: 0;
}

dl > div {
  display: grid;
  grid-template-columns: 8rem minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0.625rem 0;
  border-bottom: 1px solid var(--line);
}

dd {
  margin: 0;
}

@media (min-width: 48rem) {
  .columns {
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
  }
}
</style>
