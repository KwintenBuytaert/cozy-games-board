import { computed, ref, shallowRef } from 'vue'

/** Not in TypeScript's own types: only Chromium browsers have this event. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>
}

const installed = ref(
  matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true),
)
const promptEvent = shallowRef<InstallPromptEvent>()

/** Can the browser ask to install the app, or can we only explain how to do it? */
export const installState = computed(() => {
  if (installed.value) return 'installed'
  return promptEvent.value ? 'can-prompt' : 'explain'
})

export const device = findDevice()

// The browser can send this early, so main.ts loads this file before it starts the app.
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault() // no banner from the browser itself
  promptEvent.value = event as InstallPromptEvent
})

addEventListener('appinstalled', () => (installed.value = true))

/** Opens the browser's question. Each event works once; the browser may send a new one later. */
export function askToInstall() {
  const event = promptEvent.value
  promptEvent.value = undefined
  return event?.prompt()
}

function findDevice() {
  const { userAgent, maxTouchPoints } = navigator
  // An iPad can present itself as a Mac, but a Mac has no touch screen.
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) {
    return 'ios'
  }
  return /Android/.test(userAgent) ? 'android' : 'desktop'
}
