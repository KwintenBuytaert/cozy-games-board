<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import type { Player } from '../data/types'
import { text } from '../text'
import Avatar from './Avatar.vue'
import ModalDialog from './ModalDialog.vue'
import PlayerForm from './PlayerForm.vue'
import PlayerSearch from './PlayerSearch.vue'
import PlayerSourceChoice from './PlayerSourceChoice.vue'

// Adds a player to a list: one of `others`, or a new one. Only for a new one when there are no others.
// Doesn't save who was picked: listen to `added`. For unsaved changes, read `dirty`.
const { others = [] } = defineProps<{
  title: string
  others?: Player[]
}>()
const emit = defineEmits<{ added: [id: string] }>()

const dialog = useTemplateRef('dialog')
const form = useTemplateRef('form')
const isOpen = ref(false)
const source = ref<'existing' | 'new'>('new')
const formNumber = ref(0) // each time an empty form

async function open() {
  formNumber.value++
  source.value = others.length ? 'existing' : 'new'
  isOpen.value = true
  await nextTick()
  dialog.value!.open()
}

function added(id: string) {
  emit('added', id)
  dialog.value!.close()
}

defineExpose({ open, dirty: computed(() => isOpen.value && !!form.value?.dirty) })
</script>

<template>
  <ModalDialog
    ref="dialog"
    :title
    :close-text="text.common.cancel"
    keep-open
    @close="isOpen = false"
  >
    <template v-if="isOpen && others.length">
      <PlayerSourceChoice v-model="source" />
      <PlayerSearch v-if="source === 'existing'" v-slot="{ player }" :players="others">
        <button type="button" class="row" @click="added(player.id)">
          <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
          <span class="grow">{{ player.name }}</span>
        </button>
      </PlayerSearch>
    </template>
    <!-- Stays after closing, so a player that was still being saved gets added too. -->
    <PlayerForm
      v-if="formNumber"
      v-show="source === 'new'"
      ref="form"
      :key="formNumber"
      @saved="added"
    />
  </ModalDialog>
</template>
