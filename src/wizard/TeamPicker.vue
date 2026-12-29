<script setup lang="ts">
import { computed, ref } from 'vue'
import { namesOf } from '../data/players'
import { text } from '../text'
import PlayerChips from './PlayerChips.vue'
import { addTeam, assignTeam, numberedTeams, removeTeam, unassignedPlayers, type Draft } from './steps'

// Divide the players: tap one, then a team. The next one without a team is picked by itself.
const props = defineProps<{ draft: Draft }>()

const unassigned = computed(() => unassignedPlayers(props.draft))
const teams = computed(() => numberedTeams(props.draft))
const picked = ref(unassigned.value[0] ?? '')

function put(teamKey: string) {
  if (!picked.value) return
  assignTeam(props.draft, picked.value, teamKey)
  picked.value = unassigned.value[0] ?? ''
}

function remove(teamKey: string) {
  removeTeam(props.draft, teamKey)
  picked.value ||= unassigned.value[0] ?? ''
}
</script>

<template>
  <div class="stack">
    <section v-if="unassigned.length" class="stack">
      <h2>{{ text.wizard.unassigned }}</h2>
      <PlayerChips v-model="picked" :player-ids="unassigned" />
    </section>

    <div class="teams">
      <section v-for="(team, index) in teams" :key="team.key" class="team">
        <div class="top">
          <h2>{{ text.wizard.team(index + 1) }}</h2>
          <button type="button" class="quiet put" :aria-disabled="!picked" @click="put(team.key)">
            {{ picked ? text.wizard.putPlayerHere(namesOf([picked])) : text.wizard.putHere }}
            <span class="hidden">({{ text.wizard.team(index + 1) }})</span>
          </button>
          <button
            v-if="teams.length > 2"
            type="button"
            class="quiet remove"
            :aria-label="text.wizard.removeTeam(index + 1)"
            @click="remove(team.key)"
          >
            ✕
          </button>
        </div>
        <PlayerChips v-if="team.playerIds.length" v-model="picked" :player-ids="team.playerIds" />
      </section>
    </div>
    <button type="button" class="quiet add" @click="addTeam(draft)">
      {{ text.wizard.addTeam }}
    </button>
  </div>
</template>

<style scoped>
.teams {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
  gap: 0.75rem;
}

.team {
  display: grid;
  align-content: start;
  gap: 0.5rem;
  min-width: 0;
  padding: 0.5rem 0.5rem 0.5rem 0.75rem;
  border: 1px solid var(--line);
  border-radius: var(--radius-s);
}

.top {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.top h2 {
  flex: none;
  color: var(--text);
}

.put {
  min-width: 0;
  margin-left: auto;
  overflow-wrap: anywhere;
}

.remove {
  flex: none;
  width: 2.75rem;
  padding: 0;
}

.add {
  justify-self: start;
}

/* Only for screen readers. */
.hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
</style>
