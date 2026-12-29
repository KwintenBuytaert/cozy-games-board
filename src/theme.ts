import { ref, watch } from 'vue'

// The look that someone chose on this device. The colors themselves are in src/app.css.
// index.html applies the stored values before the first paint: keep its keys and attributes in step.
export const MODE_KEY = 'cozy-games-board-mode'
export const COLOR_KEY = 'cozy-games-board-color'

// The first one is what people start with.
export const MODES = ['auto', 'light', 'dark'] as const
export const COLORS = ['purple-yellow', 'pink-blue', 'red-green'] as const

export const mode = ref(load(MODE_KEY, MODES))
export const color = ref(load(COLOR_KEY, COLORS))

/** What was stored, or the first option for anything unknown. */
export function parseChoice<T extends string>(stored: string | null, options: readonly T[]): T {
  return options.find((option) => option === stored) ?? options[0]
}

// The browser can block storage. The choice then lasts until the page closes.
function load<T extends string>(key: string, options: readonly T[]) {
  try {
    return parseChoice(localStorage.getItem(key), options)
  } catch {
    return options[0]
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Blocked or full.
  }
}

/** Applies the choice, now and after each change. Needs app.css. */
export function startTheme() {
  apply()
  watch([mode, color], () => {
    apply()
    store(MODE_KEY, mode.value)
    store(COLOR_KEY, color.value)
  })
  // Another tab changed it.
  addEventListener('storage', () => {
    mode.value = load(MODE_KEY, MODES)
    color.value = load(COLOR_KEY, COLORS)
  })
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', colorBrowserBar)
}

function apply() {
  const { dataset } = document.documentElement
  dataset.mode = mode.value
  dataset.color = color.value
  colorBrowserBar()
}

// The browser works out the main color of this theme, in light or dark.
function colorBrowserBar() {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!
  meta.style.color = 'var(--fill)'
  meta.content = getComputedStyle(meta).color
}
