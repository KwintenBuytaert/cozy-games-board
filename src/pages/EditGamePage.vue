<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import GameForm from '../components/GameForm.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import { gameById, games } from '../data/games'
import { beforeLeave, goBack, route } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const { id } = route.params
const detail = `/spellen/${id}`
const game = computed(() => gameById(id))

const form = useTemplateRef('form')
beforeLeave(() => !!form.value?.dirty)

function done() {
  showToast(text.common.saved)
  goBack(detail)
}
</script>

<template>
  <PageHeader :title="text.games.editTitle" :back="detail" />
  <LiveContent :list="games">
    <GameForm v-if="game" ref="form" :game @saved="done">
      <template #actions>
        <button type="button" class="quiet" @click="goBack(detail)">{{ text.common.cancel }}</button>
      </template>
    </GameForm>
    <p v-else>{{ text.games.notFound }}</p>
  </LiveContent>
</template>
