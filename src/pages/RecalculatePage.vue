<script setup lang="ts">
import PageHeader from '../components/PageHeader.vue'
import SessionCheck from '../components/SessionCheck.vue'
import SessionSwitcher from '../components/SessionSwitcher.vue'
import { currentSession } from '../data/sessions'
import { text } from '../text'
</script>

<template>
  <PageHeader :title="text.maintenance.title" back="/beheer" />
  <p>{{ text.maintenance.intro }}</p>
  <SessionSwitcher />
  <SessionCheck v-if="currentSession" :key="currentSession.id" :session-id="currentSession.id" />
</template>
