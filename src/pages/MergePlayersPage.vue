<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import PlayerChoice from '../components/PlayerChoice.vue'
import { mergePlayers, summarizeMerge, type MergeSummary } from '../data/maintenance'
import { bothHaveAccess, members } from '../data/members'
import { playerById, players } from '../data/players'
import { errorMessage } from '../data/save'
import { beforeLeave } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const stayId = ref('')
const goneId = ref('')
const summary = shallowRef<MergeSummary>()
const busy = ref('') // what it is doing
const merging = ref(false)
const stopped = ref(false)
const error = ref('')
const dialog = useTemplateRef('dialog')

const stay = computed(() => playerById(stayId.value))
const gone = computed(() => playerById(goneId.value))

const choices = computed(() => [
  { key: 'stay' as const, title: text.merge.stay, id: stayId, otherId: goneId.value },
  { key: 'gone' as const, title: text.merge.gone, id: goneId, otherId: stayId.value },
])

const refusal = computed(() => {
  if (!stay.value || !gone.value) return ''
  if (bothHaveAccess([stayId.value, goneId.value])) return text.merge.bothHaveAccess
  return summary.value?.together ? text.merge.together(summary.value.together) : ''
})

watch([stayId, goneId], () => {
  summary.value = undefined
  stopped.value = false
  error.value = ''
})

// Going to another page is fine, the work goes on. Closing the tab stops it.
beforeLeave((to) => !to && merging.value)

function accountsOf(playerId: string) {
  const accounts = members.items.filter((member) => member.playerId === playerId)
  if (!accounts.length) return [text.merge.noAccount]
  return accounts.map(({ name, email, role }) =>
    (role === 'pending' ? text.merge.revokedAccount : text.merge.account)(name || email),
  )
}

function countsOf(who: 'stay' | 'gone') {
  const found = summary.value?.[who]
  if (!found) return ''
  return text.merge.counts(found.length, found.flatMap(({ plays }) => plays).length)
}

async function check() {
  if (busy.value) return
  busy.value = text.maintenance.checking
  error.value = ''
  try {
    summary.value = await summarizeMerge(stayId.value, goneId.value)
  } catch (reason) {
    error.value = errorMessage(reason)
  }
  busy.value = ''
}

async function merge() {
  if (busy.value || !(await dialog.value!.ask())) return
  const message = text.merge.merged(gone.value!.name, stay.value!.name)
  busy.value = text.merge.starting
  merging.value = true
  stopped.value = false
  error.value = ''
  try {
    await mergePlayers(stayId.value, goneId.value, (session, count) => {
      busy.value = text.merge.progress(session, count)
    })
    goneId.value = ''
    showToast(message)
  } catch (reason) {
    error.value = errorMessage(reason)
    stopped.value = true
  }
  summary.value = undefined // outdated
  merging.value = false
  busy.value = ''
}
</script>

<template>
  <PageHeader :title="text.merge.title" back="/beheer" />
  <p>{{ text.merge.intro }}</p>
  <LiveContent :list="members">
    <LiveContent :list="players">
      <div class="choices" :inert="!!busy">
        <PlayerChoice
          v-for="{ key, title, id, otherId } in choices"
          :key
          v-model="id.value"
          :title
          :players="players.items.filter((player) => player.id !== otherId)"
        >
          <p v-for="line in accountsOf(id.value)" :key="line" class="small">{{ line }}</p>
          <p v-if="summary" class="small">{{ countsOf(key) }}</p>
        </PlayerChoice>
      </div>

      <!-- After a lost answer it can turn out to be done: then this player is gone. -->
      <div v-if="stay && gone" class="stack">
        <p v-if="refusal && !merging" class="error" role="alert">{{ refusal }}</p>
        <p v-if="error" class="error" role="alert">
          {{ error }}<template v-if="stopped">{{ ' ' + text.merge.stopped }}</template>
        </p>
        <p v-if="!refusal || busy" :class="{ small: !busy }" role="status">
          {{ busy || text.maintenance.noLogging }}
        </p>
        <button v-if="summary && !refusal" type="button" :aria-disabled="!!busy" @click="merge">
          {{ text.merge.merge }}
        </button>
        <button v-else-if="!refusal" type="button" :aria-disabled="!!busy" @click="check">
          {{ stopped ? text.maintenance.checkAgain : text.maintenance.check }}
        </button>
      </div>
    </LiveContent>
  </LiveContent>

  <ConfirmDialog
    v-if="stay && gone"
    ref="dialog"
    :title="text.merge.confirmTitle(gone.name, stay.name)"
    :text="text.merge.confirmText(gone.name, stay.name, countsOf('gone'))"
    :confirm="text.merge.merge"
  />
</template>

<style scoped>
.choices {
  display: grid;
  gap: 1.5rem;
}

.stack > button {
  justify-self: start;
}

@media (min-width: 48rem) {
  .choices {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
