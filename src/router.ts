import { onScopeDispose, reactive, readonly } from 'vue'
import { findRoute, parseHash } from './route-match'

// Pages live in the URL hash, because GitHub Pages has no rewrites: '#/spelers/12?sorteer=naam'.

export interface Route {
  name: string // 'not-found' for an unknown address
  path: string
  params: Record<string, string>
  query: Record<string, string>
}

type LeaveCheck = (to?: Route) => boolean

const SCROLL_KEY = 'cozy-games-board-scroll'

const current = reactive<Route>({ name: '', path: '', params: {}, query: {} })
export const route = readonly(current) as Readonly<Route>

let table: { name: string; path: string }[] = []

// Every history entry has a number in history.state. It tells back from forward, and a visited
// page from a new one.
let entry = 0
let shownHash = ''
let scrolls: Record<number, number> = {}
let savedScroll: number | undefined
const kept: Record<number, Record<string, unknown>> = {}

let leaveCheck: LeaveCheck | undefined
let askToLeave: () => Promise<boolean> = async () => true
// True from the moment a page holds back navigation until the question is answered.
let held = false
let openQuestion: (() => void) | undefined
let confirmed = false
let landing = '' // the address to open once goFrom() arrives at the earlier entry
let afterStaying: (() => void) | undefined // a goFrom() that came while the question was open

/** Call once, before mounting the app. */
export function startRouter(routes: { name: string; path: string }[]) {
  table = routes
  history.scrollRestoration = 'manual'
  if (typeof history.state?.entry === 'number') {
    entry = history.state.entry
    scrolls = loadScrolls()
  } else {
    history.replaceState({ entry }, '')
  }
  show(resolve(location.hash), scrolls[entry])

  window.addEventListener('popstate', onPopState)
  window.addEventListener('pagehide', storeScrolls)
  window.addEventListener('beforeunload', (event) => {
    if (leaveCheck?.()) event.preventDefault()
  })
  document.addEventListener('click', onClick)
}

/** Opens a page, such as go('/spelers/12'). With `replace`, back skips the current page. */
export function go(path: string, { replace = false } = {}) {
  const hash = `#${path}`
  if (held || hash === (location.hash || '#/')) return

  const open = () => {
    scrolls[entry] = scrollY
    if (!replace) delete kept[++entry]
    history[replace ? 'replaceState' : 'pushState']({ entry }, '', hash)
    show(resolve(hash))
  }

  if (!mustAsk(resolve(hash))) return open()
  held = true
  void askToLeave().then((leave) => {
    answered(leave)
    if (leave) open()
  })
}

function answered(leave: boolean) {
  held = false
  if (!leave) afterStaying?.()
  afterStaying = undefined
}

/** The number of this history entry, to replace it later with goFrom(). */
export function historyEntry() {
  return entry
}

/**
 * Opens a page in place of an earlier history entry, so that back skips everything since then. Doesn't
 * ask about unsaved changes.
 */
export function goFrom(earlier: number, path: string) {
  if (landing) return
  if (held) {
    afterStaying = () => goFrom(earlier, path)
    return
  }
  if (earlier >= entry) return go(path, { replace: true })
  landing = `#${path}`
  history.go(earlier - entry)
}

/** Back to the previous page, or to `fallback` when the app was opened on this one. */
export function goBack(fallback: string) {
  if (entry) history.back()
  else go(fallback, { replace: true })
}

/**
 * Remembers something with this history entry, such as a loaded list, so that a page finds it again
 * with recall() after back or forward. Not after a reload.
 */
export function keep(name: string, value: unknown) {
  ;(kept[entry] ??= {})[name] = value
}

export function recall<T>(name: string) {
  return kept[entry]?.[name] as T | undefined
}

/**
 * Lets a page hold back navigation, for unsaved changes. Return true from `check` to ask the
 * person first. `to` is the page they are going to; it is missing when the tab closes.
 * Ends by itself when the page goes away.
 */
export function beforeLeave(check: LeaveCheck) {
  leaveCheck = check
  onScopeDispose(() => {
    if (leaveCheck === check) leaveCheck = undefined
  })
}

/** Sets how to ask whether someone wants to leave. AppShell shows a dialog. */
export function onAskToLeave(ask: () => Promise<boolean>) {
  askToLeave = ask
}

/**
 * Goes to the saved position after back, forward or a reload. This happens by itself. A page that
 * loads its content late calls it again when that content is on screen.
 * Returns false for a new visit.
 */
export function restoreScroll() {
  if (savedScroll === undefined) return false
  scrollTo(0, savedScroll)
  // Once it worked, later calls leave the page where the person scrolled to.
  if (Math.abs(scrollY - savedScroll) < 2) savedScroll = undefined
  return true
}

function resolve(hash: string): Route {
  const { path, query } = parseHash(hash)
  const found = findRoute(table, path)
  return { name: found?.route.name ?? 'not-found', path, params: found?.params ?? {}, query }
}

function show(to: Route, scroll?: number) {
  // Only the query changed: the same page stays on screen, so leave its scroll position alone.
  savedScroll = to.path === current.path ? undefined : scroll
  shownHash = location.hash
  Object.assign(current, to)
}

function mustAsk(to: Route) {
  return to.path !== current.path && !!leaveCheck?.(to)
}

// Back and forward, and addresses typed by hand. The browser has already moved by now.
function onPopState() {
  if (typeof history.state?.entry !== 'number') {
    // Typed by hand: a new entry, unless it is the address that was already there.
    const next = location.hash === shownHash ? entry : entry + 1
    if (next !== entry) {
      delete scrolls[next]
      delete kept[next]
    }
    history.replaceState({ entry: next }, '')
  }
  const steps = history.state.entry - entry

  if (landing) {
    const hash = landing
    landing = ''
    entry += steps
    history.replaceState({ entry }, '', hash)
    show(resolve(hash))
    return
  }

  if (held) {
    if (steps) history.go(-steps)
    else openQuestion?.()
    return
  }

  const to = resolve(location.hash)
  if (!confirmed && steps && mustAsk(to)) {
    // Put the address back first, ask, and then make the same move again.
    held = true
    openQuestion = () => {
      openQuestion = undefined
      void askToLeave().then((leave) => {
        answered(leave)
        confirmed = leave
        if (leave) history.go(steps)
      })
    }
    history.go(-steps)
    return
  }

  confirmed = false
  scrolls[entry] = scrollY
  entry += steps
  show(to, scrolls[entry])
}

// Without this, a link would first change the address, and only then could a page hold it back.
function onClick(event: MouseEvent) {
  const link = (event.target as Element).closest('a')
  const href = link?.getAttribute('href')
  if (!link || !href?.startsWith('#/') || link.target || event.defaultPrevented) return
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  go(href.slice(1))
}

// Only needed for a reload, so it's fine if the browser refuses.
function storeScrolls() {
  scrolls[entry] = scrollY
  try {
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(scrolls))
  } catch {}
}

function loadScrolls(): Record<number, number> {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? '{}')
  } catch {
    return {}
  }
}
