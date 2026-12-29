<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { text } from '../text'

// The main button of a step, which stays in view, with what still has to happen above it.
const props = defineProps<{
  label?: string // instead of "Volgende"
  hint?: string
  error?: string
  blocked?: boolean // while the step isn't complete
  busy?: boolean
}>()
const emit = defineEmits<{ next: [] }>()

const button = useTemplateRef('button')

function press() {
  if (!props.blocked && !props.busy) emit('next')
}

defineExpose({ focus: () => button.value!.focus() })
</script>

<template>
  <div class="bottom-action">
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p class="hint small" role="status">{{ hint }}</p>
    <!-- Pressing it leaves the focus where it is, so the keyboard of a phone stays open. -->
    <button
      ref="button"
      type="button"
      :aria-disabled="blocked || busy"
      @mousedown.prevent
      @click="press"
    >
      {{ label ?? text.wizard.next }}
    </button>
  </div>
</template>

<style scoped>
.hint:empty {
  display: none;
}
</style>
