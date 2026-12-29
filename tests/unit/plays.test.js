import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatScore, parseScore, sameContent } from '../../src/plays.ts'
import {
  addTeam,
  assignTeam,
  chooseGame,
  choosePlayers,
  confirmOrder,
  contentOfDraft,
  draftFromPlay,
  emptyDraft,
  furthestStep,
  nextStep,
  offeredModes,
  problemOf,
} from '../../src/wizard/steps.ts'

const side = (id, score, position) => ({ playerIds: [id], score, position })
const catan = { id: 'catan', scoring: 'highest', modes: ['solo'] }
const azul = { id: 'azul', scoring: 'order', modes: ['solo', 'coop'] }

function filledDraft(game = catan, playerIds = ['ada', 'pip', 'noor']) {
  const draft = emptyDraft('play', 'session', new Date('2026-12-29T20:00:00Z'))
  chooseGame(draft, game)
  choosePlayers(draft, playerIds)
  return draft
}

test('compares what a play says, not who saved it', () => {
  const play = {
    gameId: 'catan',
    mode: 'solo',
    scoring: 'highest',
    playedAt: new Date(1000),
    sides: [side('ada', 5, 1), side('pip', 3, 2), side('noor', 3, 2)],
  }
  const same = (changes) => sameContent(play, { ...play, ...changes })
  const [ada, pip, noor] = play.sides
  assert.ok(same({ playedAt: new Date(1000), updatedBy: 'someone' }))
  assert.ok(same({ sides: [ada, noor, pip] })) // they share a place
  assert.ok(!same({ gameId: 'azul' }))
  assert.ok(!same({ mode: 'teams' }))
  assert.ok(!same({ scoring: 'lowest' }))
  assert.ok(!same({ playedAt: new Date(2000) }))
  assert.ok(!same({ sides: [side('ada', 6, 1), pip, noor] }))
  assert.ok(!same({ sides: [ada, pip] }))
})

test('reads scores with a comma or a point, and tells empty from wrong', () => {
  const cases = { '12,5': 12.5, '12.5': 12.5, '-3': -3, '−3': -3, ' 7 ': 7, ',5': 0.5, '-0': 0, '': null }
  for (const [typed, score] of Object.entries(cases)) assert.equal(parseScore(typed), score, typed)
  for (const typed of ['-', ',', '1,2,3', '12a', '1e5']) assert.equal(parseScore(typed), undefined)
  assert.equal(formatScore(-1234.5), '-1234,5')
})

test('goes one step at a time, and after the check straight back to it', () => {
  const draft = emptyDraft('play', 'session')
  assert.equal(furthestStep(draft), 'spel')
  chooseGame(draft, catan)
  assert.equal(draft.mode, 'solo') // the only one
  assert.deepEqual(offeredModes(draft), ['solo', 'teams'])
  choosePlayers(draft, ['ada', 'pip'])
  assert.equal(nextStep(draft, 'spelers'), 'speelwijze')
  assert.equal(furthestStep(draft), 'resultaat')
  for (const each of draft.solo) each.score = 1
  assert.equal(furthestStep(draft), 'controle')

  draft.reviewed = true
  assert.equal(nextStep(draft, 'spelers'), 'controle')
  choosePlayers(draft, ['ada', 'pip', 'noor'])
  assert.equal(nextStep(draft, 'spelers'), 'resultaat') // a score is missing
  draft.outsiders = ['noor']
  assert.equal(furthestStep(draft), 'spelers')
})

test('another choice of players or game keeps what still fits', () => {
  const draft = filledDraft()
  draft.solo[0].score = 9
  assignTeam(draft, 'ada', '1')
  assignTeam(draft, 'pip', '2')
  choosePlayers(draft, ['ada', 'noor', 'mila'])
  assert.deepEqual(draft.solo.map(({ key, score }) => [key, score]), [['ada', 9], ['noor', null], ['mila', null]])
  assert.deepEqual(draft.teams.map(({ playerIds }) => playerIds), [['ada'], []])

  chooseGame(draft, azul)
  assert.equal(draft.mode, 'solo')
  assert.equal(draft.scoring, 'order')
  chooseGame(draft, { id: 'pandemic', scoring: 'order', modes: ['coop'] })
  assert.equal(draft.mode, 'coop')
})

test('a game starts with its default mode, unless someone chose another', () => {
  const hanabi = { id: 'hanabi', scoring: 'highest', modes: ['coop', 'solo'] }
  const draft = filledDraft(azul)
  assert.equal(draft.mode, 'solo')
  chooseGame(draft, hanabi)
  assert.equal(draft.mode, 'coop')

  draft.mode = 'teams' // by hand; every game offers it
  chooseGame(draft, azul)
  assert.equal(draft.mode, 'teams')

  draft.mode = 'solo' // the default, but the play is already complete
  draft.reviewed = true
  chooseGame(draft, hanabi)
  assert.equal(draft.mode, 'solo')
})

test('one player is enough only when they can play cooperatively', () => {
  assert.equal(problemOf(filledDraft(catan, ['ada']), 'spelers'), 'too-few-players')
  const draft = filledDraft(azul, ['ada'])
  assert.equal(problemOf(draft, 'spelers'), undefined)
  draft.mode = 'solo'
  assert.equal(problemOf(draft, 'speelwijze'), 'needs-two-players')
  draft.mode = 'coop'
  draft.won = false
  assert.deepEqual(contentOfDraft(draft).sides, [{ playerIds: ['ada'], score: null, position: 2 }])
})

test('teams need everyone, and nobody in an empty team', () => {
  const draft = filledDraft()
  draft.mode = 'teams'
  assignTeam(draft, 'ada', '1')
  assignTeam(draft, 'pip', '1')
  assert.equal(problemOf(draft, 'speelwijze'), 'unassigned')
  assignTeam(draft, 'noor', '1')
  assert.equal(problemOf(draft, 'speelwijze'), 'empty-team')
  assignTeam(draft, 'noor', '2')
  assert.equal(problemOf(draft, 'speelwijze'), undefined)
  addTeam(draft)
  assert.equal(problemOf(draft, 'speelwijze'), 'empty-team')
})

test('an order is asked again when the sides change', () => {
  const draft = filledDraft(azul)
  draft.mode = 'solo'
  assert.equal(problemOf(draft, 'resultaat'), 'order-not-seen')
  confirmOrder(draft)
  draft.solo.reverse()
  assert.equal(problemOf(draft, 'resultaat'), undefined)
  choosePlayers(draft, ['ada', 'pip'])
  assert.equal(problemOf(draft, 'resultaat'), 'order-not-seen')
})

test('a stored play can be opened and gives the same play back', () => {
  const time = (ms) => ({ toDate: () => new Date(ms) })
  const plays = [
    { mode: 'solo', scoring: 'lowest', sides: [side('pip', 1, 1), side('ada', 4, 2)] },
    { mode: 'coop', scoring: 'order', sides: [{ playerIds: ['ada', 'pip'], score: null, position: 2 }] },
    {
      mode: 'teams',
      scoring: 'highest',
      sides: [
        { playerIds: ['pip'], score: 8, position: 1 },
        { playerIds: ['ada', 'noor'], score: 2, position: 2 },
      ],
    },
  ]
  for (const play of plays) {
    const playerIds = play.sides.flatMap((each) => each.playerIds)
    const stored = { id: 'p', gameId: 'catan', playerIds, playedAt: time(5), updatedAt: time(6), ...play }
    const draft = draftFromPlay(stored, 'session', ['solo'])
    assert.equal(furthestStep(draft), 'controle')
    // Choosing the same game keeps the scoring of back then.
    chooseGame(draft, catan)
    assert.ok(sameContent(contentOfDraft(draft), { ...stored, playedAt: new Date(5) }), play.mode)
  }
})
