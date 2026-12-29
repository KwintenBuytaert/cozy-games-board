<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import { text } from '../text'

// The frame of every dialog with content of its own: a title, a button to close it, and the slot.
// Open and close it through a template ref. For a question with two answers, use ConfirmDialog.
defineProps<{
  title: string
  closeText?: string
  keepOpen?: boolean // a click beside it doesn't close it, for a dialog with something to fill in
  busy?: boolean // it can't be closed now, because it is saving
}>()

const dialog = useTemplateRef('dialog')
const titleId = useId()

const open = () => dialog.value?.showModal()
const close = () => dialog.value?.close()

defineExpose({ open, close })
</script>

<template>
  <!-- A click on the dialog itself, and not on something in it, is a click beside it. -->
  <dialog
    ref="dialog"
    :aria-labelledby="titleId"
    @click.self="keepOpen || busy || close()"
    @cancel="busy && $event.preventDefault()"
  >
    <div class="content">
      <div class="top">
        <h2 :id="titleId">{{ title }}</h2>
        <button type="button" class="quiet" :aria-disabled="busy" @click="busy || close()">
          {{ closeText ?? text.common.close }}
        </button>
      </div>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  padding: 1.25rem;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

h2 {
  min-width: 0;
  overflow-wrap: anywhere;
}

.top button {
  flex: none;
}
</style>
