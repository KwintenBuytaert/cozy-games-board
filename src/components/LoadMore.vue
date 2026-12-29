<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, watch } from 'vue'

// Goes at the end of a list that loads in parts. It asks for more by itself when it comes near the
// screen, and the button does the same for keyboards.
const { count, busy, manual } = defineProps<{
  label: string
  count: number // how many items there are now
  busy: boolean
  manual?: boolean // only with the button
}>()
const emit = defineEmits<{ more: [] }>()

const button = useTemplateRef('button')
let observer: IntersectionObserver | undefined

function ask() {
  if (!busy) emit('more')
}

// It only reports a change, so look again after each part: the end may still be on screen.
function observe() {
  observer?.disconnect()
  if (!manual && !busy) observer?.observe(button.value!)
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some(({ isIntersecting }) => isIntersecting)) ask()
    },
    { rootMargin: '300px' },
  )
  observe()
})
watch(() => [count, busy, manual], observe, { flush: 'post' })
onUnmounted(() => observer?.disconnect())
</script>

<template>
  <button ref="button" type="button" class="quiet" :aria-disabled="busy" @click="ask">
    {{ label }}
  </button>
</template>

<style scoped>
button {
  justify-self: center;
}
</style>
