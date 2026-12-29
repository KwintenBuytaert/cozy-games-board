<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from 'vue'
import { text } from '../text'
import ModalDialog from './ModalDialog.vue'

// Takes a picture inside the app. A file input with `capture` opens nothing in the installed app on
// Android when Chrome may not use the camera, and doesn't tell. This asks for access, and shows errors.
const emit = defineEmits<{ taken: [picture: Blob] }>()

const dialog = useTemplateRef('dialog')
const video = useTemplateRef('video')
const ready = ref(false)
const front = ref(false)
const error = ref('')
let stream: MediaStream | undefined
let attempt = 0 // raised to ignore a camera that arrives after closing or turning

function open() {
  front.value = false
  dialog.value!.open()
  void start()
}

async function start() {
  stop()
  error.value = ''
  const current = attempt
  try {
    const opened = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: front.value ? 'user' : 'environment',
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    })
    if (current !== attempt) return release(opened)
    stream = opened
    // The phone can take the camera away, for example for a call.
    opened.getVideoTracks()[0]!.onended = () => {
      stop()
      error.value = text.picture.cameraFailed
    }
    video.value!.srcObject = opened
  } catch (reason) {
    if (current !== attempt) return
    console.error('Could not open the camera', reason)
    const blocked = reason instanceof DOMException && reason.name === 'NotAllowedError'
    error.value = blocked ? text.picture.cameraBlocked : text.picture.cameraFailed
  }
}

/** Turns the camera off. Without this, its light stays on. */
function stop() {
  attempt++
  ready.value = false
  if (stream) release(stream)
  stream = undefined
  if (video.value) video.value.srcObject = null
}

function release(old: MediaStream) {
  for (const track of old.getTracks()) track.stop()
}

function turn() {
  front.value = !front.value
  void start()
}

function take() {
  if (!ready.value) return
  const canvas = document.createElement('canvas')
  canvas.width = video.value!.videoWidth
  canvas.height = video.value!.videoHeight
  canvas.getContext('2d')?.drawImage(video.value!, 0, 0)
  canvas.toBlob(
    (picture) => {
      if (!picture) {
        error.value = text.picture.cameraFailed
        return
      }
      emit('taken', picture)
      dialog.value?.close()
    },
    'image/jpeg',
    0.95,
  )
}

onBeforeUnmount(stop)

defineExpose({ open })
</script>

<template>
  <ModalDialog ref="dialog" :title="text.picture.take" :close-text="text.common.cancel" @close="stop">
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <template v-else>
      <video
        ref="video"
        :class="{ front }"
        autoplay
        muted
        playsinline
        @loadeddata="ready = true"
      ></video>
      <div class="actions">
        <button type="button" class="quiet" @click="turn">{{ text.picture.turn }}</button>
        <button type="button" :aria-disabled="!ready" @click="take">{{ text.picture.shoot }}</button>
      </div>
    </template>
  </ModalDialog>
</template>

<style scoped>
video {
  width: 100%;
  height: min(60dvh, 28rem);
  border-radius: var(--radius-s);
  background: #000000;
  object-fit: contain; /* shows exactly what will be in the picture */
}

/* Like a mirror, as people expect. The picture itself isn't mirrored. */
.front {
  scale: -1 1;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
}
</style>
