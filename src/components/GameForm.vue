<script setup lang="ts">
import { computed, reactive, ref, toRaw, useId, useTemplateRef, watch } from 'vue'
import {
  createGame,
  games,
  MAX_GAME_NAME,
  MAX_PLAYER_COUNT,
  newGameId,
  updateGame,
  type GameFields,
} from '../data/games'
import { errorMessage } from '../data/save'
import type { Game, Mode, Scoring } from '../data/types'
import type { Picture } from '../picture'
import { MODES } from '../scoring'
import { text } from '../text'
import NameField from './NameField.vue'
import NumberStepper from './NumberStepper.vue'
import PicturePicker from './PicturePicker.vue'

// Doesn't navigate: listen to `saved`. For unsaved changes, read `dirty` through a template ref.
const props = defineProps<{
  game?: Game // leave out for a new one
  submit?: string // the text on the button
}>()
const emit = defineEmits<{ saved: [id: string, name: string, fields: GameFields] }>()

const SCORINGS: Scoring[] = ['order', 'highest', 'lowest']

const id = props.game?.id ?? newGameId()
const first = fieldsOf(
  props.game ?? {
    name: '',
    minPlayers: 2,
    maxPlayers: 4,
    complexity: 3,
    scoring: 'highest',
    modes: ['solo'],
  },
)

const fields = reactive(fieldsOf(first))
const picture = ref<Picture | null>()
const pictureBusy = ref(false)
const saving = ref(false)
const saved = ref(false)
const modeMissing = ref(false)
const error = ref('')
const nameField = useTemplateRef('nameField')
const form = useTemplateRef('form')
const fieldId = useId()

// The first mode is the default. Checking another one adds it at the end.
const chosenModes = computed(() => MODES.filter((mode) => fields.modes.includes(mode)))
const defaultMode = computed({
  get: () => fields.modes[0],
  set: (first: Mode) => (fields.modes = [first, ...fields.modes.filter((mode) => mode !== first)]),
})

const complexityName = computed(() => text.games.complexities[fields.complexity - 1])
const dirty = computed(
  () =>
    !saved.value &&
    (JSON.stringify(fieldsOf(fields)) !== JSON.stringify(first) ||
      picture.value !== undefined ||
      pictureBusy.value),
)

defineExpose({ dirty })

// Only what the form changes, with the modes after the default always in the same order.
function fieldsOf(game: GameFields): GameFields {
  const { name, minPlayers, maxPlayers, complexity, scoring, modes } = game
  const [first, ...others] = modes
  return {
    name,
    minPlayers,
    maxPlayers,
    complexity,
    scoring,
    modes: first ? [first, ...MODES.filter((mode) => others.includes(mode))] : [],
  }
}

// The minimum can't pass the maximum: the one that changes takes the other along.
watch(
  () => fields.minPlayers,
  (min) => (fields.maxPlayers = Math.max(min, fields.maxPlayers)),
)
watch(
  () => fields.maxPlayers,
  (max) => (fields.minPlayers = Math.min(max, fields.minPlayers)),
)

function checkModes() {
  modeMissing.value = !fields.modes.length
  if (modeMissing.value) form.value!.querySelector<HTMLElement>('[type=checkbox]')!.focus()
  return !modeMissing.value
}

async function submitForm() {
  if (saving.value || pictureBusy.value || !nameField.value!.check() || !checkModes()) return
  const values = fieldsOf(toRaw(fields))
  const input = { ...values, name: values.name.trim(), picture: picture.value }
  saving.value = true
  error.value = ''
  try {
    if (props.game) await updateGame(id, input)
    else await createGame(input, id)
    saved.value = true
    emit('saved', id, input.name, values)
  } catch (reason) {
    error.value = errorMessage(reason)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form ref="form" novalidate @submit.prevent="submitForm">
    <PicturePicker
      v-model="picture"
      v-model:busy="pictureBusy"
      kind="game"
      :id
      :name="fields.name"
      :thumbnail="game?.thumbnail ?? ''"
    />
    <NameField
      :id
      ref="nameField"
      v-model="fields.name"
      :others="games.items"
      :exists="text.games.nameExists"
      :maxlength="MAX_GAME_NAME"
    />

    <fieldset>
      <legend>{{ text.games.playerCount }}</legend>
      <div class="steppers">
        <NumberStepper
          v-model="fields.minPlayers"
          :label="text.games.minimum"
          :min="1"
          :max="MAX_PLAYER_COUNT"
        />
        <NumberStepper
          v-model="fields.maxPlayers"
          :label="text.games.maximum"
          :min="1"
          :max="MAX_PLAYER_COUNT"
        />
      </div>
    </fieldset>

    <div>
      <div class="complexity">
        <label :for="fieldId">{{ text.games.complexity }}</label>
        <output :for="fieldId">{{ complexityName }}</output>
      </div>
      <input
        :id="fieldId"
        v-model.number="fields.complexity"
        type="range"
        min="1"
        max="5"
        step="1"
        :aria-valuetext="complexityName"
      />
    </div>

    <fieldset>
      <legend>{{ text.games.scoring }}</legend>
      <ul class="list">
        <li v-for="scoring in SCORINGS" :key="scoring">
          <label class="row">
            <input
              v-model="fields.scoring"
              type="radio"
              :name="`${fieldId}-scoring`"
              :value="scoring"
            />
            <span class="grow">{{ text.games.scorings[scoring] }}</span>
          </label>
        </li>
      </ul>
    </fieldset>

    <fieldset :aria-describedby="`${fieldId}-modes`">
      <legend>{{ text.games.modes }}</legend>
      <p :id="`${fieldId}-modes`" class="small">{{ text.games.modesHint }}</p>
      <ul class="list">
        <li v-for="mode in MODES" :key="mode">
          <label class="row">
            <input
              v-model="fields.modes"
              type="checkbox"
              :value="mode"
              @change="modeMissing = false"
            />
            <span class="grow">{{ text.games.modeNames[mode] }}</span>
          </label>
        </li>
      </ul>
      <p v-if="modeMissing" class="error" role="alert">{{ text.games.modeMissing }}</p>
      <label v-if="chosenModes.length > 1" class="default">
        {{ text.games.defaultMode }}
        <select v-model="defaultMode">
          <option v-for="mode in chosenModes" :key="mode" :value="mode">
            {{ text.games.modeNames[mode] }}
          </option>
        </select>
      </label>
    </fieldset>

    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <div class="actions">
      <button :aria-disabled="saving || pictureBusy">{{ submit ?? text.common.save }}</button>
      <!-- For a way to cancel. -->
      <slot name="actions" />
    </div>
  </form>
</template>

<style scoped>
form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.25rem;
  max-width: 27rem;
}

.steppers {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem; /* both fit next to each other on a phone of 360 px */
  margin-top: 0.25rem;
}

.complexity {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  font-weight: 600;
}

output {
  font-weight: 400;
}

.default {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.default select {
  flex: 1;
}

[type='range'] {
  display: block;
  width: 100%;
  height: 2.75rem;
  margin: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.actions button {
  flex: 1;
}
</style>
