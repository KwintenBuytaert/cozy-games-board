<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import { chooseSession, currentSession, mySessions } from '../data/sessions'
import { text } from '../text'
import EmptyState from './EmptyState.vue'
import LiveContent from './LiveContent.vue'
import SessionLabel from './SessionLabel.vue'

// Shows the current session and lets someone choose another. Without any session, it invites to make
// the first one. A page shows the rest of its content only if there is a `currentSession`.
const dialog = useTemplateRef('dialog')
const titleId = useId()

function choose(id: string) {
  chooseSession(id)
  dialog.value!.close()
}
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
    <button
      v-else-if="currentSession"
      class="quiet switcher"
      aria-haspopup="dialog"
      @click="dialog?.showModal()"
    >
      <span class="grow">{{ currentSession.name }}</span>
      <span aria-hidden="true">▾</span>
    </button>
  </LiveContent>

  <dialog ref="dialog" :aria-labelledby="titleId" @click.self="dialog?.close()">
    <div class="content">
      <div class="top">
        <h2 :id="titleId">{{ text.sessions.choose }}</h2>
        <button class="quiet" @click="dialog?.close()">{{ text.common.close }}</button>
      </div>
      <ul class="list">
        <li v-for="session in mySessions.items" :key="session.id">
          <button
            class="row"
            :aria-current="session.id === currentSession?.id ? 'true' : undefined"
            @click="choose(session.id)"
          >
            <SessionLabel :session />
            <span v-if="session.id === currentSession?.id" class="check" aria-hidden="true">✓</span>
          </button>
        </li>
      </ul>
      <a class="button quiet" href="#/sessies/nieuw">{{ text.sessions.new }}</a>
    </div>
  </dialog>
</template>

<style scoped>
.switcher {
  justify-self: start;
  gap: 0.5rem;
  max-width: 100%;
  text-align: start;
}

.content {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
  padding: 1.25rem;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

h2 {
  color: var(--text);
  font-size: 1.25rem;
}

.check {
  color: var(--accent);
  font-weight: 700;
}
</style>
