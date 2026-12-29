<script setup lang="ts">
defineProps<{ title: string; text?: string }>()
</script>

<template>
  <div class="card empty">
    <p class="title">{{ title }}</p>
    <p v-if="text" class="small">{{ text }}</p>
    <!-- For a button or link. -->
    <slot />
  </div>
</template>

<style scoped>
.empty {
  display: grid;
  justify-items: center;
  gap: 0.75rem;
  padding: 2rem 1.25rem;
  text-align: center;
}

.title {
  font: 600 1.125rem/1.4 var(--font-title);
}
</style>
