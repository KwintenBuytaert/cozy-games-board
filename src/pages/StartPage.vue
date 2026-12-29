<script setup lang="ts">
import PageHeader from '../components/PageHeader.vue'
import PlayHistory from '../components/PlayHistory.vue'
import SessionSwitcher from '../components/SessionSwitcher.vue'
import { currentSession } from '../data/sessions'
import { text } from '../text'
import { openWizard } from '../wizard/draft'
</script>

<template>
  <PageHeader :title="text.history.title" />
  <SessionSwitcher />
  <template v-if="currentSession">
    <!-- Comes first for the keyboard: the list has no end in sight. -->
    <div class="bottom-action log">
      <button type="button" class="add" @click="openWizard(currentSession.id)">
        <span aria-hidden="true">+</span> {{ text.plays.add }}
      </button>
    </div>
    <PlayHistory />
  </template>
</template>

<style scoped>
.log {
  order: 1;
}

.add {
  gap: 0.5rem;
}
</style>
