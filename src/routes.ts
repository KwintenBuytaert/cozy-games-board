import type { Component } from 'vue'
import { account } from './account'
import MemberList from './MemberList.vue'
import EditGamePage from './pages/EditGamePage.vue'
import EditPlayerPage from './pages/EditPlayerPage.vue'
import GamePage from './pages/GamePage.vue'
import GamesPage from './pages/GamesPage.vue'
import NewGamePage from './pages/NewGamePage.vue'
import NewPlayerPage from './pages/NewPlayerPage.vue'
import PlayerPage from './pages/PlayerPage.vue'
import PlayersPage from './pages/PlayersPage.vue'
import StartPage from './pages/StartPage.vue'

export interface PageRoute {
  name: string
  path: string
  component: Component
  adminOnly?: boolean
}

// Add a page here and its links in the navigation and menu appear by themselves.
// The first match wins: put '/spelers/nieuw' before '/spelers/:id'. Never use import() here.
export const routes: PageRoute[] = [
  { name: 'start', path: '/', component: StartPage },
  { name: 'players', path: '/spelers', component: PlayersPage },
  { name: 'new-player', path: '/spelers/nieuw', component: NewPlayerPage },
  { name: 'player', path: '/spelers/:id', component: PlayerPage },
  { name: 'edit-player', path: '/spelers/:id/bewerken', component: EditPlayerPage },
  { name: 'games', path: '/spellen', component: GamesPage },
  { name: 'new-game', path: '/spellen/nieuw', component: NewGamePage },
  { name: 'game', path: '/spellen/:id', component: GamePage },
  { name: 'edit-game', path: '/spellen/:id/bewerken', component: EditGamePage },
  { name: 'admin', path: '/beheer', component: MemberList, adminOnly: true },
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
