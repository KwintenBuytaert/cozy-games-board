import { shallowReactive, watch } from 'vue'
import { collection, onSnapshot } from 'firebase/firestore'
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
  const list = shallowReactive<LiveList<T>>({ items: [], loading: true, failed: false })

  watch(
    [() => (active() ? account.uid : ''), () => (typeof path === 'string' ? path : path())],
    ([uid, currentPath], _, onCleanup) => {
      Object.assign(list, { items: [], loading: true, failed: false })
      if (!uid) return
      const stop = onSnapshot(
        collection(db, currentPath),
        (snapshot) => {
          list.items = snapshot.docs
            .map((entry) => ({ ...entry.data(), id: entry.id }) as T)
            .sort(order)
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
