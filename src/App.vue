<script setup lang="ts">
import { account, signIn, signOut } from './account'
import MemberList from './MemberList.vue'
</script>

<template>
  <main>
    <img :src="'./icon.svg'" alt="" width="72" height="72" />
    <h1>Cozy Games Board</h1>
    <p>Board game rules, sessions and scores in one place.</p>

    <div class="account" aria-live="polite">
      <p v-if="account.status === 'loading'" class="muted">Loading…</p>

      <template v-else-if="account.status === 'signed-out'">
        <button @click="signIn">Sign in with Google</button>
        <p v-if="account.error" class="error" role="alert">{{ account.error }}</p>
      </template>

      <template v-else>
        <p v-if="account.status === 'pending'">
          Hi {{ account.name }}, your request is waiting for approval. This page updates by itself
          once you're in.
        </p>
        <p v-else-if="account.status === 'offline'">
          You're offline. Connect once to load your account on this device.
        </p>
        <p v-else-if="account.status === 'failed'" class="error" role="alert">
          Your account could not be loaded. Reload the page to try again.
        </p>
        <p v-else>Signed in as {{ account.name }}</p>
        <button class="quiet" @click="signOut">Sign out</button>
      </template>
    </div>

    <MemberList v-if="account.isAdmin" />
  </main>
</template>

<style scoped>
main {
  max-width: 40rem;
  margin: 0 auto;
  padding: 4rem 1.5rem;
}

img {
  border-radius: 1rem;
}

h1 {
  margin: 1.25rem 0 0.5rem;
  font-size: 2rem;
  line-height: 1.15;
}

p {
  margin: 0;
}

.account {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  margin-top: 2rem;
}

.muted {
  color: var(--muted);
}
</style>
