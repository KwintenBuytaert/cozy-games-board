<script setup lang="ts">
import { useTemplateRef } from 'vue'
import GameForm from '../components/GameForm.vue'
import PageHeader from '../components/PageHeader.vue'
import { beforeLeave, go } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const form = useTemplateRef('form')
beforeLeave(() => !!form.value?.dirty)

function done(_id: string, name: string) {
  showToast(text.common.added(name))
  go('/spellen', { replace: true })
}
</script>

<template>
  <PageHeader :title="text.games.new" back="/spellen" />
  <GameForm ref="form" @saved="done" />
</template>
