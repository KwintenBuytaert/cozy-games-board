<script setup lang="ts">
import { useId } from 'vue'
import { text } from '../text'

// A whole number with − and + buttons. It never holds anything outside `min` and `max`.
const props = defineProps<{ label: string; min: number; max: number }>()
const value = defineModel<number>({ required: true })
const fieldId = useId()

function step(by: number) {
  value.value = limit(value.value + by)
}

// Only when someone is done typing: the 1 of 12 isn't an answer yet.
function typed(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.value) value.value = limit(Math.round(input.valueAsNumber))
  input.value = String(value.value) // also when that is what it was before
}

function limit(number: number) {
  return Math.min(props.max, Math.max(props.min, number))
}
</script>

<template>
  <div class="stepper">
    <label :for="fieldId" class="small">{{ label }}</label>
    <div class="controls">
      <button
        type="button"
        class="quiet"
        :aria-label="text.games.less(label)"
        :aria-disabled="value <= min"
        @click="step(-1)"
      >
        −
      </button>
      <input
        :id="fieldId"
        type="number"
        inputmode="numeric"
        :min
        :max
        :value
        @change="typed"
      />
      <button
        type="button"
        class="quiet"
        :aria-label="text.games.more(label)"
        :aria-disabled="value >= max"
        @click="step(1)"
      >
        +
      </button>
    </div>
  </div>
</template>

<style scoped>
.stepper {
  display: grid;
  gap: 0.25rem;
}

.controls {
  display: grid;
  grid-template-columns: 2.75rem 3rem 2.75rem;
  gap: 0.25rem;
}

button {
  padding: 0;
  font-size: 1.25rem;
}

/* The buttons replace the small arrows of the browser. */
input[type='number'] {
  padding-inline: 0.25rem;
  text-align: center;
  appearance: textfield;
}

input::-webkit-inner-spin-button,
input::-webkit-outer-spin-button {
  margin: 0;
  appearance: none;
}
</style>
