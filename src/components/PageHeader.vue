<script setup lang="ts">
import { text } from '../text'

defineProps<{
  title: string
  back?: string // the path of the page to go back to
}>()
</script>

<template>
  <header>
    <a v-if="back" class="back" :href="`#${back}`"><span aria-hidden="true">‹ </span>{{ text.common.back }}</a>
    <div class="title">
      <!-- AppShell moves the focus here on each new page. -->
      <h1 tabindex="-1">{{ title }}</h1>
      <slot name="action" />
    </div>
  </header>
</template>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  gap: 0.25rem;
  font-weight: 600;
  text-decoration: none;
}

.title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

h1 {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
