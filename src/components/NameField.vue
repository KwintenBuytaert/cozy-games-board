<script setup lang="ts">
import { computed, ref, useId, useTemplateRef } from 'vue'
import { compareNames } from '../format'
import { text } from '../text'

// A required name, with a warning when another one in the list has the same name.
const props = defineProps<{
  id: string // of the player or game itself, which may keep its name
  others: { id: string; name: string }[]
  exists: (name: string) => string // the text of the warning
  maxlength: number
}>()
const name = defineModel<string>({ required: true })

const missing = ref(false)
const input = useTemplateRef('input')
const fieldId = useId()

const namesake = computed(() =>
  props.others.find(
    (other) => other.id !== props.id && compareNames(other.name.trim(), name.value.trim()) === 0,
  ),
)

/** Call this before saving. Without a name it says so, moves the focus here and returns false. */
function check() {
  missing.value = !name.value.trim()
  if (missing.value) input.value!.focus()
  return !missing.value
}

defineExpose({ check })
</script>

<template>
  <div class="field">
    <label :for="fieldId">{{ text.common.name }}</label>
    <input
      :id="fieldId"
      ref="input"
      v-model="name"
      :maxlength
      autocomplete="off"
      autocapitalize="words"
      required
      :aria-invalid="missing"
      @input="missing = false"
    />
    <p class="small" role="status">{{ namesake ? exists(namesake.name) : '' }}</p>
    <p v-if="missing" class="error" role="alert">{{ text.common.nameMissing }}</p>
  </div>
</template>

<style scoped>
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
