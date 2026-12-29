<script setup lang="ts">
import { computed } from 'vue'
import LargePicture from '../components/LargePicture.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import { mayEditPlayer, playerById, players } from '../data/players'
import { route } from '../router'
import { text } from '../text'

const { id } = route.params
const player = computed(() => playerById(id))
</script>

<template>
  <PageHeader :title="player?.name ?? text.players.title" back="/spelers">
    <template v-if="player && mayEditPlayer(id)" #action>
      <a class="button quiet" :href="`#/spelers/${id}/bewerken`">{{ text.players.edit }}</a>
    </template>
  </PageHeader>
  <LiveContent :list="players">
    <LargePicture
      v-if="player"
      kind="player"
      :id
      :name="player.name"
      :thumbnail="player.thumbnail"
    />
    <p v-else>{{ text.players.notFound }}</p>
  </LiveContent>
</template>
