<script setup lang="ts">
import EmptyState from '../components/EmptyState.vue'
import PageHeader from '../components/PageHeader.vue'
import SessionSwitcher from '../components/SessionSwitcher.vue'
import { currentSession } from '../data/sessions'
import { text } from '../text'
</script>

<template>
  <PageHeader :title="text.start.title" />
  <SessionSwitcher />
  <EmptyState v-if="currentSession" :title="text.start.emptyTitle" :text="text.start.emptyText" />
</template>
