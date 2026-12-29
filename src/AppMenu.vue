<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { account, signOut } from './account'
import InstallButton from './components/InstallButton.vue'
import ModalDialog from './components/ModalDialog.vue'
import ThemeButton from './components/ThemeButton.vue'
import { waitingMembers } from './data/members'
import { route } from './router'
import { availableLinks } from './routes'
import { text } from './text'

const dialog = useTemplateRef('dialog')

const links = computed(() => [
  ...(account.playerId
    ? [{ page: 'player', label: text.nav.profile, path: `/spelers/${account.playerId}` }]
    : []),
  ...availableLinks([
    { page: 'games', label: text.nav.games },
    { page: 'sessions', label: text.nav.sessions },
    { page: 'admin', label: text.nav.admin },
  ]),
])

defineExpose({
  open: () => dialog.value?.open(),
  close: () => dialog.value?.close(),
})
</script>

<template>
  <ModalDialog ref="dialog" class="menu" :title="text.nav.menu">
    <ul v-if="links.length">
      <li v-for="link in links" :key="link.page">
        <a
          class="item"
          :href="`#${link.path}`"
          :aria-current="route.path === link.path ? 'page' : undefined"
          @click="dialog?.close()"
        >
          {{ link.label }}
          <span v-if="link.page === 'admin' && waitingMembers.length" class="badge">{{
            waitingMembers.length
          }}</span>
        </a>
      </li>
    </ul>
    <InstallButton />
    <ThemeButton />
    <div class="account">
      <p class="small">{{ text.account.signedInAs(account.name) }}</p>
      <button class="quiet" @click="signOut">{{ text.account.signOut }}</button>
    </div>
  </ModalDialog>
</template>

<style scoped>
ul {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 3rem;
  padding: 0 1rem;
  border-radius: var(--radius-s);
  color: var(--text);
  font-weight: 600;
  text-decoration: none;
}

.item:hover,
.item[aria-current] {
  background: var(--soft);
  color: var(--accent);
}

.account {
  display: grid;
  gap: 0.75rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
}

/* On a phone the menu comes from the bottom, close to the button that opened it. */
@media (max-width: 59.99rem) {
  .menu {
    width: 100%;
    max-width: 100%;
    margin-bottom: 0;
    padding-bottom: env(safe-area-inset-bottom);
    border-radius: var(--radius-m) var(--radius-m) 0 0;
  }
}
</style>
