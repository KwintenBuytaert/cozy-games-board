<script setup lang="ts">
import { computed } from 'vue'
import { formatDateTime, formatDateTimeRange } from '../format'
import { dayRange, orderedRange, recentRange, type TimeRange } from '../play-history'
import { parseDateTime } from '../plays'
import { text } from '../text'
import ChoiceDialog from './ChoiceDialog.vue'

// Chooses when: any time, today, yesterday, or from and to a moment of choice.
const range = defineModel<TimeRange>({ required: true })

const current = computed(() => {
  const recent = recentRange(range.value)
  if (recent) return text.history.days[recent]
  const from = parseDateTime(range.value.from)
  const to = parseDateTime(range.value.to)
  if (from && to) return formatDateTimeRange(from, to)
  if (from) return text.history.since(formatDateTime(from))
  return to ? text.history.until(formatDateTime(to)) : text.history.allDates
})

// Only after the button: halfway through typing a date, every key would be another search.
function read(event: Event): TimeRange {
  const fields = new FormData(event.target as HTMLFormElement)
  return orderedRange(String(fields.get('from')), String(fields.get('to')))
}
</script>

<template>
  <ChoiceDialog v-slot="{ close }" :current :title="text.history.chooseDates">
    <div class="days">
      <button type="button" class="quiet" @click="(range = { from: '', to: '' }), close()">
        {{ text.history.allDates }}
      </button>
      <button
        v-for="(label, day) in text.history.days"
        :key="day"
        type="button"
        class="quiet"
        @click="(range = dayRange(day)), close()"
      >
        {{ label }}
      </button>
    </div>
    <form class="stack" @submit.prevent="(range = read($event)), close()">
      <label>
        {{ text.history.from }}
        <input type="datetime-local" name="from" max="9999-12-31T23:59" :value="range.from" />
      </label>
      <label>
        {{ text.history.to }}
        <input type="datetime-local" name="to" max="9999-12-31T23:59" :value="range.to" />
      </label>
      <button>{{ text.history.apply }}</button>
    </form>
  </ChoiceDialog>
</template>

<style scoped>
.days {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

label {
  display: grid;
  gap: 0.25rem;
}

/* Without this, iPhones make it wider than the screen. */
input {
  min-width: 0;
  appearance: none;
}
</style>
