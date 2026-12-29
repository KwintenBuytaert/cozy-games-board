<script setup lang="ts" generic="T">
import { nextTick, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { text } from '../text'

// Put any items in order: drag the handle with a finger or mouse, or use the up and down buttons. The
// slot gets each item with the `index` it would have if it were dropped now.
const props = defineProps<{
  itemKey: (item: T) => string
  itemName: (item: T) => string // for the buttons and screen readers
}>()
const items = defineModel<T[]>({ required: true })
defineSlots<{ default(slot: { item: T; index: number }): unknown }>()

const SCROLL_ZONE = 48 // how close to the edge of the screen it starts to scroll, in pixels
const SCROLL_SPEED = 12 // at most, in pixels per frame

const list = useTemplateRef('list')
const announcement = ref('')

function move(from: number, to: number) {
  if (from === to || to < 0 || to >= items.value.length) return
  const order = [...items.value]
  const [moved] = order.splice(from, 1)
  order.splice(to, 0, moved)
  items.value = order
  announcement.value = text.sortable.moved(props.itemName(moved), to + 1)
}

async function step(from: number, by: number, event: MouseEvent) {
  const button = event.currentTarget as HTMLElement
  move(from, from + by)
  await nextTick()
  button.focus() // moving a row takes away its focus
}

// Dragging. The rows stay where they are in the page until they are dropped, and only look moved:
// a row that really moves loses its pointer halfway.

interface Drag {
  from: number
  to: number
  offset: number // how far the row was dragged, in pixels
}
const drag = ref<Drag>()
// Measured at the start, in pixels from the top of the page.
let rows: { middle: number; top: number; bottom: number }[] = []
let edges = { top: 0, bottom: 0 }
let startY = 0
let pointerY = 0
let frame = 0

function start(event: PointerEvent, from: number) {
  if (drag.value || !event.isPrimary || event.button) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  rows = [...list.value!.children].map((row) => {
    const { top, bottom } = row.getBoundingClientRect()
    return { top: top + scrollY, bottom: bottom + scrollY, middle: (top + bottom) / 2 + scrollY }
  })
  // The page says how much of its edges is covered.
  const page = getComputedStyle(document.documentElement)
  edges = {
    top: (parseFloat(page.scrollPaddingTop) || 0) + SCROLL_ZONE,
    bottom: innerHeight - (parseFloat(page.scrollPaddingBottom) || 0) - SCROLL_ZONE,
  }
  pointerY = event.clientY
  startY = pointerY + scrollY
  drag.value = { from, to: from, offset: 0 }
  frame = requestAnimationFrame(scrollAlong)
}

function follow(event: PointerEvent) {
  if (!drag.value) return
  pointerY = event.clientY
  update()
}

function update() {
  const { from } = drag.value!
  const { top, bottom } = rows[from]
  // Stays within the list.
  const wanted = pointerY + scrollY - startY
  const offset = Math.min(rows.at(-1)!.bottom - bottom, Math.max(rows[0].top - top, wanted))
  // It passes a row once its edge is beyond the middle.
  const above = rows.filter(({ middle }, index) => index < from && top + offset < middle).length
  const below = rows.filter(({ middle }, index) => index > from && bottom + offset > middle).length
  drag.value = { from, offset, to: from - above + below }
}

function scrollAlong() {
  const beyond = Math.min(0, pointerY - edges.top) || Math.max(0, pointerY - edges.bottom)
  // Not beyond the list itself.
  const { top, bottom } = list.value!.getBoundingClientRect()
  if (beyond < 0 ? top < edges.top : beyond > 0 && bottom > edges.bottom) {
    scrollBy(0, Math.sign(beyond) * Math.min(SCROLL_SPEED, Math.ceil(Math.abs(beyond) / 4)))
    update()
  }
  frame = requestAnimationFrame(scrollAlong)
}

function drop() {
  if (!drag.value) return
  const { from, to } = drag.value
  cancel()
  move(from, to)
}

function cancel() {
  cancelAnimationFrame(frame)
  drag.value = undefined
}
onBeforeUnmount(cancel)

/** Where a row would end up if the dragged one were dropped now. */
function shownIndex(index: number) {
  if (!drag.value) return index
  const { from, to } = drag.value
  if (index === from) return to
  if (index > from && index <= to) return index - 1
  if (index < from && index >= to) return index + 1
  return index
}

function shift(index: number) {
  if (!drag.value) return undefined
  const { from, offset } = drag.value
  const height = rows[from].bottom - rows[from].top
  const pixels = index === from ? offset : (shownIndex(index) - index) * height
  return pixels ? { transform: `translateY(${pixels}px)` } : undefined
}
</script>

<template>
  <div>
    <ol ref="list" :class="['list', { sorting: drag }]">
      <li
        v-for="(item, index) in items"
        :key="itemKey(item)"
        :class="['row', { dragged: drag?.from === index }]"
        :style="shift(index)"
      >
        <slot :item :index="shownIndex(index)" />
        <span class="tools">
          <button
            type="button"
            class="tool"
            :aria-label="text.sortable.up(itemName(item))"
            :aria-disabled="index === 0"
            @click="step(index, -1, $event)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
          </button>
          <button
            type="button"
            class="tool"
            :aria-label="text.sortable.down(itemName(item))"
            :aria-disabled="index === items.length - 1"
            @click="step(index, 1, $event)"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
          </button>
          <!-- Only for a finger or mouse: the buttons do the same. -->
          <span
            class="tool handle"
            aria-hidden="true"
            @pointerdown.prevent="start($event, index)"
            @pointermove="follow"
            @pointerup="drop"
            @pointercancel="cancel"
          >
            <svg viewBox="0 0 24 24"><path d="M5 8h14M5 12h14M5 16h14" /></svg>
          </span>
        </span>
      </li>
    </ol>
    <p class="announcement" role="status">{{ announcement }}</p>
  </div>
</template>

<style scoped>
.tools {
  display: flex;
  flex: none;
}

.tool {
  display: grid;
  place-items: center;
  width: 2.5rem;
  min-height: 2.75rem;
  padding: 0;
  background: transparent;
  color: var(--accent);
}

svg {
  width: 1.5rem;
  height: 1.5rem;
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 2;
}

.handle {
  color: var(--muted);
  cursor: grab;
  touch-action: none; /* dragging it doesn't scroll the page */
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

.sorting {
  user-select: none;
  -webkit-user-select: none;
}

/* Only while dragging: once dropped, the rows already are where they seemed to be. */
.sorting .row:not(.dragged) {
  transition: transform 150ms ease;
}

.dragged {
  position: relative;
  z-index: 1;
  border-radius: var(--radius-s);
  background: var(--surface);
  box-shadow: inset 0 0 0 2px var(--accent);
}

.sorting .handle {
  cursor: grabbing;
}

.announcement {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
