<script setup lang="ts">
import { text } from '../text'
import { wizardPath } from './draft'
import type { Step } from './steps'

// One part of the check, in a .list. The slot `below` has the whole width.
defineProps<{
  label: string
  labelFor?: string // the ID of the field in the slot
  step?: Step // where to change it
}>()
</script>

<template>
  <li>
    <div class="row">
      <div class="grow">
        <component :is="labelFor ? 'label' : 'span'" class="small label" :for="labelFor">
          {{ label }}
        </component>
        <slot />
      </div>
      <a
        v-if="step"
        class="edit"
        :href="`#${wizardPath(step)}`"
        :aria-label="text.wizard.editPart(label)"
        >{{ text.wizard.edit }}</a
      >
    </div>
    <div v-if="$slots.below" class="below"><slot name="below" /></div>
  </li>
</template>

<style scoped>
.label {
  display: block;
}

.edit {
  display: flex;
  flex: none;
  align-items: center;
  min-height: 2.75rem;
}

.below {
  padding: 0 0.5rem 0.5rem;
}
</style>
