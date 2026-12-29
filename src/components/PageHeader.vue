<script setup lang="ts">
import { text } from '../text'

defineProps<{
  title: string
  back?: string | (() => void) // the path of the page to go back to, or what to do instead
}>()
</script>

<template>
  <header>
    <div v-if="back" class="top">
      <component
        :is="typeof back === 'string' ? 'a' : 'button'"
        class="back"
        :href="typeof back === 'string' ? `#${back}` : undefined"
        :type="typeof back === 'string' ? undefined : 'button'"
        @click="typeof back === 'function' && back()"
        ><span aria-hidden="true">‹ </span>{{ text.common.back }}</component
      >
      <slot name="progress" />
    </div>
    <div class="title">
      <!-- AppShell moves the focus here on each new page. -->
      <h1 tabindex="-1">{{ title }}</h1>
      <slot name="action" />
    </div>
  </header>
</template>

<style scoped>
header {
  display: grid;
  gap: 0.25rem;
}

/* The menu button of AppShell is next to the first row. */
header > :first-child {
  padding-right: var(--menu-room, 0px);
}

/* Makes one line as high as that button, so they line up, also when the action doesn't fit beside it. */
.title:first-child h1 {
  padding-block: 0.325rem;
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.back {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0;
  border: 0;
  gap: 0.25rem;
  background: transparent;
  color: var(--accent);
  font-weight: 600;
  text-decoration: none;
}

.title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

h1 {
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
