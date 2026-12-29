import { computed } from 'vue'
import { collection, doc, getDocsFromServer } from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { compareNames } from '../format'
import { text } from '../text'
import { liveList } from './live'
import { addPlayer, type PlayerInput } from './players'
import { save, SaveError } from './save'
import type { Member } from './types'

/** All accounts, with their email addresses. Stays empty for anyone but the admin. */
export const members = liveList<Member>(
  'members',
  () => account.status === 'approved' && account.isAdmin,
  (a, b) => compareNames(a.name || a.email, b.name || b.email),
)

export const waitingMembers = computed(() => members.items.filter(({ role }) => role === 'pending'))

/** Whether another account with access uses this player. A revoked account doesn't keep it occupied. */
export function isTaken(playerId: string, memberId: string, all = members.items) {
  return all.some(
    (other) => other.playerId === playerId && other.id !== memberId && other.role !== 'pending',
  )
}

/**
 * Links an account to a player, and gives it access if it was waiting. With `newPlayer`, the player
 * is made in the same step.
 */
export function linkPlayer(member: Member, playerId: string, newPlayer?: PlayerInput) {
  return save(async (transaction) => {
    // The rules can't check this, and a transaction can't read a list.
    const { docs } = await getDocsFromServer(collection(db, 'members'))
    const all = docs.map((entry) => ({ ...entry.data(), id: entry.id }) as Member)
    if (isTaken(playerId, member.id, all)) throw new SaveError(text.admin.playerTaken)

    if (newPlayer) await addPlayer(transaction, playerId, newPlayer)
    transaction.update(
      doc(db, 'members', member.id),
      member.role === 'pending' ? { playerId, role: 'player' } : { playerId },
    )
  })
}

/** Keeps the player, as a suggestion for when this account is approved again. */
export function revokeAccess(member: Member) {
  return save(async (transaction) => {
    transaction.update(doc(db, 'members', member.id), { role: 'pending' })
  })
}
