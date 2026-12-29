<script setup lang="ts">
import { computed, reactive, ref, useId, useTemplateRef } from 'vue'
import { errorMessage } from '../data/save'
import { MAX_SESSION_NAME, type SessionInput } from '../data/sessions'
import { weekFrom } from '../sessions'
import { text } from '../text'

// The name and dates of a session. More fields can go in the slot. Doesn't navigate: listen to
// `saved`. For unsaved changes, read `dirty` through a template ref.
const props = defineProps<{
  session?: SessionInput // leave out for a new one
  submit: string // the text on the button
  save: (input: SessionInput) => Promise<unknown>
}>()
const emit = defineEmits<{ saved: [name: string] }>()

const first: SessionInput = {
  name: props.session?.name ?? '',
  startDate: props.session?.startDate ?? weekFrom(new Date()).startDate,
  endDate: props.session?.endDate ?? weekFrom(new Date()).endDate,
}
const input = reactive({ ...first })
const saving = ref(false)
const saved = ref(false)
const error = ref('')

const id = useId()
const nameField = useTemplateRef('nameField')
const startField = useTemplateRef('startField')
const endField = useTemplateRef('endField')

const dirty = computed(
  () =>
    !saved.value &&
    (input.name !== first.name ||
      input.startDate !== first.startDate ||
      input.endDate !== first.endDate),
)
defineExpose({ dirty })

function check(values: SessionInput) {
  if (!values.name) return { message: text.sessions.nameMissing, field: nameField }
  if (!values.startDate) return { message: text.sessions.datesMissing, field: startField }
  if (!values.endDate) return { message: text.sessions.datesMissing, field: endField }
  if (values.endDate < values.startDate) {
    return { message: text.sessions.datesReversed, field: endField }
  }
}

async function submitForm() {
  if (saving.value) return
  const values = { ...input, name: input.name.trim() }
  const problem = check(values)
  error.value = problem?.message ?? ''
  if (problem) {
    problem.field.value!.focus()
    return
  }
  saving.value = true
  try {
    await props.save(values)
    saved.value = true
    emit('saved', values.name)
  } catch (reason) {
    error.value = errorMessage(reason)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="content">
    <form :id novalidate @submit.prevent="submitForm" @input="error = ''">
      <div class="field name">
        <label :for="`${id}-name`">{{ text.sessions.name }}</label>
        <input
          :id="`${id}-name`"
          ref="nameField"
          v-model="input.name"
          :maxlength="MAX_SESSION_NAME"
          :placeholder="text.sessions.namePlaceholder"
          autocomplete="off"
          required
        />
      </div>
      <!-- A maximum keeps the year at four digits. -->
      <div class="field">
        <label :for="`${id}-start`">{{ text.sessions.start }}</label>
        <input
          :id="`${id}-start`"
          ref="startField"
          v-model="input.startDate"
          type="date"
          max="9999-12-31"
          required
        />
      </div>
      <div class="field">
        <label :for="`${id}-end`">{{ text.sessions.end }}</label>
        <input
          :id="`${id}-end`"
          ref="endField"
          v-model="input.endDate"
          type="date"
          :min="input.startDate"
          max="9999-12-31"
          required
        />
      </div>
    </form>
    <!-- Outside the form, because what is in here may have a form of its own. -->
    <slot />
    <div class="bottom-action">
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button :form="id" :aria-disabled="saving">{{ submit }}</button>
    </div>
  </div>
</template>

<style scoped>
.content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem 0.75rem;
  max-width: 27rem;
}

.field {
  display: grid;
  gap: 0.25rem;
}

.name {
  grid-column: 1 / -1;
}

label {
  font-weight: 600;
}

/* Without this, iPhones make date fields wider than their column. */
[type='date'] {
  min-width: 0;
  appearance: none;
}
</style>
