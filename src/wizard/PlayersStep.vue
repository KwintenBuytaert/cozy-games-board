<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import LiveContent from '../components/LiveContent.vue'
import PlayerToggleList from '../components/PlayerToggleList.vue'
import { gameById } from '../data/games'
import { players } from '../data/players'
import { errorMessage } from '../data/save'
import { addParticipants, followParticipants } from '../data/sessions'
import { text } from '../text'
import StepFooter from './StepFooter.vue'
import { choosePlayers, minimumPlayers, problemOf, type Draft } from './steps'

const props = defineProps<{ draft: Draft }>()
const emit = defineEmits<{ next: [] }>()

const participants = followParticipants(() => props.draft.sessionId)
const present = computed(() => new Set(participants.items.map(({ id }) => id)))

const chosen = computed({
  get: () => props.draft.playerIds,
  set: (ids) => choosePlayers(props.draft, ids),
})

// Someone who isn't in the session yet can be chosen too. They are added when the step continues, so
// a tap by mistake adds nobody.
const everyone = ref(false)
const seen = ref<string[]>([]) // stays in the list when someone changes their mind
const candidates = computed(() => {
  const inSession = players.items.filter(({ id }) => present.value.has(id))
  const others = players.items.filter(
    ({ id }) => !present.value.has(id) && (everyone.value || seen.value.includes(id)),
  )
  return [...inSession, ...others]
})

watch(
  () => (participants.loading ? [] : chosen.value.filter((id) => !present.value.has(id))),
  (outsiders) => {
    props.draft.outsiders = outsiders
    seen.value = [...new Set([...seen.value, ...outsiders])]
  },
  { immediate: true },
)

const list = useTemplateRef('list')
defineExpose({ dirty: computed(() => !!list.value?.dirty) })

const problem = computed(() => problemOf(props.draft, 'spelers'))
const warning = computed(() => {
  const game = gameById(props.draft.gameId)
  const count = chosen.value.length
  if (!game || (count >= game.minPlayers && count <= game.maxPlayers)) return ''
  const range = text.games.players(game.minPlayers, game.maxPlayers)
  return text.wizard.playerCountWarning(range, count)
})
const hint = computed(() => {
  if (problem.value === 'too-few-players') {
    return text.wizard.chooseMinimum(minimumPlayers(props.draft))
  }
  return [warning.value, problem.value && text.wizard.outsidersHint].filter(Boolean).join(' ')
})

const saving = ref(false)
const error = ref('')

async function next() {
  error.value = ''
  if (props.draft.outsiders.length) {
    saving.value = true
    try {
      await addParticipants(props.draft.sessionId, props.draft.outsiders)
      props.draft.outsiders = []
    } catch (reason) {
      error.value = errorMessage(reason) // the choice stays, so trying again is enough
      return
    } finally {
      saving.value = false
    }
  }
  emit('next')
}
</script>

<template>
  <LiveContent :list="participants">
    <LiveContent :list="players">
      <PlayerToggleList
        ref="list"
        v-model="chosen"
        :players="candidates"
        :empty="text.sessions.noPlayers"
      />
      <button v-if="!everyone" type="button" class="quiet" @click="everyone = true">
        {{ text.wizard.showEveryone }}
      </button>
      <StepFooter
        :hint
        :error
        :blocked="problem === 'too-few-players'"
        :busy="saving"
        @next="next"
      />
    </LiveContent>
  </LiveContent>
</template>

<style scoped>
.quiet {
  align-self: start;
}
</style>
