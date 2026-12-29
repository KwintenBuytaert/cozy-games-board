<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { account } from '../account'
import Avatar from '../components/Avatar.vue'
import PlaceLabel from '../components/PlaceLabel.vue'
import SideLabel from '../components/SideLabel.vue'
import { gameById } from '../data/games'
import { namesOf } from '../data/players'
import { savePlay } from '../data/plays'
import { errorMessage } from '../data/save'
import { sessionById } from '../data/sessions'
import type { Play } from '../data/types'
import { formatScore, parseDateTime, toDateTimeText } from '../plays'
import { text } from '../text'
import CheckRow from './CheckRow.vue'
import StepFooter from './StepFooter.vue'
import { contentOfDraft, problemOf, type Draft } from './steps'

const props = defineProps<{ draft: Draft }>()
const emit = defineEmits<{ next: [] }>() // only once the play is saved

const timeId = useId()
const game = computed(() => gameById(props.draft.gameId))
const problem = computed(() => problemOf(props.draft, 'controle'))
// The same as what is saved, so nothing can differ.
const { mode, sides } = contentOfDraft(props.draft)

const saving = ref(false)
const alreadySaved = ref(false)
const error = ref('')

function setTime(event: Event) {
  props.draft.playedAt = parseDateTime((event.target as HTMLInputElement).value)
}

async function save() {
  const { sessionId, playId, openedAt } = props.draft
  const play = contentOfDraft(props.draft)
  saving.value = true
  alreadySaved.value = false
  error.value = ''
  try {
    const outcome = await savePlay(
      sessionId,
      playId,
      openedAt ? { type: 'update', play, openedAt } : { type: 'create', play },
    )
    if (outcome.status === 'saved') return emit('next') // stays busy until this page is gone
    if (outcome.status === 'deleted') error.value = text.wizard.deleted
    else explainStored(outcome.stored)
  } catch (reason) {
    error.value = errorMessage(reason)
  }
  saving.value = false
}

// Something else was stored. If it is your own earlier attempt, saving again corrects it.
function explainStored(stored: Play) {
  if (stored.updatedBy === account.uid) {
    props.draft.openedAt = stored.updatedAt
    alreadySaved.value = true
  } else {
    error.value = text.wizard.changedByOther
  }
}
</script>

<template>
  <ul class="list">
    <CheckRow :label="text.wizard.titles.spel" step="spel">
      <span v-if="game" class="chosen">
        <Avatar kind="game" :id="game.id" :name="game.name" :thumbnail="game.thumbnail" size="s" />
        {{ game.name }}
      </span>
    </CheckRow>
    <CheckRow :label="text.wizard.titles.spelers" step="spelers">
      {{ namesOf(draft.playerIds) }}
    </CheckRow>
    <CheckRow :label="text.wizard.titles.speelwijze" step="speelwijze">
      {{ text.games.modeNames[mode] }}
    </CheckRow>
    <CheckRow :label="text.wizard.titles.resultaat" step="resultaat">
      <template v-if="mode === 'coop'" #default>
        {{ draft.won ? text.plays.won : text.plays.lost }}
      </template>
      <template v-else #below>
        <ol class="sides">
          <li v-for="side in sides" :key="side.playerIds.join()">
            <PlaceLabel :place="side.position" />
            <SideLabel :player-ids="side.playerIds" />
            <span v-if="side.score !== null" class="score">{{ formatScore(side.score) }}</span>
          </li>
        </ol>
      </template>
    </CheckRow>
    <CheckRow :label="text.wizard.session">{{ sessionById(draft.sessionId)?.name }}</CheckRow>
    <CheckRow :label="text.wizard.playedAt" :label-for="timeId">
      <input
        :id="timeId"
        type="datetime-local"
        max="9999-12-31T23:59"
        :value="draft.playedAt ? toDateTimeText(draft.playedAt) : ''"
        :aria-invalid="problem === 'no-time'"
        @input="setTime"
      />
    </CheckRow>
  </ul>
  <StepFooter
    :label="draft.openedAt ? text.wizard.saveChanges : text.wizard.save"
    :hint="
      problem === 'no-time'
        ? text.wizard.timeMissing
        : alreadySaved
          ? text.wizard.alreadySaved
          : undefined
    "
    :error
    :blocked="!!problem"
    :busy="saving"
    @next="save"
  />
</template>

<style scoped>
.chosen {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.sides {
  margin: 0;
  padding: 0;
  list-style: none;
}

.sides li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.5rem;
}

.score {
  flex: none;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

/* Without this, iPhones make it wider than the screen. */
input {
  min-width: 0;
  max-width: 16rem;
  appearance: none;
}
</style>
