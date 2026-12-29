// The one play that is being filled in. It lives outside the pages, so every step shows the same one.
import { reactive, shallowRef, watch } from 'vue'
import { account } from '../account'
import { gameById } from '../data/games'
import { newPlayId } from '../data/plays'
import { chooseSession } from '../data/sessions'
import type { Play } from '../data/types'
import { go, goFrom, historyEntry } from '../router'
import { draftFromPlay, emptyDraft, type Draft } from './steps'

export const WIZARD_ROUTE = 'log-play'

export const wizardPath = (step: string) => `/nieuw/${step}`

/** Missing outside the wizard. Only openWizard() makes one, so going back never does. */
export const draft = shallowRef<Draft>()

/** Who played, for the leaderboard after saving. */
export const savedPlayerIds = shallowRef<string[]>()

let firstVersion = ''
let firstEntry = 0

/**
 * Starts with a new play, or at the check of a stored one to correct it. The play stays in this
 * session, whatever happens to the current one.
 */
export function openWizard(sessionId: string, { play, replace }: { play?: Play; replace?: boolean } = {}) {
  draft.value = reactive(
    play
      ? draftFromPlay(play, sessionId, gameById(play.gameId)?.modes ?? [play.mode])
      : emptyDraft(newPlayId(sessionId), sessionId),
  )
  savedPlayerIds.value = undefined
  firstVersion = JSON.stringify(draft.value)
  go(wizardPath(play ? 'controle' : 'spel'), { replace })
  firstEntry = historyEntry()
}

export function hasChanges() {
  return !!draft.value && JSON.stringify(draft.value) !== firstVersion
}

/** After saving: shows the leaderboard in place of all steps, so back skips them. */
export function finishWizard() {
  const { sessionId, playerIds } = draft.value!
  draft.value = undefined
  savedPlayerIds.value = [...playerIds]
  chooseSession(sessionId)
  goFrom(firstEntry, wizardPath('klassement'))
}

export function forgetWizard() {
  draft.value = undefined
  savedPlayerIds.value = undefined
}

// Not for the next person on this device.
watch(() => account.uid, forgetWizard, { flush: 'sync' })
