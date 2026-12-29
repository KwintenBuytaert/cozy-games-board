<script setup lang="ts">
import EmptyState from '../components/EmptyState.vue'
import PageHeader from '../components/PageHeader.vue'
import SessionSwitcher from '../components/SessionSwitcher.vue'
import { currentSession } from '../data/sessions'
import { text } from '../text'
import { openWizard } from '../wizard/draft'
</script>

<template>
  <PageHeader :title="text.start.title" />
  <SessionSwitcher />
  <EmptyState v-if="currentSession" :title="text.start.emptyTitle" :text="text.start.emptyText">
    <button type="button" class="add" @click="openWizard(currentSession.id)">
      <span aria-hidden="true">+</span> {{ text.plays.add }}
    </button>
  </EmptyState>
</template>

<style scoped>
.add {
  gap: 0.5rem;
}
</style>
