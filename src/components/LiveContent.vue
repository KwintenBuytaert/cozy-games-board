<script setup lang="ts">
import type { LiveList } from '../data/live'
import { text } from '../text'

// Shows its content once the list has loaded. What is already on screen stays there after an error.
defineProps<{ list: LiveList<unknown> }>()
</script>

<template>
  <p v-if="list.failed" class="error" role="alert">{{ text.common.loadFailed }}</p>
  <p v-else-if="list.loading" class="muted">{{ text.common.loading }}</p>
  <slot v-if="list.items.length || (!list.loading && !list.failed)" />
</template>
