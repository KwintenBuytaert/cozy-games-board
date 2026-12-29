<script setup lang="ts">
export interface Detail {
  label: string
  value: string
  path?: string // of a page to link to
}

// Facts about one thing: a label and its value per line.
defineProps<{ details: Detail[] }>()
</script>

<template>
  <dl>
    <div v-for="{ label, value, path } in details" :key="label">
      <dt class="muted">{{ label }}</dt>
      <dd>
        <a v-if="path" :href="`#${path}`">{{ value }}</a>
        <template v-else>{{ value }}</template>
      </dd>
    </div>
  </dl>
</template>

<style scoped>
dl {
  margin: 0;
}

div {
  display: grid;
  grid-template-columns: 8rem minmax(0, 1fr);
  gap: 0.75rem;
  padding: 0.625rem 0;
  border-bottom: 1px solid var(--line);
}

dd {
  margin: 0;
  overflow-wrap: anywhere;
}
</style>
