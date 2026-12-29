<script setup lang="ts">
import EmptyState from '../components/EmptyState.vue'
import PageHeader from '../components/PageHeader.vue'
import { text } from '../text'
</script>

<template>
  <PageHeader :title="text.start.title" />
  <EmptyState :title="text.start.emptyTitle" :text="text.start.emptyText" />
</template>
