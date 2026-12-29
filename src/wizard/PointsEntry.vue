<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive } from 'vue'
import PlaceLabel from '../components/PlaceLabel.vue'
import SideLabel from '../components/SideLabel.vue'
import { namesOf } from '../data/players'
import { formatScore, parseScore } from '../plays'
import { rankSides, type Scoring } from '../scoring'
import { text } from '../text'
import type { DraftSide } from './steps'

// One score per side. Storing one sorts the list and moves on to the next side without a score. The
// parent has to change `sides` right away on `score`.
const props = defineProps<{ sides: DraftSide[]; scoring: Scoring }>()
const emit = defineEmits<{
  score: [key: string, score: number | null]
  complete: [] // the last one was stored with the keyboard
}>()

const ranked = computed(() => rankSides(props.sides, props.scoring))
const missing = computed(() =>
  ranked.value.filter(({ score }) => score === null).map(({ key }) => key),
)

// The rows stay where they are in the page and only look sorted (CSS `order`). Moving the row that is
// being filled in would take away its focus, and close the keyboard of a phone.
const keys = ranked.value.map(({ key }) => key)
const rows = computed(() =>
  keys.map((key) => {
    const index = ranked.value.findIndex((side) => side.key === key)
    return { ...ranked.value[index], index }
  }),
)

const typed = reactive<Record<string, string>>({})
const invalid = reactive<Record<string, boolean>>({})
for (const { key, score } of ranked.value) typed[key] = score === null ? '' : formatScore(score)

const inputs = new Map<string, HTMLInputElement>()
const activeKey = () => keys.find((key) => inputs.get(key) === document.activeElement)

/** Returns false if it isn't a number. */
function store(key: string) {
  const score = parseScore(typed[key])
  invalid[key] = score === undefined
  emit('score', key, score ?? null)
  if (typeof score === 'number') typed[key] = formatScore(score)
  return !invalid[key]
}

/** The next side to fill in. After one that was left empty, the one below it. */
function nextMissing(key?: string) {
  const skipped = key ? missing.value.indexOf(key) : -1
  return missing.value[(skipped + 1) % missing.value.length]
}

// Right away and not after a delay: iPhones only keep the keyboard open during the tap or key itself.
function focus(key: string) {
  const input = inputs.get(key)!
  input.focus({ preventScroll: true })
  void nextTick(() => input.scrollIntoView({ block: 'nearest' })) // once the list is sorted
}

/** Stores what is being filled in. Returns true if nothing is left, and otherwise moves on. */
function next() {
  const active = activeKey()
  if (active && !store(active)) return false
  const wrong = keys.find((key) => invalid[key])
  const target = wrong ?? nextMissing(active)
  if (target) focus(target)
  return !target
}
defineExpose({ next })

function onKeydown(event: KeyboardEvent, key: string) {
  const isTab = event.key === 'Tab' && !event.shiftKey
  if ((event.key !== 'Enter' && !isTab) || event.isComposing) return
  // An empty field at the end lets Tab go on to the button.
  if (isTab && !typed[key].trim() && nextMissing(key) === key) return
  event.preventDefault()
  if (!event.repeat && next()) emit('complete')
}

// The number pad of an iPhone has no minus.
function changeSign(key: string) {
  const input = inputs.get(key)!
  const value = typed[key]
  typed[key] = /^[-−]/.test(value) ? value.slice(1) : `-${value}`
  input.focus()
  input.value = typed[key]
  input.setSelectionRange(input.value.length, input.value.length)
}

onMounted(() => nextTick(() => missing.value.length && focus(missing.value[0])))
onBeforeUnmount(() => {
  const active = activeKey()
  if (active) store(active)
})
</script>

<template>
  <ul class="list">
    <li v-for="{ key, playerIds, position, score, index } in rows" :key :style="{ order: index }">
      <div class="row">
        <PlaceLabel :place="score === null ? undefined : position" />
        <SideLabel :player-ids="playerIds" />
        <button
          type="button"
          class="quiet sign"
          tabindex="-1"
          :aria-label="text.wizard.changeSign(namesOf(playerIds))"
          @mousedown.prevent
          @click="changeSign(key)"
        >
          ±
        </button>
        <input
          :ref="(element) => inputs.set(key, element as HTMLInputElement)"
          v-model="typed[key]"
          type="text"
          inputmode="decimal"
          enterkeyhint="next"
          autocomplete="off"
          maxlength="14"
          :aria-label="text.wizard.scoreOf(namesOf(playerIds))"
          :aria-invalid="invalid[key]"
          @focus="($event.target as HTMLInputElement).select()"
          @input="invalid[key] = false"
          @keydown="onKeydown($event, key)"
          @blur="store(key)"
        />
      </div>
      <p v-if="invalid[key]" class="error" role="alert">{{ text.wizard.scoreInvalid }}</p>
    </li>
  </ul>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
}

.row {
  gap: 0.5rem;
}

.sign {
  flex: none;
  width: 2.75rem;
  padding: 0;
  font-size: 1.25rem;
}

/* Two classes, because the general style for fields is that specific. */
.list .row > input[type='text'] {
  flex: none;
  width: 5.5rem;
  padding-inline: 0.5rem;
  font-variant-numeric: tabular-nums;
  text-align: end;
}

.error {
  padding: 0 0.5rem 0.5rem;
}
</style>
