<script setup lang="ts">
import { useId, useTemplateRef } from 'vue'
import { askToInstall, device, installState } from '../install'
import { text } from '../text'

const dialog = useTemplateRef('dialog')
const id = useId()

function install() {
  if (installState.value === 'can-prompt') askToInstall()
  else dialog.value?.showModal()
}
</script>

<template>
  <template v-if="installState !== 'installed'">
    <button class="quiet" @click="install">{{ text.install.button }}</button>

    <dialog ref="dialog" :aria-labelledby="id" @click.self="dialog?.close()">
      <div class="content">
        <h2 :id="id">{{ text.install.button }}</h2>
        <!-- Steps on a phone, a choice between browsers on a computer. -->
        <component :is="device === 'desktop' ? 'ul' : 'ol'">
          <li v-for="line in text.install[device]" :key="line">{{ line }}</li>
        </component>
        <p v-if="device === 'desktop'" class="small">{{ text.install.unsupported }}</p>
        <button class="quiet" @click="dialog?.close()">{{ text.common.close }}</button>
      </div>
    </dialog>
  </template>
</template>

<style scoped>
.content {
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
}

h2 {
  color: var(--text);
  font-size: 1.25rem;
}

ol,
ul {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding-left: 1.5rem;
}

.content button {
  justify-self: end;
}
</style>
