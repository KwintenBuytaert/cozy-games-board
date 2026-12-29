import { shallowReactive, watch } from 'vue'
import {
  collection,
  doc,
  onSnapshot,
  type DocumentSnapshot,
  type FirestoreError,
} from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'

export interface LiveList<T> {
  items: T[]
  loading: boolean
  failed: boolean // stays so until the page is reloaded, or another path or person is followed
}

/**
 * Follows a whole collection while `active` is true. Forgets everything when that ends, for example
 * on sign-out. `LiveContent.vue` shows the loading and error state.
 * The path can be a function: when it changes, the old items disappear right away. Called while a
 * component is set up, it stops together with that component.
 */
export function liveList<T extends { id: string }>(
  path: string | (() => string),
  active: () => boolean,
  order: (a: T, b: T) => number = () => 0, // the order of Firestore: by ID
): LiveList<T> {
  return follow<T>(path, active, (currentPath, show, fail) =>
    onSnapshot(
      collection(db, currentPath),
      (snapshot) => show(snapshot.docs.map(toItem<T>).sort(order)),
      fail,
    ),
  )
}

/** The same for a single document, as a list of one. The list is empty if it doesn't exist. */
export function liveDocument<T extends { id: string }>(
  path: string | (() => string),
  active: () => boolean,
): LiveList<T> {
  return follow<T>(path, active, (currentPath, show, fail) =>
    onSnapshot(
      doc(db, currentPath),
      { includeMetadataChanges: true },
      (snapshot) => {
        // "Not there" from the copy on this device can be outdated, so wait for the server.
        if (!snapshot.exists() && snapshot.metadata.fromCache && navigator.onLine) return
        show(snapshot.exists() ? [toItem<T>(snapshot)] : [])
      },
      fail,
    ),
  )
}

function follow<T>(
  path: string | (() => string),
  active: () => boolean,
  listen: (
    path: string,
    show: (items: T[]) => void,
    fail: (error: FirestoreError) => void,
  ) => () => void,
) {
  const list = shallowReactive<LiveList<T>>({ items: [], loading: true, failed: false })

  watch(
    [() => (active() ? account.uid : ''), () => (typeof path === 'string' ? path : path())],
    ([uid, currentPath], _, onCleanup) => {
      Object.assign(list, { items: [], loading: true, failed: false })
      if (!uid) return
      const stop = listen(
        currentPath,
        (items) => {
          list.items = items
          list.loading = false
        },
        (error) => {
          console.error(`Could not load ${currentPath}`, error)
          list.loading = false
          list.failed = true
        },
      )
      onCleanup(stop)
    },
    { immediate: true, flush: 'sync' },
  )

  return list
}

export function toItem<T>(snapshot: DocumentSnapshot) {
  return { ...snapshot.data(), id: snapshot.id } as T
}
