<script setup lang="ts">
import { onBeforeUnmount, useId, useTemplateRef } from 'vue'
import { text as words } from '../text'

defineProps<{ title: string; text?: string; confirm: string }>()

const dialog = useTemplateRef('dialog')
const id = useId()
let answer: ((confirmed: boolean) => void) | undefined

/** Opens the dialog. Resolves to true only after the confirm button. */
function ask() {
  return new Promise<boolean>((resolve) => {
    answer = resolve
    dialog.value!.returnValue = ''
    dialog.value!.showModal()
  })
}

function finish(confirmed: boolean) {
  answer?.(confirmed)
  answer = undefined
}

// Someone who is waiting for an answer should always get one.
onBeforeUnmount(() => finish(false))

defineExpose({ ask })
</script>

<template>
  <dialog
    ref="dialog"
    :aria-labelledby="`${id}-title`"
    :aria-describedby="text ? `${id}-text` : undefined"
    @close="finish(dialog?.returnValue === 'confirm')"
  >
    <form method="dialog">
      <h2 :id="`${id}-title`">{{ title }}</h2>
      <p v-if="text" :id="`${id}-text`">{{ text }}</p>
      <div class="actions">
        <button class="quiet" value="cancel">{{ words.common.cancel }}</button>
        <button value="confirm">{{ confirm }}</button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
form {
  display: grid;
  gap: 0.75rem;
  padding: 1.25rem;
}

h2 {
  color: var(--text);
  font-size: 1.25rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
