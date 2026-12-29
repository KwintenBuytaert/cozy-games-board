import type { Component } from 'vue'
import { account } from './account'
import MemberList from './MemberList.vue'
import AddSessionPlayersPage from './pages/AddSessionPlayersPage.vue'
import EditGamePage from './pages/EditGamePage.vue'
import EditPlayerPage from './pages/EditPlayerPage.vue'
import EditSessionPage from './pages/EditSessionPage.vue'
import GamePage from './pages/GamePage.vue'
import GamesPage from './pages/GamesPage.vue'
import JoinSessionPage from './pages/JoinSessionPage.vue'
import LeaderboardPage from './pages/LeaderboardPage.vue'
import LogPlayPage from './pages/LogPlayPage.vue'
import MergePlayersPage from './pages/MergePlayersPage.vue'
import NewGamePage from './pages/NewGamePage.vue'
import NewPlayerPage from './pages/NewPlayerPage.vue'
import NewSessionPage from './pages/NewSessionPage.vue'
import PlayerPage from './pages/PlayerPage.vue'
import PlayersPage from './pages/PlayersPage.vue'
import PlayPage from './pages/PlayPage.vue'
import RecalculatePage from './pages/RecalculatePage.vue'
import SessionPage from './pages/SessionPage.vue'
import SessionsPage from './pages/SessionsPage.vue'
import StartPage from './pages/StartPage.vue'
import { closestPath } from './route-match'
import { route } from './router'

export interface PageRoute {
  name: string
  path: string
  component: Component
  adminOnly?: boolean
  under?: string // the path of the page it belongs to, if its own path doesn't show that
}

// Add a page here and its links in the navigation and menu appear by themselves.
// The first match wins: put '/spelers/nieuw' before '/spelers/:id'. Never use import() here.
export const routes: PageRoute[] = [
  { name: 'start', path: '/', component: StartPage },
  { name: 'log-play', path: '/nieuw/:step', component: LogPlayPage, under: '/' },
  { name: 'play', path: '/partij/:id', component: PlayPage, under: '/' },
  { name: 'leaderboard', path: '/klassement', component: LeaderboardPage },
  { name: 'players', path: '/spelers', component: PlayersPage },
  { name: 'new-player', path: '/spelers/nieuw', component: NewPlayerPage },
  { name: 'player', path: '/spelers/:id', component: PlayerPage },
  { name: 'edit-player', path: '/spelers/:id/bewerken', component: EditPlayerPage },
  { name: 'games', path: '/spellen', component: GamesPage },
  { name: 'new-game', path: '/spellen/nieuw', component: NewGamePage },
  { name: 'game', path: '/spellen/:id', component: GamePage },
  { name: 'edit-game', path: '/spellen/:id/bewerken', component: EditGamePage },
  { name: 'sessions', path: '/sessies', component: SessionsPage },
  { name: 'new-session', path: '/sessies/nieuw', component: NewSessionPage },
  { name: 'session', path: '/sessies/:id', component: SessionPage },
  { name: 'edit-session', path: '/sessies/:id/bewerken', component: EditSessionPage },
  { name: 'add-session-players', path: '/sessies/:id/spelers', component: AddSessionPlayersPage },
  { name: 'join-session', path: '/uitnodiging/:session/:code', component: JoinSessionPage },
  { name: 'admin', path: '/beheer', component: MemberList, adminOnly: true },
  { name: 'recalculate', path: '/beheer/herberekenen', component: RecalculatePage, adminOnly: true },
  { name: 'merge-players', path: '/beheer/samenvoegen', component: MergePlayersPage, adminOnly: true },
]

/** The page with this name, if it exists and this person may open it. */
export function pageFor(name: string) {
  return routes.find((page) => page.name === name && (!page.adminOnly || account.isAdmin))
}

/** Leaves out links to pages that don't exist yet, or that this person may not open. */
export function availableLinks<T extends { page: string }>(links: T[]) {
  return links.flatMap((link) => {
    const page = pageFor(link.page)
    return page ? [{ ...link, path: page.path }] : []
  })
}

/**
 * Adds `current` for aria-current: 'page' for the page on screen, 'true' if that is a page below it. Only
 * the closest link gets it, so your own profile doesn't also mark the list of players.
 */
export function markCurrent<T extends { path: string }>(links: T[]) {
  const closest = closestPath(
    links.map(({ path }) => path),
    pageFor(route.name)?.under ?? route.path,
  )
  return links.map((link) => {
    const current: 'page' | 'true' = link.path === route.path ? 'page' : 'true'
    return { ...link, current: link.path === closest ? current : undefined }
  })
}
