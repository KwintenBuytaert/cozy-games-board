<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import SessionForm from '../components/SessionForm.vue'
import {
  mayEditSession,
  sessionById,
  sessions,
  updateSession,
  type SessionInput,
} from '../data/sessions'
import { beforeLeave, go, route } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const { id } = route.params
const detail = `/sessies/${id}`
const session = computed(() => sessionById(id))

const form = useTemplateRef('form')
beforeLeave(() => !!form.value?.dirty)

function update(input: SessionInput) {
  return updateSession(id, input)
}

function done() {
  showToast(text.sessions.saved)
  go(detail, { replace: true })
}
</script>

<template>
  <PageHeader :title="text.sessions.editTitle" :back="detail" />
  <LiveContent :list="sessions">
    <p v-if="!session">{{ text.sessions.notFound }}</p>
    <p v-else-if="!mayEditSession(id)">{{ text.sessions.noEdit }}</p>
    <SessionForm
      v-else
      ref="form"
      :session
      :submit="text.common.save"
      :save="update"
      @saved="done"
    />
  </LiveContent>
</template>
