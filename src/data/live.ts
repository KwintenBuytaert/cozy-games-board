import { shallowReactive, watch } from 'vue'
import { collection, onSnapshot } from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'

export interface LiveList<T> {
  items: T[]
  loading: boolean
  failed: boolean // stays so until the page is reloaded
}

/**
 * Follows a whole collection while `active` is true. Forgets everything when that ends, for example
 * on sign-out. `LiveContent.vue` shows the loading and error state.
 */
export function liveList<T extends { id: string }>(
  name: string,
  active: () => boolean,
  order: (a: T, b: T) => number,
): LiveList<T> {
  const list = shallowReactive<LiveList<T>>({ items: [], loading: true, failed: false })

  watch(
    () => (active() ? account.uid : ''),
    (uid, _, onCleanup) => {
      Object.assign(list, { items: [], loading: true, failed: false })
      if (!uid) return
      const stop = onSnapshot(
        collection(db, name),
        (snapshot) => {
          list.items = snapshot.docs
            .map((entry) => ({ ...entry.data(), id: entry.id }) as T)
            .sort(order)
          list.loading = false
        },
        (error) => {
          console.error(`Could not load ${name}`, error)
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
