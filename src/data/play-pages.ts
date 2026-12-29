import { shallowReactive, shallowRef, watch, type ShallowRef } from 'vue'
import {
  collection,
  FirestoreError,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { account } from '../account'
import { db } from '../firebase'
import { matchesFilters, PAGE_SIZE, timeLimits, type PlayFilters } from '../play-history'
import { keep, recall } from '../router'
import { text } from '../text'
import { playChanges } from './plays'
import type { Play } from './types'

/** A list that loads in parts. */
export interface Pages<T> {
  items: T[]
  loading: boolean
  more: boolean // there may be others after these
  paused: boolean // a lot was read without finding enough: go on only when someone asks for it
  error: string // in Dutch, or ''. What was loaded before stays.
}

export interface PlayQuery {
  sessionId: string
  filters: PlayFilters
}

/** One search. Another one starts with a new object, so a late answer never ends up in it. */
interface Search extends Pages<Play>, PlayQuery {
  key: string
  changes: number
  last?: QueryDocumentSnapshot
  outdated: boolean // came from this device instead of the server, so plays can be missing
}

const MAX_PAGES = 5 // in one go, because each costs PAGE_SIZE reads
const KEPT = 'plays'

/**
 * The plays of a session, newest first, in pages. They aren't live, but load again after saving a play
 * on this device. After going back, the list is there again. Loads nothing while `source` gives undefined.
 */
export function pagePlays(source: () => PlayQuery | undefined) {
  const pages: ShallowRef<Pages<Play> | undefined> = shallowRef()
  let search: Search | undefined

  function start(playQuery: PlayQuery, key: string, count = PAGE_SIZE) {
    search = newSearch(playQuery, key)
    keep(KEPT, search)
    void load(search, count)
  }

  watch(
    [() => JSON.stringify([account.uid, source()]), playChanges],
    ([key, changes]) => {
      const playQuery = source()
      const earlier = recall<Search>(KEPT)
      if (!playQuery) search = undefined
      else if (earlier?.key !== key) start(playQuery, key)
      // As many as before, so that the place where someone was is there again.
      else if (earlier.changes !== changes) start(playQuery, key, earlier.items.length)
      else search = earlier
      pages.value = search
    },
    { immediate: true },
  )

  /** Starts over, for what others changed in the meantime. */
  function reload() {
    if (!search) return
    start(search, search.key, search.items.length)
    pages.value = search
  }

  /** Also tries again after an error. */
  function loadMore() {
    if (!search || search.loading) return
    if (search.outdated) reload()
    else if (search.more) void load(search, PAGE_SIZE)
  }

  return { pages, loadMore, reload }
}

function newSearch({ sessionId, filters }: PlayQuery, key: string) {
  return shallowReactive<Search>({
    sessionId,
    filters,
    key,
    changes: playChanges.value,
    items: [],
    loading: false,
    more: true,
    paused: false,
    error: '',
    outdated: false,
  })
}

/** Reads on until there are `count` more plays, nothing is left, or it takes too many pages. */
async function load(search: Search, count: number) {
  const goal = search.items.length + Math.max(count, PAGE_SIZE)
  search.loading = true
  search.error = ''
  try {
    for (let pages = MAX_PAGES; pages > 0 && search.more && search.items.length < goal; ) {
      // What is still missing, in one request: a long list that loads again needs several pages.
      const wanted = Math.min(pages, Math.ceil((goal - search.items.length) / PAGE_SIZE))
      pages -= wanted
      const size = wanted * PAGE_SIZE
      const { docs, metadata } = await getDocs(nextDocs(search, size))
      const plays = docs.map((snapshot) => ({ ...snapshot.data(), id: snapshot.id }) as Play)
      // A play that was moved in time meanwhile could come by twice.
      const known = new Set(search.items.map(({ id }) => id))
      const found = plays.filter((play) => !known.has(play.id) && matchesFilters(play, search.filters))
      search.items = [...search.items, ...found]
      search.last = docs.at(-1) ?? search.last
      search.more = docs.length === size
      if (metadata.fromCache) {
        search.outdated = true
        search.more = false
        search.error = text.history.offline
      }
    }
    search.paused = search.more && search.items.length < goal
  } catch (error) {
    // For a missing index, this holds a link that creates it.
    console.error('Could not load plays', error)
    search.error = loadMessage(error)
  }
  search.loading = false
}

// Firestore allows one array-contains, so matchesFilters() checks the other players. Each combination
// of a game, a player and the time needs an index: see firestore.indexes.json.
function nextDocs({ sessionId, filters, last }: Search, size: number) {
  const { gameId, playerIds } = filters
  const { first: from, last: to } = timeLimits(filters)
  return query(
    collection(db, `sessions/${sessionId}/plays`),
    ...(gameId ? [where('gameId', '==', gameId)] : []),
    ...(playerIds.length ? [where('playerIds', 'array-contains', playerIds[0])] : []),
    ...(from ? [where('playedAt', '>=', from)] : []),
    ...(to ? [where('playedAt', '<=', to)] : []),
    orderBy('playedAt', 'desc'),
    // The document itself, not its time: with equal times, that would skip or repeat plays.
    ...(last ? [startAfter(last)] : []),
    limit(size),
  )
}

function loadMessage(error: unknown) {
  const code = error instanceof FirestoreError ? error.code : ''
  if (code === 'failed-precondition') return text.history.indexMissing
  return code === 'unavailable' ? text.save.unavailable : text.history.failed
}
