import type { Component } from 'vue'
import { account } from './account'
import MemberList from './MemberList.vue'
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
