<script setup lang="ts">
import { computed } from 'vue'
import { account, signIn, signOut } from './account'
import AppShell from './AppShell.vue'
import InstallButton from './components/InstallButton.vue'
import ThemeButton from './components/ThemeButton.vue'
import Toast from './components/Toast.vue'
import { go, route } from './router'
import { text } from './text'

const invited = computed(() => route.name === 'join-session')

// Always starts at the played games, whatever page was open when someone signed out. Only an
// invitation stays open.
function start() {
  if (!invited.value) go('/', { replace: true })
  signIn()
}
</script>

<template>
  <!-- Nothing of the app is mounted before approval: the rules would refuse its data. -->
  <AppShell v-if="account.status === 'approved'" />

  <main v-else>
    <img :src="'./icon.svg'" alt="" width="72" height="72" />
    <h1>{{ text.common.appName }}</h1>
    <p>{{ text.common.tagline }}</p>

    <div class="account" aria-live="polite">
      <p v-if="account.status === 'loading'" class="muted">{{ text.common.loading }}</p>

      <template v-else-if="account.status === 'signed-out'">
        <p v-if="invited" class="card">{{ text.invite.signIn }}</p>
        <button @click="start">{{ text.account.signIn }}</button>
        <p v-if="account.error" class="error" role="alert">{{ account.error }}</p>
        <InstallButton />
      </template>

      <template v-else>
        <p v-if="account.status === 'pending'" class="card">
          {{ text.account.waiting(account.name) }}
          <template v-if="invited">{{ text.invite.waiting }}</template>
        </p>
        <p v-else-if="account.status === 'unlinked'" class="card">{{ text.account.unlinked }}</p>
        <p v-else-if="account.status === 'offline'" class="card">{{ text.account.offline }}</p>
        <p v-else class="card error" role="alert">{{ text.account.failed }}</p>
        <button class="quiet" @click="signOut">{{ text.account.signOut }}</button>
      </template>
      <ThemeButton v-if="account.status !== 'loading'" />
    </div>
  </main>

  <Toast />
</template>

<style scoped>
main {
  max-width: 32.5rem;
  margin: 0 auto;
  padding: calc(4rem + env(safe-area-inset-top)) max(1.25rem, env(safe-area-inset-right)) 4rem
    max(1.25rem, env(safe-area-inset-left));
}

h1 {
  margin: 1.25rem 0 0.5rem;
}

.account {
  display: grid;
  justify-items: start;
  gap: 1.25rem;
  margin-top: 2rem;
  overflow-wrap: anywhere;
}
</style>
