import { ref } from 'vue'

const DURATION = 5000

export const toastMessage = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

/** Shows a short message for a few seconds. A new message replaces the previous one. */
export function showToast(message: string) {
  clearTimeout(timer)
  toastMessage.value = message
  timer = setTimeout(() => (toastMessage.value = ''), DURATION)
}
