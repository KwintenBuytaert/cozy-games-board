<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { askToInstall, device, installState } from '../install'
import { text } from '../text'
import ModalDialog from './ModalDialog.vue'

const dialog = useTemplateRef('dialog')

function install() {
  if (installState.value === 'can-prompt') askToInstall()
  else dialog.value?.open()
}
</script>

<template>
  <template v-if="installState !== 'installed'">
    <button class="quiet" @click="install">{{ text.install.button }}</button>

    <ModalDialog ref="dialog" :title="text.install.button">
      <!-- Steps on a phone, a choice between browsers on a computer. -->
      <component :is="device === 'desktop' ? 'ul' : 'ol'">
        <li v-for="line in text.install[device]" :key="line">{{ line }}</li>
      </component>
      <p v-if="device === 'desktop'" class="small">{{ text.install.unsupported }}</p>
    </ModalDialog>
  </template>
</template>

<style scoped>
ol,
ul {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  padding-left: 1.5rem;
}
</style>
