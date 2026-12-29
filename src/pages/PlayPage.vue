<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import DetailList, { type Detail } from '../components/DetailList.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import ResultList from '../components/ResultList.vue'
import SideLabel from '../components/SideLabel.vue'
import { gameById, games } from '../data/games'
import { players } from '../data/players'
import { followPlay, savePlay } from '../data/plays'
import { errorMessage } from '../data/save'
import {
  chooseSession,
  currentSession,
  inSession,
  mySessions,
  sessionById,
} from '../data/sessions'
import { formatDateTime } from '../format'
import { goBack, restoreScroll, route } from '../router'
import { text } from '../text'
import { showToast } from '../toast'
import { openWizard } from '../wizard/draft'

// The address can name the session. Otherwise it is the current one.
const { id } = route.params
const { sessie } = route.query
const sessionId = computed(() => sessie ?? currentSession.value?.id ?? '')

const found = followPlay(() => sessionId.value, id)
const play = computed(() => found.items[0])

// Only after it is certain, and the same for a session of others: that reveals nothing.
const missing = computed(() => {
  if (!sessionId.value) return !mySessions.value.loading
  const access = inSession(sessionId.value)
  return access === false || (!!access && !found.loading && !found.failed && !play.value)
})

watch(
  () => !!sessie && inSession(sessie),
  (access) => {
    if (access && sessie !== currentSession.value?.id) chooseSession(sessie)
  },
  { immediate: true },
)

// After going back, for example from a player. The page is empty until everything is there.
watch(() => found.loading || games.loading || players.loading, restoreScroll, { flush: 'post' })

const gameName = computed(() => {
  if (!play.value || games.loading) return ''
  return gameById(play.value.gameId)?.name ?? text.history.unknownGame
})

const details = computed<Detail[]>(() => {
  if (!play.value) return []
  const { gameId, mode, playedAt, createdAt, updatedAt } = play.value
  const lines: Detail[] = [
    { label: text.history.game, value: gameName.value, path: `/spellen/${gameId}` },
    { label: text.history.playedAt, value: formatDateTime(playedAt.toDate()) },
    { label: text.history.session, value: sessionById(sessionId.value)?.name ?? '' },
    { label: text.history.mode, value: text.games.modeNames[mode] },
    { label: text.history.loggedAt, value: formatDateTime(createdAt.toDate()) },
  ]
  if (!updatedAt.isEqual(createdAt)) {
    lines.push({ label: text.history.changedAt, value: formatDateTime(updatedAt.toDate()) })
  }
  return lines
})

const deleteDialog = useTemplateRef('deleteDialog')
const deleting = ref(false)
const error = ref('')

const deleteText = computed(() =>
  play.value
    ? text.history.deleteText(gameName.value, formatDateTime(play.value.playedAt.toDate()))
    : '',
)

async function remove() {
  // What is on screen now, even if someone else changes it before the answer.
  const { updatedAt } = play.value!
  error.value = ''
  if (deleting.value || !(await deleteDialog.value!.ask())) return
  deleting.value = true
  try {
    const { status } = await savePlay(sessionId.value, id, { type: 'delete', openedAt: updatedAt })
    if (status === 'saved') {
      showToast(text.history.deleted)
      if (route.params.id === id) goBack('/')
      return // stays busy until this page is gone
    }
    error.value = text.history.changedByOther
  } catch (reason) {
    error.value = errorMessage(reason)
  }
  deleting.value = false
}
</script>

<template>
  <PageHeader
    :title="gameName || text.history.play"
    :link="gameName && play ? `/spellen/${play.gameId}` : undefined"
    back="/"
  >
    <template v-if="play" #action>
      <button type="button" class="quiet" @click="openWizard(sessionId, { play })">
        {{ text.history.edit }}
      </button>
    </template>
  </PageHeader>

  <!-- While deleting, the play disappears just before this page does. -->
  <template v-if="missing && !deleting">
    <p>{{ text.history.notFound }}</p>
    <a class="button quiet list-link" href="#/">{{ text.history.toList }}</a>
  </template>
  <LiveContent v-else :list="found">
    <LiveContent v-if="play" :list="games">
      <LiveContent :list="players">
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <section class="stack">
          <h2>{{ text.history.result }}</h2>
          <div v-if="play.mode === 'coop'" class="together">
            <strong>
              {{ play.sides[0].position === 1 ? text.history.wonTogether : text.history.lostTogether }}
            </strong>
            <SideLabel :player-ids="play.playerIds" linked />
          </div>
          <ResultList v-else :sides="play.sides" linked />
        </section>
        <DetailList :details />
        <button type="button" class="quiet error delete" :aria-disabled="deleting" @click="remove">
          {{ text.history.delete }}
        </button>
      </LiveContent>
    </LiveContent>
  </LiveContent>

  <ConfirmDialog
    ref="deleteDialog"
    :title="text.history.deleteTitle"
    :text="deleteText"
    :confirm="text.history.delete"
  />
</template>

<style scoped>
.together {
  display: grid;
  gap: 0.5rem;
}

.delete,
.list-link {
  justify-self: start;
}
</style>
