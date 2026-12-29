<script setup lang="ts">
import { useTemplateRef } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import PlayerForm from '../components/PlayerForm.vue'
import { beforeLeave, go } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const form = useTemplateRef('form')
beforeLeave(() => !!form.value?.dirty)

function done(_id: string, name: string) {
  showToast(text.players.added(name))
  go('/spelers', { replace: true })
}
</script>

<template>
  <PageHeader :title="text.players.new" back="/spelers" />
  <PlayerForm ref="form" @saved="done" />
</template>
