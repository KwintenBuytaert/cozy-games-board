<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import { account } from '../account'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import PlayerToggleList from '../components/PlayerToggleList.vue'
import SessionForm from '../components/SessionForm.vue'
import { players } from '../data/players'
import { createSession, newSessionId, type SessionInput } from '../data/sessions'
import { beforeLeave, go } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const id = newSessionId()
const first = account.playerId ? [account.playerId] : [] // you take part, unless you say otherwise
const playerIds = ref(first)

const form = useTemplateRef('form')
const list = useTemplateRef('list')
let saved = false
beforeLeave(
  () =>
    !saved &&
    (!!form.value?.dirty || !!list.value?.dirty || playerIds.value.join() !== first.join()),
)

function create(input: SessionInput) {
  return createSession({ ...input, playerIds: playerIds.value }, id)
}

function done(name: string) {
  saved = true
  showToast(text.sessions.created(name))
  go(`/sessies/${id}`, { replace: true })
}
</script>

<template>
  <PageHeader :title="text.sessions.new" back="/sessies" />
  <SessionForm ref="form" :submit="text.common.save" :save="create" @saved="done">
    <section class="stack">
      <h2>{{ text.sessions.players }}</h2>
      <LiveContent :list="players">
        <PlayerToggleList ref="list" v-model="playerIds" :players="players.items" />
      </LiveContent>
    </section>
  </SessionForm>
</template>
