<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, type Component } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import { currentSession } from '../data/sessions'
import { followKeyboard } from '../keyboard'
import { beforeLeave, go, route } from '../router'
import { text } from '../text'
import CheckStep from '../wizard/CheckStep.vue'
import ChosenGame from '../wizard/ChosenGame.vue'
import {
  draft as currentDraft,
  finishWizard,
  forgetWizard,
  hasChanges,
  savedPlayerIds,
  WIZARD_ROUTE,
  wizardPath,
} from '../wizard/draft'
import GameStep from '../wizard/GameStep.vue'
import LeaderboardStep from '../wizard/LeaderboardStep.vue'
import ModeStep from '../wizard/ModeStep.vue'
import NewGameStep from '../wizard/NewGameStep.vue'
import PlayersStep from '../wizard/PlayersStep.vue'
import ResultStep from '../wizard/ResultStep.vue'
import { furthestStep, nextStep, STEPS, type Step } from '../wizard/steps'

// Every step is an address of its own, so back goes one step back. This page only shows the step and
// moves between them; the draft lives in src/wizard/draft.ts.
type Name = keyof typeof text.wizard.titles

const SCREENS: Record<string, Component> = {
  spel: GameStep,
  'nieuw-spel': NewGameStep,
  spelers: PlayersStep,
  speelwijze: ModeStep,
  resultaat: ResultStep,
  controle: CheckStep,
}

const name = route.params.step as Name
// An extra step belongs to the one it was opened from.
const step: Step = name === 'nieuw-spel' ? 'spel' : (name as Step)
const number = STEPS.indexOf(step) + 1

// The same one as long as this page is open, also when it was just saved.
const draft = currentDraft.value
const playerIds = savedPlayerIds.value

/** Where to go instead: there is no draft, or an earlier step has to be done first. */
function detour() {
  if (name === 'klassement') return playerIds ? undefined : '/'
  if (!draft) return '/'
  const furthest = furthestStep(draft)
  return number && number <= STEPS.indexOf(furthest) + 1 ? undefined : wizardPath(furthest)
}
const elsewhere = detour()
if (!elsewhere && step === 'controle') draft!.reviewed = true
onMounted(() => {
  if (elsewhere) go(elsewhere, { replace: true })
})

const screen = useTemplateRef<{ dirty?: boolean }>('screen')
beforeLeave((to) => !!screen.value?.dirty || (to?.name !== WIZARD_ROUTE && hasChanges()))
onUnmounted(() => {
  if (route.name !== WIZARD_ROUTE) forgetWizard()
})
followKeyboard()

/** The step is complete. For the check that means that the play was saved. */
function next() {
  if (name === 'controle') return finishWizard()
  // Back from the next step skips the form for a new game.
  go(wizardPath(nextStep(draft!, step)), { replace: name !== step })
}

function back() {
  history.back()
}
</script>

<template>
  <template v-if="!elsewhere">
    <template v-if="name === 'klassement'">
      <PageHeader :title="text.wizard.titles.klassement" />
      <p class="muted">{{ currentSession?.name }}</p>
      <div class="step"><LeaderboardStep :player-ids="playerIds!" /></div>
    </template>
    <template v-else>
      <PageHeader :title="text.wizard.titles[name]" :back>
        <template #progress>
          <span class="progress small">
            {{ text.wizard.progress(number, STEPS.length) }}
            <span class="bars" aria-hidden="true">
              <i v-for="bar in STEPS.length" :key="bar" :class="{ on: bar <= number }" />
            </span>
          </span>
        </template>
      </PageHeader>
      <!-- The first step chooses it, and the check lists it. -->
      <ChosenGame v-if="step !== 'spel' && step !== 'controle'" :game-id="draft!.gameId" />
      <div class="step">
        <component :is="SCREENS[name]" ref="screen" :draft @next="next" />
      </div>
    </template>
  </template>
</template>

<style scoped>
.step {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  /* Lets the end of a long list scroll out from behind the keyboard. */
  margin-bottom: max(0px, var(--keyboard, 0px) - var(--bottom-bar));
}

.progress {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.bars {
  display: flex;
  gap: 0.1875rem;
}

.bars i {
  width: 0.875rem;
  height: 0.25rem;
  border-radius: var(--radius-full);
  background: var(--line);
}

.bars .on {
  background: var(--accent);
}
</style>
