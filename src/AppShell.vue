<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import AppMenu from './AppMenu.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import { waitingMembers } from './data/members'
import NotFoundPage from './pages/NotFoundPage.vue'
import { onAskToLeave, restoreScroll, route } from './router'
import { availableLinks, markCurrent, pageFor } from './routes'
import { text } from './text'

const main = useTemplateRef('main')
const menu = useTemplateRef('menu')
const menuButton = useTemplateRef('menuButton')
const leaveDialog = useTemplateRef('leaveDialog')

const page = computed(() => pageFor(route.name)?.component ?? NotFoundPage)
const links = computed(() =>
  markCurrent(
    availableLinks([
      { page: 'start', label: text.nav.plays },
      { page: 'leaderboard', label: text.nav.leaderboard },
    ]),
  ),
)

// Closing the menu returns the focus to what had it. Safari doesn't focus a button that is clicked.
function openMenu() {
  menuButton.value?.focus()
  menu.value?.open()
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
        :aria-current="link.current"
        >{{ link.label }}</a
      >
    </nav>
    <header>
      <button
        ref="menuButton"
        type="button"
        class="quiet menu-button"
        aria-haspopup="dialog"
        :aria-label="
          waitingMembers.length
            ? text.nav.waiting(text.nav.menu, waitingMembers.length)
            : text.nav.menu
        "
        @click="openMenu"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <span v-if="waitingMembers.length" class="badge">{{ waitingMembers.length }}</span>
      </button>
    </header>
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
.shell {
  --side-bar: 0px;
  --page-width: 47.5rem; /* 45rem of content */
  --page-top: calc(1.5rem + env(safe-area-inset-top));
  --page-right: max(1.25rem, env(safe-area-inset-right));
  /* What PageHeader leaves free for the menu button: its width and a gap, less the margin that a wide
     screen has beside the page anyway. */
  --menu-room: clamp(0px, 3.25rem - (100vw - var(--side-bar) - var(--page-width)) / 2, 3.25rem);

  padding-left: var(--side-bar);
}

main {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 1.25rem;
  max-width: var(--page-width);
  margin: 0 auto;
  padding: var(--page-top) var(--page-right) calc(var(--bottom-bar) + 1.5rem)
    max(1.25rem, env(safe-area-inset-left));
}

/* Scrolls along with the page, or it would cover what is below it. */
.menu-button {
  position: absolute;
  z-index: 1;
  top: var(--page-top);
  right: var(--page-right);
  width: 2.75rem;
  padding: 0;
}

.menu-button svg {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

.menu-button .badge {
  position: absolute;
  top: -0.5rem;
  right: -0.5rem;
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
  line-height: 1.25;
  text-align: center;
  text-decoration: none;
  transition: background-color 150ms;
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
    --side-bar: 14rem;
  }

  nav {
    inset: 0 auto 0 0;
    grid-auto-flow: row;
    align-content: start;
    gap: 0.25rem;
    width: var(--side-bar);
    padding: var(--page-top) 1rem 1.5rem max(1rem, env(safe-area-inset-left));
    border-top: 0;
    border-right: 1px solid var(--line);
    overflow-y: auto;
  }

  .tab {
    justify-content: start;
    padding: 0 1rem;
    font-size: 1rem;
    text-align: start;
  }
}
</style>
