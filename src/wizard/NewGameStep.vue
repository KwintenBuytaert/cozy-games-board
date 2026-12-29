<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import GameForm from '../components/GameForm.vue'
import type { GameFields } from '../data/games'
import { chooseGame, type Draft } from './steps'

// An extra step: the new game is chosen right away.
const props = defineProps<{ draft: Draft }>()
const emit = defineEmits<{ next: [] }>()

const form = useTemplateRef('form')
defineExpose({ dirty: computed(() => !!form.value?.dirty) })

function choose(id: string, _name: string, fields: GameFields) {
  chooseGame(props.draft, { id, ...fields })
  emit('next')
}
</script>

<template>
  <GameForm ref="form" @saved="choose" />
</template>
