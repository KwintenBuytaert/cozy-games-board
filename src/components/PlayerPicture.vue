<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { text } from '../text'
import Avatar from './Avatar.vue'
import LargePicture from './LargePicture.vue'
import ModalDialog from './ModalDialog.vue'

// A small picture of a player that opens the large one, which loads only then. A meeple opens nothing.
defineProps<{
  id: string
  name: string
  thumbnail: string
}>()

const dialog = useTemplateRef('dialog')
const isOpen = ref(false)

function open() {
  isOpen.value = true
  dialog.value!.open()
}
</script>

<template>
  <Avatar v-if="!thumbnail" kind="player" :id :name :thumbnail size="l" />
  <template v-else>
    <button type="button" :aria-label="text.picture.enlarge(name)" aria-haspopup="dialog" @click="open">
      <Avatar kind="player" :id :name :thumbnail size="l" />
    </button>
    <ModalDialog ref="dialog" :title="name" @close="isOpen = false">
      <div class="large">
        <LargePicture v-if="isOpen" kind="player" :id :name :thumbnail />
      </div>
    </ModalDialog>
  </template>
</template>

<style scoped>
button {
  flex: none;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: none;
}

.large {
  display: grid;
  justify-items: center;
}
</style>
