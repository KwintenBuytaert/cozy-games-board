<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import ModalDialog from './ModalDialog.vue'

// A button that shows the current choice and opens a dialog to change it. The slot gets `close`, and
// starts over each time the dialog opens.
defineProps<{
  current: string
  title: string
}>()

const dialog = useTemplateRef('dialog')
const isOpen = ref(false)

function open() {
  isOpen.value = true
  dialog.value!.open()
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

  <ModalDialog ref="dialog" :title @close="isOpen = false">
    <slot v-if="isOpen" :close />
  </ModalDialog>
</template>

<style scoped>
.current {
  justify-self: start;
  gap: 0.5rem;
  max-width: 100%;
  text-align: start;
}
</style>
