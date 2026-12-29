<script setup lang="ts">
import { computed, ref } from 'vue'
import { account } from '../account'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import { errorMessage } from '../data/save'
import { chooseSession, inSession, joinSession, sessionById, sessions } from '../data/sessions'
import { formatPeriod } from '../format'
import { go, route } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

// Where an invite link leads. App.vue keeps this address while someone signs in and waits for approval.
const { session: id, code } = route.params
const session = computed(() => sessionById(id))

const joining = ref(false)
const error = ref('')

function open() {
  chooseSession(id)
  go('/', { replace: true })
}

async function join() {
  if (joining.value) return
  joining.value = true
  error.value = ''
  try {
    await joinSession(id, code)
    showToast(text.invite.joined(session.value?.name ?? ''))
    // First their own name and picture. Saving or going back leads to the played games.
    open()
    go(`/spelers/${account.playerId}/bewerken`)
  } catch (reason) {
    error.value = errorMessage(reason)
  } finally {
    joining.value = false
  }
}
</script>

<template>
  <PageHeader :title="text.invite.pageTitle" />
  <LiveContent :list="sessions">
    <p v-if="!session">{{ text.sessions.notFound }}</p>
    <section v-else class="card stack">
      <div>
        <p>
          <strong>{{ session.name }}</strong>
        </p>
        <p class="muted">{{ formatPeriod(session.startDate, session.endDate) }}</p>
      </div>
      <p v-if="inSession(id) === undefined" class="muted">{{ text.common.loading }}</p>
      <template v-else-if="inSession(id) && !joining">
        <p>{{ text.invite.alreadyIn }}</p>
        <button type="button" @click="open">{{ text.invite.open }}</button>
      </template>
      <template v-else>
        <p>{{ text.invite.question }}</p>
        <button type="button" :aria-disabled="joining" @click="join">{{ text.invite.join }}</button>
      </template>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </section>
  </LiveContent>
</template>
