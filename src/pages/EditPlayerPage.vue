<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import PlayerForm from '../components/PlayerForm.vue'
import { mayEditPlayer, playerById, players } from '../data/players'
import { beforeLeave, go, route } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const { id } = route.params
const profile = `/spelers/${id}`
const allowed = mayEditPlayer(id)
const player = computed(() => playerById(id))

const form = useTemplateRef('form')
beforeLeave(() => !!form.value?.dirty)

onMounted(() => {
  if (!allowed) go(profile, { replace: true })
})

function done() {
  showToast(text.players.saved)
  go(profile, { replace: true })
}
</script>

<template>
  <PageHeader :title="text.players.editTitle" :back="profile" />
  <LiveContent v-if="allowed" :list="players">
    <PlayerForm v-if="player" ref="form" :player @saved="done" />
    <p v-else>{{ text.players.notFound }}</p>
  </LiveContent>
</template>
