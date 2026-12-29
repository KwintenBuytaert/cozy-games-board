// The one play that is being filled in. It lives outside the pages, so every step shows the same one.
import { reactive, shallowRef, watch } from 'vue'
import { account } from '../account'
import { gameById } from '../data/games'
import { newPlayId } from '../data/plays'
import { chooseSession } from '../data/sessions'
import type { Play } from '../data/types'
import { playPath } from '../plays'
import { go, goFrom, historyEntry } from '../router'
import { text } from '../text'
import { showToast } from '../toast'
import { draftFromPlay, emptyDraft, type Draft } from './steps'

export const WIZARD_ROUTE = 'log-play'

export const wizardPath = (step: string) => `/nieuw/${step}`

/** Missing outside the wizard. Only openWizard() makes one, so going back never does. */
export const draft = shallowRef<Draft>()

/** Who played, for the leaderboard after saving. */
export const savedPlayerIds = shallowRef<string[]>()

let firstVersion = ''
let correcting = false
// The history entry to end on, so that back skips all steps: the first step, or for a correction the
// page of the play, where it started.
let lastEntry = 0

/**
 * Starts with a new play, or from the page of a stored one at the check, to correct it. The play stays
 * in this session, whatever happens to the current one.
 */
export function openWizard(sessionId: string, { play, replace }: { play?: Play; replace?: boolean } = {}) {
  draft.value = reactive(
    play
      ? draftFromPlay(play, sessionId, gameById(play.gameId)?.modes ?? [play.mode])
      : emptyDraft(newPlayId(sessionId), sessionId),
  )
  savedPlayerIds.value = undefined
  firstVersion = JSON.stringify(draft.value)
  correcting = !!play
  const opener = historyEntry()
  go(wizardPath(play ? 'controle' : 'spel'), { replace })
  lastEntry = play ? opener : historyEntry()
}

export function hasChanges() {
  return !!draft.value && JSON.stringify(draft.value) !== firstVersion
}

/** After saving: shows the leaderboard, or the play that was corrected. */
export function finishWizard() {
  const { sessionId, playId, playerIds } = draft.value!
  chooseSession(sessionId)
  if (correcting) {
    showToast(text.history.saved)
    return leaveWizard(playPath(sessionId, playId))
  }
  savedPlayerIds.value = [...playerIds]
  leaveWizard(wizardPath('klassement'))
}

/** Opens a page in place of all steps, without asking about what was filled in. */
export function leaveWizard(path: string) {
  draft.value = undefined
  goFrom(lastEntry, path)
}

export function forgetWizard() {
  draft.value = undefined
  savedPlayerIds.value = undefined
}

// Not for the next person on this device.
watch(() => account.uid, forgetWizard, { flush: 'sync' })
