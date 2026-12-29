<script setup lang="ts">
import { ref, useId, useTemplateRef } from 'vue'
import { text } from '../text'

// A button that shows the current choice and opens a dialog to change it. The slot gets `close`, and
// starts over each time the dialog opens.
defineProps<{
  current: string
  title: string
}>()

const dialog = useTemplateRef('dialog')
const titleId = useId()
const isOpen = ref(false)

function open() {
  isOpen.value = true
  dialog.value!.showModal()
}

function close() {
  dialog.value!.close()
}
</script>

<template>
  <button type="button" class="quiet current" aria-haspopup="dialog" @click="open">
    <span class="grow">{{ current }}</span>
    <span aria-hidden="true">▾</span>
  </button>

  <dialog ref="dialog" :aria-labelledby="titleId" @click.self="close" @close="isOpen = false">
    <div class="content">
      <div class="top">
        <h2 :id="titleId">{{ title }}</h2>
        <button type="button" class="quiet" @click="close">{{ text.common.close }}</button>
      </div>
      <slot v-if="isOpen" :close />
    </div>
  </dialog>
</template>

<style scoped>
.current {
  justify-self: start;
  gap: 0.5rem;
  max-width: 100%;
  text-align: start;
}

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
  color: var(--text);
  font-size: 1.25rem;
}
</style>
