<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import Avatar from '../components/Avatar.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import InviteButton from '../components/InviteButton.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import { players } from '../data/players'
import { errorMessage } from '../data/save'
import {
  followParticipants,
  inSession,
  mayEditSession,
  removeParticipant,
  sessionById,
  sessions,
} from '../data/sessions'
import type { Player } from '../data/types'
import { formatPeriod } from '../format'
import { route } from '../router'
import { text } from '../text'
import { showToast } from '../toast'

const { id } = route.params
const session = computed(() => sessionById(id))
const mayEdit = computed(() => mayEditSession(id))
const participants = followParticipants(() => id)

// By name, like the list of players.
const rows = computed(() => {
  const plays = new Map(participants.items.map((participant) => [participant.id, participant.plays]))
  return players.items
    .filter((player) => plays.has(player.id))
    .map((player) => ({ player, removable: mayEdit.value && plays.get(player.id) === 0 }))
})

const removeDialog = useTemplateRef('removeDialog')
const leaving = ref<Player>() // the player that the dialog is about

async function remove(player: Player) {
  leaving.value = player
  if (!(await removeDialog.value!.ask())) return
  try {
    await removeParticipant(id, player.id)
    showToast(text.sessions.removed(player.name))
  } catch (error) {
    showToast(errorMessage(error))
  }
}
</script>

<template>
  <PageHeader :title="session?.name ?? text.sessions.title" back="/sessies">
    <template v-if="mayEdit" #action>
      <a class="button quiet" :href="`#/sessies/${id}/bewerken`">{{ text.common.edit }}</a>
    </template>
  </PageHeader>
  <LiveContent :list="sessions">
    <p v-if="!session">
      {{ inSession(id) === undefined ? text.common.loading : text.sessions.notFound }}
    </p>
    <template v-else>
      <p class="muted">{{ formatPeriod(session.startDate, session.endDate) }}</p>
      <p v-if="inSession(id) === false">{{ text.sessions.private }}</p>
      <section v-else class="stack">
        <div class="top">
          <h2>
            {{ text.sessions.players }}
            <span v-if="participants.items.length" class="count">{{ participants.items.length }}</span>
          </h2>
          <div class="actions">
            <InviteButton :session />
            <a class="button" :href="`#/sessies/${id}/spelers`">{{ text.sessions.addPlayers }}</a>
          </div>
        </div>
        <LiveContent :list="participants">
          <LiveContent :list="players">
            <ul v-if="rows.length" class="list columns">
              <li v-for="{ player, removable } in rows" :key="player.id" class="person">
                <a class="row" :href="`#/spelers/${player.id}`">
                  <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
                  <span class="grow">{{ player.name }}</span>
                </a>
                <button
                  v-if="removable"
                  class="quiet remove"
                  :aria-label="text.sessions.remove(player.name)"
                  @click="remove(player)"
                >
                  ✕
                </button>
              </li>
            </ul>
            <p v-else class="muted">{{ text.sessions.noPlayers }}</p>
            <p v-if="mayEdit && rows.some(({ removable }) => !removable)" class="small">
              {{ text.sessions.hasPlays }}
            </p>
          </LiveContent>
        </LiveContent>
      </section>
    </template>
  </LiveContent>

  <ConfirmDialog
    ref="removeDialog"
    :title="text.sessions.removeTitle(leaving?.name ?? '')"
    :confirm="text.sessions.removeConfirm"
  />
</template>

<style scoped>
.top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.count {
  font-weight: 400;
}

.person {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.person .row {
  flex: 1;
  width: auto;
  min-width: 0;
}

.remove {
  flex: none;
  width: 2.75rem;
  padding: 0;
}
</style>
