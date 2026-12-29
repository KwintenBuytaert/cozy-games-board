<script setup lang="ts">
import { computed } from 'vue'
import { account } from '../account'
import LiveContent from '../components/LiveContent.vue'
import MetricTiles from '../components/MetricTiles.vue'
import PageHeader from '../components/PageHeader.vue'
import PlayerPicture from '../components/PlayerPicture.vue'
import PlayHistory from '../components/PlayHistory.vue'
import RelationList from '../components/RelationList.vue'
import SessionSwitcher from '../components/SessionSwitcher.vue'
import { mayEditPlayer, playerById, players } from '../data/players'
import { currentSession, participantById, participants } from '../data/sessions'
import { route } from '../router'
import { text } from '../text'

// Everything below the name and picture is about the current session.
const { id } = route.params
const player = computed(() => playerById(id))
const participant = computed(() => participantById(id))
</script>

<template>
  <PageHeader :title="player?.name ?? text.players.title" back="/spelers">
    <template v-if="player && mayEditPlayer(id)" #action>
      <a class="button quiet" :href="`#/spelers/${id}/bewerken`">{{ text.common.edit }}</a>
    </template>
  </PageHeader>
  <LiveContent :list="players">
    <p v-if="!player">{{ text.players.notFound }}</p>
    <template v-else>
      <div class="top">
        <PlayerPicture :id :name="player.name" :thumbnail="player.thumbnail" />
        <div class="grow"><SessionSwitcher /></div>
      </div>
      <LiveContent v-if="currentSession" :list="participants">
        <!-- The same for everyone else in the app: it says nothing about other sessions. -->
        <p v-if="!participant" class="muted">{{ text.profile.notInSession }}</p>
        <template v-else>
          <MetricTiles :standing="participant" />
          <RelationList
            :metrics="participant"
            :who="id === account.playerId ? text.players.you : player.name"
          />
          <PlayHistory :player-id="id" />
        </template>
      </LiveContent>
    </template>
  </LiveContent>
</template>

<style scoped>
.top {
  display: flex;
  align-items: center;
  gap: 1rem;
}
</style>
