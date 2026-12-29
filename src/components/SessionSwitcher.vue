<script setup lang="ts">
import { chooseSession, currentSession, mySessions } from '../data/sessions'
import { text } from '../text'
import ChoiceDialog from './ChoiceDialog.vue'
import EmptyState from './EmptyState.vue'
import LiveContent from './LiveContent.vue'
import SessionLabel from './SessionLabel.vue'

// Shows the current session and lets someone choose another. Without any session, it invites to make
// the first one. A page shows the rest of its content only if there is a `currentSession`.
</script>

<template>
  <LiveContent :list="mySessions">
    <EmptyState
      v-if="!mySessions.items.length"
      :title="text.sessions.emptyTitle"
      :text="text.sessions.emptyText"
    >
      <a class="button" href="#/sessies/nieuw">{{ text.sessions.new }}</a>
    </EmptyState>
    <ChoiceDialog
      v-else-if="currentSession"
      v-slot="{ close }"
      :current="currentSession.name"
      :title="text.sessions.choose"
    >
      <ul class="list">
        <li v-for="session in mySessions.items" :key="session.id">
          <button
            class="row"
            :aria-current="session.id === currentSession.id ? 'true' : undefined"
            @click="chooseSession(session.id), close()"
          >
            <SessionLabel :session />
            <span v-if="session.id === currentSession.id" class="check" aria-hidden="true">✓</span>
          </button>
        </li>
      </ul>
      <a class="button quiet" href="#/sessies/nieuw">{{ text.sessions.new }}</a>
    </ChoiceDialog>
  </LiveContent>
</template>

<style scoped>
.check {
  color: var(--accent);
  font-weight: 700;
}
</style>
