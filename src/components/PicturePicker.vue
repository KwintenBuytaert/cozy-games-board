<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { PictureError, preparePicture, type Picture } from '../picture'
import { text } from '../text'
import Avatar from './Avatar.vue'

const props = defineProps<{
  kind: 'player' | 'game'
  id: string
  name: string
  thumbnail: string // the stored one, or ''
}>()

/** What to save: undefined changes nothing, null removes the stored picture. */
const picture = defineModel<Picture | null>()
/** Don't save while this is true: the chosen picture isn't ready yet. */
const busy = defineModel<boolean>('busy', { default: false })

const error = ref('')
const input = useTemplateRef('input')
const chooseButton = useTemplateRef('chooseButton')
const shown = computed(() =>
  picture.value === undefined ? props.thumbnail : (picture.value?.thumbnail ?? ''),
)

// The buttons stay enabled while busy, because disabling one loses the keyboard focus.
function choose() {
  if (!busy.value) input.value!.click()
}

async function prepare() {
  const file = input.value!.files?.[0]
  if (!file) return
  busy.value = true
  error.value = ''
  try {
    picture.value = await preparePicture(file)
  } catch (reason) {
    if (!(reason instanceof PictureError)) throw reason
    error.value = reason.message
  } finally {
    busy.value = false
    if (input.value) input.value.value = '' // so the same file can be chosen again
  }
}

function remove() {
  if (busy.value) return
  error.value = ''
  picture.value = props.thumbnail ? null : undefined
  chooseButton.value!.focus() // the remove button disappears
}
</script>

<template>
  <div class="picker">
    <Avatar :kind :id :name :thumbnail="shown" size="l" />
    <div class="actions">
      <button
        ref="chooseButton"
        type="button"
        class="quiet"
        :aria-disabled="busy"
        @click="choose"
      >
        {{ shown ? text.picture.change : text.picture.choose }}
      </button>
      <button v-if="shown" type="button" class="quiet" :aria-disabled="busy" @click="remove">
        {{ text.picture.remove }}
      </button>
      <p class="small" role="status">{{ busy ? text.picture.busy : '' }}</p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </div>
    <!-- Without `capture`, phones offer both the camera and existing pictures. -->
    <input ref="input" type="file" accept="image/*" hidden @change="prepare" />
  </div>
</template>

<style scoped>
.picker {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.actions {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.error {
  flex-basis: 100%;
}

[role='status']:empty {
  display: none;
}

[aria-disabled='true'] {
  opacity: 0.5;
  cursor: default;
}
</style>
