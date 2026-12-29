<script setup lang="ts">
import { watch } from 'vue'
import GameList from '../components/GameList.vue'
import PageHeader from '../components/PageHeader.vue'
import { games } from '../data/games'
import { restoreScroll } from '../router'
import { text } from '../text'

watch(() => games.loading, restoreScroll, { flush: 'post' })
</script>

<template>
  <PageHeader :title="text.games.title">
    <template #action>
      <a class="button" href="#/spellen/nieuw">{{ text.games.new }}</a>
    </template>
  </PageHeader>
  <GameList :link="(game) => `/spellen/${game.id}`" />
</template>
