<script setup lang="ts">
import { goBack } from '../router'
import { text } from '../text'

defineProps<{
  title: string
  link?: string // the path of the page that the title is about, if that is another one
  back?: string // shows "Terug", which opens this path if there is no previous page in the app
}>()
</script>

<template>
  <header>
    <div v-if="back" class="top">
      <button type="button" class="back" @click="goBack(back)">
        <span aria-hidden="true">‹ </span>{{ text.common.back }}
      </button>
      <slot name="progress" />
    </div>
    <div class="title">
      <!-- AppShell moves the focus here on each new page. -->
      <h1 tabindex="-1">
        <a v-if="link" :href="`#${link}`">{{ title }}</a>
        <template v-else>{{ title }}</template>
      </h1>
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

h1 a {
  text-decoration-thickness: 0.125rem;
  text-underline-offset: 0.2em;
}
</style>
