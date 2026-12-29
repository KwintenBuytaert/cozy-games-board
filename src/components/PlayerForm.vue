<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import {
  createPlayer,
  MAX_PLAYER_NAME,
  newPlayerId,
  players,
  updatePlayer,
  type PlayerInput,
} from '../data/players'
import { errorMessage } from '../data/save'
import type { Player } from '../data/types'
import { compareNames } from '../format'
import type { Picture } from '../picture'
import { text } from '../text'
import PicturePicker from './PicturePicker.vue'

// Doesn't navigate: listen to `saved`. For unsaved changes, read `dirty` through a template ref.
const props = defineProps<{
  player?: Player // leave out for a new one
  name?: string // a first proposal for a new player
  submit?: string // the text on the button
  /** Replaces the normal way of saving, to write more in the same transaction. */
  save?: (id: string, input: PlayerInput) => Promise<unknown>
}>()
const emit = defineEmits<{ saved: [id: string, name: string] }>()

const id = props.player?.id ?? newPlayerId()
const firstName = props.player?.name ?? props.name?.slice(0, MAX_PLAYER_NAME) ?? ''

const name = ref(firstName)
const picture = ref<Picture | null>()
const pictureBusy = ref(false)
const saving = ref(false)
const saved = ref(false)
const error = ref('')
const input = useTemplateRef('input')
const fieldId = useId()

const dirty = computed(
  () =>
    !saved.value &&
    (name.value !== firstName || picture.value !== undefined || pictureBusy.value),
)
const namesake = computed(() =>
  players.items.find(
    (other) => other.id !== id && compareNames(other.name.trim(), name.value.trim()) === 0,
  ),
)

defineExpose({ dirty })

async function submitForm() {
  if (saving.value || pictureBusy.value) return
  const values = { name: name.value.trim(), picture: picture.value }
  if (!values.name) {
    error.value = text.players.nameMissing
    input.value!.focus()
    return
  }
  saving.value = true
  error.value = ''
  try {
    if (props.save) await props.save(id, values)
    else if (props.player) await updatePlayer(id, values)
    else await createPlayer(values, id)
    saved.value = true
    emit('saved', id, values.name)
  } catch (reason) {
    error.value = errorMessage(reason)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form novalidate @submit.prevent="submitForm">
    <PicturePicker
      v-model="picture"
      v-model:busy="pictureBusy"
      kind="player"
      :id
      :name
      :thumbnail="player?.thumbnail ?? ''"
    />
    <div class="field">
      <label :for="fieldId">{{ text.players.name }}</label>
      <input
        :id="fieldId"
        ref="input"
        v-model="name"
        :maxlength="MAX_PLAYER_NAME"
        autocomplete="off"
        autocapitalize="words"
        required
        @input="error = ''"
      />
      <p class="small" role="status">
        {{ namesake ? text.players.nameExists(namesake.name) : '' }}
      </p>
    </div>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button :aria-disabled="saving || pictureBusy">{{ submit ?? text.common.save }}</button>
  </form>
</template>

<style scoped>
form {
  display: grid;
  gap: 1rem;
  max-width: 27rem;
}

.field {
  display: grid;
  gap: 0.25rem;
}

label {
  font-weight: 600;
}

[role='status']:empty {
  display: none;
}
</style>
