// The rules of the wizard: what a draft holds, what stays valid after a change, and which step can
// continue. No Vue and no Firebase here.
import type { Game, Play } from '../data/types.ts'
import type { PlayContent } from '../plays.ts'
import {
  checkSides,
  MODES,
  rankSides,
  type Mode,
  type Scoring,
  type Side,
  type UnrankedSide,
} from '../scoring.ts'

/** In order. The names are also the addresses: '/nieuw/spelers'. */
export const STEPS = ['spel', 'spelers', 'speelwijze', 'resultaat', 'controle'] as const
export type Step = (typeof STEPS)[number]

/** What still has to happen in a step. */
export type Problem =
  | 'no-game'
  | 'too-few-players'
  | 'not-in-session' // someone was chosen who still has to be added to the session
  | 'no-mode'
  | 'needs-two-players'
  | 'unassigned'
  | 'empty-team'
  | 'order-not-seen'
  | 'missing-score'
  | 'no-outcome'
  | 'no-time'

export interface DraftSide extends UnrankedSide {
  key: string // stays the same while a team changes
}

export interface Draft {
  playId: string
  sessionId: string
  openedAt?: Play['updatedAt'] // only when it corrects a stored play
  reviewed: boolean // the check was reached, so a change goes straight back to it
  gameId: string
  gameModes: Mode[]
  scoring: Scoring // of the game at the time it was chosen
  playerIds: string[]
  outsiders: string[] // chosen, but not in the session yet
  mode: Mode | null
  // Both are kept, so that trying another mode loses nothing. Without points, their order is the
  // result, with the winner first.
  solo: DraftSide[]
  teams: DraftSide[]
  orderSeen: string // the sides for which someone confirmed the order
  won: boolean | null // cooperative
  playedAt: Date | null
}

export function emptyDraft(playId: string, sessionId: string, playedAt = new Date()): Draft {
  return {
    playId,
    sessionId,
    reviewed: false,
    gameId: '',
    gameModes: [],
    scoring: 'order',
    playerIds: [],
    outsiders: [],
    mode: null,
    solo: [],
    teams: [emptyTeam('1'), emptyTeam('2')],
    orderSeen: '',
    won: null,
    playedAt,
  }
}

/** To correct a stored play. `gameModes` are the modes that its game lists now. */
export function draftFromPlay(play: Play, sessionId: string, gameModes: Mode[]): Draft {
  const { mode, scoring, gameId, playerIds, sides } = play
  const own = (keyOf: (side: Side, index: number) => string) =>
    sides.map((side, index) => ({
      key: keyOf(side, index),
      playerIds: [...side.playerIds],
      score: side.score,
    }))
  const draft: Draft = {
    ...emptyDraft(play.id, sessionId, play.playedAt.toDate()),
    openedAt: play.updatedAt,
    reviewed: true,
    gameId,
    gameModes: [...new Set([...gameModes, mode])],
    scoring,
    playerIds: [...playerIds],
    mode,
    solo: mode === 'solo' ? own((side) => side.playerIds[0]) : playerIds.map(soloSide),
    won: mode === 'coop' ? sides[0].position === 1 : null,
  }
  if (mode === 'teams') draft.teams = own((_, index) => String(index + 1))
  confirmOrder(draft)
  return draft
}

// Changing something keeps what still fits

/**
 * Starts with the default mode of the game, which is its first one. A mode that someone chose stays, if
 * this game has it too. Choosing the same game again changes nothing, so an older play keeps its scoring.
 */
export function chooseGame(draft: Draft, game: Pick<Game, 'id' | 'scoring' | 'modes'>) {
  if (game.id === draft.gameId) return
  const chosen = draft.reviewed || draft.mode !== draft.gameModes[0] ? draft.mode : null
  draft.gameId = game.id
  draft.gameModes = [...game.modes]
  draft.scoring = game.scoring
  draft.mode = offeredModes(draft).find((mode) => mode === chosen) ?? game.modes[0]
}

export function choosePlayers(draft: Draft, playerIds: string[]) {
  draft.playerIds = playerIds
  draft.outsiders = draft.outsiders.filter((id) => playerIds.includes(id))
  const known = draft.solo.flatMap((side) => side.playerIds)
  draft.solo = [
    ...draft.solo.filter(({ key }) => playerIds.includes(key)),
    ...playerIds.filter((id) => !known.includes(id)).map(soloSide),
  ]
  for (const team of draft.teams) {
    team.playerIds = team.playerIds.filter((id) => playerIds.includes(id))
  }
}

/** Also takes the player out of their previous team. */
export function assignTeam(draft: Draft, playerId: string, teamKey: string) {
  for (const team of draft.teams) {
    team.playerIds = team.playerIds.filter((id) => id !== playerId)
    if (team.key === teamKey) team.playerIds.push(playerId)
  }
}

export function addTeam(draft: Draft) {
  const highest = Math.max(...draft.teams.map(({ key }) => Number(key)))
  draft.teams.push(emptyTeam(String(highest + 1)))
}

/** Its players have to be divided again. */
export function removeTeam(draft: Draft, teamKey: string) {
  draft.teams = draft.teams.filter(({ key }) => key !== teamKey)
}

/** The new order of the sides, with the winner first. */
export function reorderSides(draft: Draft, sides: DraftSide[]) {
  if (draft.mode === 'teams') draft.teams = sides
  else draft.solo = sides
}

/** Someone looked at the order and it is right. Asked again when the sides change. */
export function confirmOrder(draft: Draft) {
  draft.orderSeen = composition(draft)
}

// Reading a draft

/** The modes of the game, and always teams. */
export function offeredModes({ gameModes }: Draft) {
  return MODES.filter((mode) => mode === 'teams' || gameModes.includes(mode))
}

export function minimumPlayers(draft: Draft) {
  return offeredModes(draft).includes('coop') ? 1 : 2
}

export function sidesOf({ mode, solo, teams, playerIds }: Draft): DraftSide[] {
  if (mode === 'solo') return solo
  if (mode === 'teams') return teams
  return [{ key: 'coop', playerIds, score: null }]
}

/** In a fixed order, also after sorting them by result. */
export function numberedTeams({ teams }: Draft) {
  return [...teams].sort((a, b) => Number(a.key) - Number(b.key))
}

export function unassignedPlayers({ playerIds, teams }: Draft) {
  return playerIds.filter((id) => !teams.some((team) => team.playerIds.includes(id)))
}

/** What still has to happen in this step, or undefined when it is complete. */
export function problemOf(draft: Draft, step: Step): Problem | undefined {
  const { mode, scoring, playerIds } = draft
  switch (step) {
    case 'spel':
      return draft.gameId ? undefined : 'no-game'
    case 'spelers':
      if (playerIds.length < minimumPlayers(draft)) return 'too-few-players'
      return draft.outsiders.length ? 'not-in-session' : undefined
    case 'speelwijze': {
      if (!mode) return 'no-mode'
      if (mode !== 'coop' && playerIds.length < 2) return 'needs-two-players'
      if (mode === 'teams' && unassignedPlayers(draft).length) return 'unassigned'
      const wrong = checkSides(sidesOf(draft), mode, 'order').length
      return wrong ? 'empty-team' : undefined
    }
    case 'resultaat':
      if (!mode) return 'no-outcome'
      if (mode === 'coop') return draft.won === null ? 'no-outcome' : undefined
      if (scoring === 'order') {
        return draft.orderSeen === composition(draft) ? undefined : 'order-not-seen'
      }
      return checkSides(sidesOf(draft), mode, scoring).includes('missing-score')
        ? 'missing-score'
        : undefined
    case 'controle':
      return draft.playedAt ? undefined : 'no-time'
  }
}

/** The first step that isn't complete, and otherwise the check. Later steps can't be opened. */
export function furthestStep(draft: Draft): Step {
  return STEPS.find((step) => step === 'controle' || problemOf(draft, step))!
}

/** One step at a time, until the check was reached. */
export function nextStep(draft: Draft, step: Step): Step {
  return draft.reviewed ? furthestStep(draft) : STEPS[STEPS.indexOf(step) + 1]
}

/** What to save. Only for a complete draft. */
export function contentOfDraft(draft: Draft): PlayContent {
  const { gameId, scoring, won } = draft
  const mode = draft.mode!
  const withPoints = mode !== 'coop' && scoring !== 'order'
  const sides = sidesOf(draft).map(({ playerIds, score }) => ({
    playerIds: [...playerIds],
    score: withPoints ? score : null,
  }))
  return {
    gameId,
    mode,
    scoring,
    playedAt: draft.playedAt!,
    sides:
      mode === 'coop'
        ? sides.map((side) => ({ ...side, position: won ? 1 : 2 }))
        : rankSides(sides, scoring),
  }
}

function soloSide(playerId: string): DraftSide {
  return { key: playerId, playerIds: [playerId], score: null }
}

function emptyTeam(key: string): DraftSide {
  return { key, playerIds: [], score: null }
}

// Who plays with whom, whatever the order.
function composition(draft: Draft) {
  const sides = sidesOf(draft).map((side) => [...side.playerIds].sort().join('+'))
  return `${draft.mode}: ${sides.sort().join(' ')}`
}
