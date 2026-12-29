<script setup lang="ts">
import { watch } from 'vue'
import EmptyState from '../components/EmptyState.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import SessionLabel from '../components/SessionLabel.vue'
import { currentSession, mySessions, otherSessions, participants } from '../data/sessions'
import { restoreScroll } from '../router'
import { text } from '../text'

watch(() => mySessions.value.loading, restoreScroll, { flush: 'post' })
</script>

<template>
  <PageHeader :title="text.sessions.title">
    <template #action>
      <a class="button" href="#/sessies/nieuw">{{ text.sessions.new }}</a>
    </template>
  </PageHeader>
  <LiveContent :list="mySessions">
    <EmptyState
      v-if="!mySessions.items.length"
      :title="text.sessions.emptyTitle"
      :text="text.sessions.emptyText"
    />
    <ul v-else class="list">
      <li v-for="session in mySessions.items" :key="session.id">
        <a class="row" :href="`#/sessies/${session.id}`">
          <SessionLabel :session />
          <span v-if="session.id === currentSession?.id" class="small current">
            <span>{{ text.sessions.current }}</span>
            <span v-if="!participants.loading && !participants.failed">
              {{ text.sessions.playerCount(participants.items.length) }}
            </span>
          </span>
        </a>
      </li>
    </ul>
    <section v-if="otherSessions.length">
      <h2>{{ text.sessions.others }}</h2>
      <ul class="list">
        <li v-for="session in otherSessions" :key="session.id" class="row">
          <SessionLabel :session />
        </li>
      </ul>
    </section>
  </LiveContent>
</template>

<style scoped>
.current {
  display: grid;
  flex: none;
  line-height: 1.35;
  text-align: end;
}

@media (min-width: 48rem) {
  .current {
    display: flex;
    gap: 0.75rem;
  }
}
</style>
