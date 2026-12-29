import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

// `npm run dev:local` uses this mode: a local Firebase with test accounts, no real data.
const local = import.meta.env.MODE === 'emulator'

const app = initializeApp(
  local
    ? { apiKey: 'local', authDomain: 'localhost', projectId: 'demo-cozy-games-board' }
    : {
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
        appId: import.meta.env.VITE_FIREBASE_APP_ID,
      },
)

export const auth = getAuth(app)

// Keeps data on the device, so the app works offline and syncs later. The local
// Firebase starts empty each time, so there an old copy would only get in the way.
export const db = initializeFirestore(
  app,
  local ? {} : { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
)

if (local) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}
