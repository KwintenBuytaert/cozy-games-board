<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import AppMenu from './AppMenu.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import { waitingMembers } from './data/members'
import NotFoundPage from './pages/NotFoundPage.vue'
import { onAskToLeave, restoreScroll, route } from './router'
import { availableLinks, pageFor } from './routes'
import { text } from './text'

const main = useTemplateRef('main')
const menu = useTemplateRef('menu')
const leaveDialog = useTemplateRef('leaveDialog')

const page = computed(() => pageFor(route.name)?.component ?? NotFoundPage)
const links = computed(() =>
  availableLinks([
    { page: 'start', label: text.nav.plays },
    { page: 'leaderboard', label: text.nav.leaderboard },
    { page: 'players', label: text.nav.players },
  ]),
)

// 'page' for the page itself, 'true' for a page below it: '/spelers/12' is part of Spelers.
function current(path: string) {
  if (route.path === path) return 'page'
  return route.path.startsWith(`${path}/`) ? 'true' : undefined
}

// Focus tells screen readers that there is a new page.
function arrive() {
  menu.value?.close()
  main.value?.querySelector('h1')?.focus({ preventScroll: true })
  if (!restoreScroll()) scrollTo(0, 0)
}

watch(() => route.path, arrive, { flush: 'post' })
onMounted(() => {
  onAskToLeave(() => leaveDialog.value!.ask())
  arrive()
})
</script>

<template>
  <div class="shell">
    <nav :aria-label="text.nav.label">
      <a
        v-for="link in links"
        :key="link.page"
        class="tab"
        :href="`#${link.path}`"
        :aria-current="current(link.path)"
        >{{ link.label }}</a
      >
      <button
        class="tab"
        aria-haspopup="dialog"
        :aria-label="
          waitingMembers.length ? text.nav.waiting(text.nav.menu, waitingMembers.length) : undefined
        "
        @click="menu?.open()"
      >
        <span class="label">
          {{ text.nav.menu }}
          <span v-if="waitingMembers.length" class="badge">{{ waitingMembers.length }}</span>
        </span>
      </button>
    </nav>
    <main ref="main">
      <component :is="page" :key="route.path" />
    </main>
    <AppMenu ref="menu" />
    <ConfirmDialog
      ref="leaveDialog"
      :title="text.leave.title"
      :text="text.leave.text"
      :confirm="text.leave.confirm"
    />
  </div>
</template>

<style scoped>
main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 1.25rem;
  max-width: 47.5rem; /* 45rem of content */
  margin: 0 auto;
  padding: calc(1.5rem + env(safe-area-inset-top)) max(1.25rem, env(safe-area-inset-right))
    calc(var(--bottom-bar) + 1.5rem) max(1.25rem, env(safe-area-inset-left));
}

nav {
  position: fixed;
  z-index: 1;
  inset: auto 0 0;
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  min-height: var(--bottom-bar);
  padding: 0.5rem max(0.5rem, env(safe-area-inset-right))
    calc(0.5rem + env(safe-area-inset-bottom)) max(0.5rem, env(safe-area-inset-left));
  border-top: 1px solid var(--line);
  background: var(--surface);
}

.tab {
  display: grid;
  place-items: center;
  min-height: 3rem;
  padding: 0;
  border-radius: var(--radius-s);
  background: transparent;
  color: var(--muted);
  font-size: 0.8125rem;
  font-weight: 400;
  text-decoration: none;
  transition: background-color 150ms;
}

.label {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.tab:hover {
  background: var(--soft);
}

.tab[aria-current] {
  background: var(--soft);
  color: var(--accent);
  font-weight: 600;
}

@media (min-width: 60rem) {
  .shell {
    padding-left: 14rem;
  }

  nav {
    inset: 0 auto 0 0;
    grid-auto-flow: row;
    align-content: start;
    gap: 0.25rem;
    width: 14rem;
    padding: calc(1.5rem + env(safe-area-inset-top)) 1rem 1.5rem
      max(1rem, env(safe-area-inset-left));
    border-top: 0;
    border-right: 1px solid var(--line);
    overflow-y: auto;
  }

  .tab {
    justify-content: start;
    padding: 0 1rem;
    font-size: 1rem;
  }
}
</style>
