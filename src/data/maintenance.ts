// Tools for the admin: rebuild what is stored about a session from its plays, and make one player of two.
import {
  collection,
  doc,
  getCountFromServer,
  getDocFromServer,
  getDocsFromServer,
  limit,
  query,
  serverTimestamp,
  startAfter,
  where,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { DOCUMENTS_AT_ONCE, inGroups } from '../groups'
import {
  gameRepairs,
  playerRepairs,
  replacePlayer,
  sameData,
  type GameRepair,
  type PlayerRepair,
} from '../maintenance'
import { text } from '../text'
import { toItem } from './live'
import { bothHaveAccess, moveAccounts, readMembers } from './members'
import { mergePlayerPictures } from './pictures'
import { playChanges } from './plays'
import { online, save, SaveError } from './save'
import { addParticipants, removeParticipant } from './sessions'
import type { GameResults, Participant, Play } from './types'

const READ_AT_ONCE = 100

export interface Comparison {
  sessionId: string
  players: PlayerRepair[]
  games: GameRepair[]
  stored: Map<string, DocumentData | undefined> // by path in the session, as it was read
}

interface Presence {
  sessionId: string
  plays: Play[]
}

export interface MergeSummary {
  stay: Presence[]
  gone: Presence[]
  together: number // plays with both of them
}

// Recalculating

/** How many documents comparing will read, besides those of the players and games. */
export function countPlays(sessionId: string) {
  return read(async () => {
    const snapshot = await getCountFromServer(playsOf(sessionId))
    return snapshot.data().count
  })
}

export function compareSession(sessionId: string): Promise<Comparison> {
  return read(async () => {
    // The plays come last. Whatever is saved from here on also changes one of the documents in
    // `stored`, so repairSession() notices it. The other way around, it could undo a new play.
    const [participants, results] = await Promise.all(
      ['participants', 'gameResults'].map((name) => readAll(collection(db, `sessions/${sessionId}/${name}`))),
    )
    const plays = (await readAll(playsOf(sessionId))).map(toItem<Play>)

    const games = gameRepairs(results.map(toItem<GameResults>), plays)
    const stored = new Map<string, DocumentData | undefined>([
      ...games.map(({ gameId }) => [`gameResults/${gameId}`, undefined] as const),
      ...participants.map((entry) => [`participants/${entry.id}`, entry.data()] as const),
      ...results.map((entry) => [`gameResults/${entry.id}`, entry.data()] as const),
    ])
    const players = playerRepairs(participants.map(toItem<Participant>), plays)
    return { sessionId, players, games, stored }
  })
}

/**
 * Writes the correct values. Returns false if anything changed since the comparison: then compare
 * again. What was written before that is correct, so stopping halfway does no harm.
 */
export async function repairSession(comparison: Comparison): Promise<boolean> {
  const { sessionId, players, games } = comparison
  const missing = players.filter((player) => player.missing).map(({ playerId }) => playerId)
  if (missing.length) {
    // The rules only let people start at zero.
    await addParticipants(sessionId, missing)
    return repairSession(await compareSession(sessionId))
  }

  const stored = new Map(comparison.stored)
  // Whole documents, so entries that should be gone do go.
  const corrected: [path: string, data: DocumentData][] = [
    ...players.map(({ playerId, correct }): [string, DocumentData] => {
      const path = `participants/${playerId}`
      return [path, { ...stored.get(path), ...correct }]
    }),
    ...games.map(({ gameId, correct }): [string, DocumentData] => [
      `gameResults/${gameId}`,
      { plays: correct },
    ]),
  ]

  for (const group of inGroups(corrected, DOCUMENTS_AT_ONCE)) {
    const written = await save(async (transaction) => {
      const session = doc(db, 'sessions', sessionId)
      const unchanged = await Promise.all(
        [...stored].map(async ([path, data]) =>
          sameData((await transaction.get(doc(session, path))).data(), data),
        ),
      )
      if (unchanged.includes(false)) return false
      for (const [path, data] of group) transaction.set(doc(session, path), data)
      return true
    })
    if (!written) return false
    for (const [path, data] of group) stored.set(path, data)
  }
  return true
}

// Merging

export async function summarizeMerge(stayId: string, goneId: string): Promise<MergeSummary> {
  const [stay, gone] = await Promise.all([findPlayer(stayId), findPlayer(goneId)])
  const together = gone
    .flatMap(({ plays }) => plays)
    .filter(({ playerIds }) => playerIds.includes(stayId)).length
  return { stay, gone, together }
}

/**
 * Gives everything of one player to another and deletes the first. This takes many transactions. If it
 * stops halfway, both players still exist, and doing it again finishes the job: each step skips what is
 * already done, and a session only drops out of `findPlayer()` after its last step.
 */
export async function mergePlayers(
  stayId: string,
  goneId: string,
  onProgress: (session: number, count: number) => void,
) {
  try {
    const { gone, together } = await summarizeMerge(stayId, goneId)
    if (together) throw new SaveError(text.merge.together(together))
    checkAccess(await read(readMembers))

    for (const [index, presence] of gone.entries()) {
      onProgress(index + 1, gone.length)
      await mergeInSession(presence)
    }

    // Someone may have logged a play with this player meanwhile.
    if ((await findPlayer(goneId)).length) throw new SaveError(text.merge.changed)
    await save(async (transaction) => {
      const members = await readMembers()
      checkAccess(members)
      await mergePlayerPictures(transaction, goneId, stayId)
      moveAccounts(transaction, members, goneId, stayId)
    })
  } finally {
    playChanges.value++
  }

  function checkAccess(members: Awaited<ReturnType<typeof readMembers>>) {
    if (bothHaveAccess([stayId, goneId], members)) throw new SaveError(text.merge.bothHaveAccess)
  }

  async function mergeInSession({ sessionId, plays }: Presence) {
    await addParticipants(sessionId, [stayId])
    for (const group of inGroups(plays, DOCUMENTS_AT_ONCE)) {
      await replaceInPlays(sessionId, group.map(({ id }) => id))
    }
    if (!(await repairSession(await compareSession(sessionId)))) {
      throw new SaveError(text.merge.changed)
    }
    await removeParticipant(sessionId, goneId)
  }

  function replaceInPlays(sessionId: string, playIds: string[]) {
    return save(async (transaction) => {
      const plays = await Promise.all(
        playIds.map((id) => transaction.get(doc(db, 'sessions', sessionId, 'plays', id))),
      )
      for (const play of plays) {
        // Deleted or corrected since they were read.
        if (!play.data()?.playerIds.includes(goneId)) continue
        if (play.data()!.playerIds.includes(stayId)) throw new SaveError(text.merge.together(1))
        const sides = replacePlayer(play.data()!.sides, goneId, stayId)
        transaction.update(play.ref, {
          sides,
          playerIds: sides.flatMap((side) => side.playerIds),
          updatedBy: account.uid,
          updatedAt: serverTimestamp(),
        })
      }
    })
  }
}

/** The sessions that a player is in, with their plays there. Reads each of those plays. */
function findPlayer(playerId: string): Promise<Presence[]> {
  return read(async () => {
    const sessions = await readAll(collection(db, 'sessions'))
    const found = await Promise.all(
      sessions.map(async ({ id: sessionId }) => {
        const [participant, plays] = await Promise.all([
          getDocFromServer(doc(db, 'sessions', sessionId, 'participants', playerId)),
          readAll(query(playsOf(sessionId), where('playerIds', 'array-contains', playerId))),
        ])
        if (!participant.exists() && !plays.length) return []
        return { sessionId, plays: plays.map(toItem<Play>) }
      }),
    )
    return found.flat()
  })
}

function playsOf(sessionId: string) {
  return collection(db, `sessions/${sessionId}/plays`)
}

function read<T>(work: () => Promise<T>) {
  return online(work, text.maintenance.readFailed)
}

/**
 * Reads everything, in parts, so that a long session doesn't have to arrive in one answer. From the
 * server: with an outdated copy from this device, a repair would do damage.
 */
async function readAll(source: Query) {
  const all: QueryDocumentSnapshot[] = []
  for (;;) {
    const next = all.length ? [startAfter(all.at(-1))] : []
    const { docs } = await getDocsFromServer(query(source, ...next, limit(READ_AT_ONCE)))
    all.push(...docs)
    if (docs.length < READ_AT_ONCE) return all
  }
}
