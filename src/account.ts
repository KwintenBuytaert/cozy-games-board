import { reactive } from 'vue'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import { text } from './text'

export type Role = 'pending' | 'player' | 'admin'

type Status =
  | 'loading'
  | 'signed-out'
  | 'offline' // signed in, but this device has never loaded the member's role
  | 'pending'
  | 'unlinked' // approved, but not linked to a player; the admin skips this
  | 'approved'
  | 'failed'

export const account = reactive({
  status: 'loading' as Status,
  uid: '',
  name: '',
  isAdmin: false,
  playerId: '', // can only be empty for the admin, once approved
  error: '',
})

let stopWatching: (() => void) | undefined

onAuthStateChanged(auth, (user) => {
  stopWatching?.()
  stopWatching = undefined
  account.uid = user?.uid ?? ''
  account.name = user?.displayName ?? user?.email ?? ''
  account.isAdmin = false
  account.playerId = ''
  account.status = user ? 'loading' : 'signed-out'
  if (user) stopWatching = watchRole(user)
})

function watchRole(user: User) {
  const member = doc(db, 'members', user.uid)
  let requested = false

  const fail = (error: unknown) => {
    console.error('Could not load the account', error)
    account.isAdmin = false
    account.status = 'failed'
  }

  return onSnapshot(
    member,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.exists()) {
        const { role, playerId = '' } = snapshot.data() as { role: Role; playerId?: string }
        account.isAdmin = role === 'admin'
        account.playerId = playerId
        account.status = statusFor(role, playerId)
      } else if (snapshot.metadata.fromCache) {
        account.status = 'offline'
      } else if (!requested) {
        // First visit: ask for access. An admin approves it.
        requested = true
        setDoc(member, {
          name: (user.displayName ?? '').slice(0, 100),
          email: user.email,
          role: 'pending',
          createdAt: serverTimestamp(),
        }).catch(fail)
      }
    },
    fail,
  )
}

function statusFor(role: Role, playerId: string): Status {
  if (role === 'admin') return 'approved'
  if (role !== 'player') return 'pending'
  return playerId ? 'approved' : 'unlinked'
}

export async function signIn() {
  account.error = ''
  auth.languageCode = 'nl' // for Google's own window
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInWithPopup(auth, provider)
  } catch (error) {
    account.error = signInMessage((error as { code?: string }).code)
    if (account.error) console.error('Sign-in failed', error)
  }
}

export function signOut() {
  return firebaseSignOut(auth)
}

function signInMessage(code?: string) {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return ''
    case 'auth/popup-blocked':
      return text.account.popupBlocked
    case 'auth/network-request-failed':
      return text.account.noConnection
    case 'auth/unauthorized-domain':
      return text.account.unauthorizedDomain
    default:
      return text.account.signInFailed
  }
}
