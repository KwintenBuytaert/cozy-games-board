<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { createInvite, deleteInvites, followInvites } from '../data/invites'
import { errorMessage } from '../data/save'
import type { Session } from '../data/types'
import { inviteLink } from '../invite'
import { text } from '../text'
import LiveContent from './LiveContent.vue'
import ModalDialog from './ModalDialog.vue'

// Only for someone who is in the session: the rules refuse the links to anyone else.
const { session } = defineProps<{ session: Session }>()

const dialog = useTemplateRef('dialog')
const field = useTemplateRef('field')

const opened = ref(false) // nothing is read before that
const busy = ref(false)
const copied = ref(false)
const error = ref('')

const invites = followInvites(
  () => session.id,
  () => opened.value,
)
const link = computed(() => {
  const invite = invites.items[0]
  return invite && inviteLink(location.href, session.id, invite.id)
})

const canShare = 'share' in navigator

function open() {
  opened.value = true
  copied.value = false
  error.value = ''
  dialog.value?.open()
}

async function run(work: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  copied.value = false
  error.value = ''
  try {
    await work()
  } catch (reason) {
    error.value = errorMessage(reason)
  } finally {
    busy.value = false
  }
}

const create = () => run(() => createInvite(session.id))
const turnOff = () =>
  run(() =>
    deleteInvites(
      session.id,
      invites.items.map(({ id }) => id),
    ),
  )

async function copy() {
  error.value = ''
  try {
    await navigator.clipboard.writeText(link.value!)
    copied.value = true
  } catch {
    field.value?.select()
    error.value = text.invite.copyFailed
  }
}

async function share() {
  error.value = ''
  try {
    await navigator.share({ text: text.invite.message(session.name), url: link.value })
  } catch (reason) {
    // Closing the share window is fine too.
    if ((reason as Error).name !== 'AbortError') error.value = text.invite.shareFailed
  }
}
</script>

<template>
  <button type="button" class="quiet" aria-haspopup="dialog" @click="open">
    {{ text.invite.button }}
  </button>

  <ModalDialog ref="dialog" :title="text.invite.title(session.name)" :busy>
    <LiveContent :list="invites">
      <template v-if="link">
        <p>{{ text.invite.explanation }}</p>
        <input
          ref="field"
          readonly
          :value="link"
          :aria-label="text.invite.link"
          @focus="field?.select()"
        />
        <div class="actions">
          <button v-if="canShare" type="button" @click="share">{{ text.invite.share }}</button>
          <button type="button" :class="{ quiet: canShare }" @click="copy">
            {{ copied ? text.invite.copied : text.invite.copy }}
          </button>
        </div>
        <button type="button" class="quiet error" :aria-disabled="busy" @click="turnOff">
          {{ text.invite.turnOff }}
        </button>
        <p class="small">{{ text.invite.turnOffHint }}</p>
      </template>
      <template v-else>
        <p>{{ text.invite.none }}</p>
        <button type="button" :aria-disabled="busy" @click="create">{{ text.invite.create }}</button>
      </template>
    </LiveContent>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
  </ModalDialog>
</template>

<style scoped>
.actions {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.75rem;
}
</style>
