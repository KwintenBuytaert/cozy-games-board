<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef } from 'vue'
import { gameById, games } from '../data/games'
import {
  compareSession,
  countPlays,
  repairSession,
  type Comparison,
} from '../data/maintenance'
import { playerById, players } from '../data/players'
import { errorMessage } from '../data/save'
import { metricChanges, type MetricChange } from '../maintenance'
import { formatScore } from '../plays'
import { text } from '../text'
import Avatar from './Avatar.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import LiveContent from './LiveContent.vue'

// Compares the stored metrics and results of a session with its plays, and repairs them. For another
// session, give it another key.
const { sessionId } = defineProps<{ sessionId: string }>()

const count = ref<number>()
const comparison = shallowRef<Comparison>()
const busy = ref('') // what it is doing
const done = ref('')
const error = ref('')
const dialog = useTemplateRef('dialog')

countPlays(sessionId).then(
  (plays) => (count.value = plays),
  (reason) => (error.value = errorMessage(reason)),
)

const wrong = computed(() => {
  if (!comparison.value) return []
  const { players, games } = comparison.value
  return [
    ...players.map(({ playerId: id, missing, stored, correct }) => ({
      kind: 'player' as const,
      id,
      name: playerById(id)?.name ?? text.players.unknown,
      thumbnail: playerById(id)?.thumbnail ?? '',
      lines: [
        ...(missing ? [text.maintenance.notInSession] : []),
        ...metricChanges(stored, correct).map(changeText),
      ],
    })),
    ...games.map(({ gameId: id, playIds }) => ({
      kind: 'game' as const,
      id,
      name: gameById(id)?.name ?? text.history.unknownGame,
      thumbnail: gameById(id)?.thumbnail ?? '',
      lines: [text.maintenance.wrongResults(playIds.length)],
    })),
  ]
})

function changeText({ metric, otherId, stored, correct }: MetricChange) {
  const label = text.maintenance.metrics[metric]
  const other = otherId && (playerById(otherId)?.name ?? text.players.unknown)
  const format = (value: number) => formatScore(metric === 'rankSum' ? value / 1000 : value)
  return text.maintenance.change(other ? `${label} ${other}` : label, format(stored), format(correct))
}

async function run(label: string, work: () => Promise<void>) {
  if (busy.value) return
  busy.value = label
  done.value = ''
  error.value = ''
  try {
    await work()
  } catch (reason) {
    comparison.value = undefined // part of it may be repaired
    error.value = errorMessage(reason)
  }
  busy.value = ''
}

const check = () =>
  run(text.maintenance.checking, async () => {
    comparison.value = undefined
    comparison.value = await compareSession(sessionId)
    if (!wrong.value.length) done.value = text.maintenance.correct
  })

async function repair() {
  if (busy.value || !(await dialog.value!.ask())) return
  await run(text.maintenance.repairing, async () => {
    const repaired = await repairSession(comparison.value!)
    comparison.value = undefined
    if (repaired) done.value = text.maintenance.repaired
    else error.value = text.maintenance.changed
  })
}
</script>

<template>
  <LiveContent :list="players">
    <LiveContent :list="games">
      <section class="stack">
        <p v-if="count !== undefined" class="small">
          {{ text.maintenance.count(count) }} {{ text.maintenance.noLogging }}
        </p>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <p role="status">
          <strong>{{ busy || done }}</strong>
        </p>
        <template v-if="wrong.length">
          <h2>{{ text.maintenance.wrong }}</h2>
          <ul class="list">
            <li v-for="{ kind, id, name, thumbnail, lines } in wrong" :key="kind + id" class="row">
              <Avatar :kind :id :name :thumbnail size="s" />
              <div class="grow">
                <strong>{{ name }}</strong>
                <p v-for="line in lines" :key="line" class="small">{{ line }}</p>
              </div>
            </li>
          </ul>
        </template>
        <div class="actions">
          <button v-if="wrong.length" type="button" :aria-disabled="!!busy" @click="repair">
            {{ text.maintenance.repair }}
          </button>
          <button
            type="button"
            :class="{ quiet: wrong.length || done }"
            :aria-disabled="!!busy"
            @click="check"
          >
            {{ wrong.length || done || error ? text.maintenance.checkAgain : text.maintenance.check }}
          </button>
        </div>
      </section>
    </LiveContent>
  </LiveContent>

  <ConfirmDialog
    ref="dialog"
    :title="text.maintenance.repairTitle"
    :text="text.maintenance.repairText"
    :confirm="text.maintenance.repair"
  />
</template>

<style scoped>
.row {
  align-items: start;
}

[role='status']:has(strong:empty) {
  display: none;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
</style>
