<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { account } from './account'
import Avatar from './components/Avatar.vue'
import ConfirmDialog from './components/ConfirmDialog.vue'
import LinkPlayerDialog from './components/LinkPlayerDialog.vue'
import LiveContent from './components/LiveContent.vue'
import PageHeader from './components/PageHeader.vue'
import { isTaken, linkPlayer, members, revokeAccess, waitingMembers } from './data/members'
import { playerById } from './data/players'
import { errorMessage } from './data/save'
import type { Member } from './data/types'
import { restoreScroll } from './router'
import { text } from './text'
import { showToast } from './toast'

const linkDialog = useTemplateRef('linkDialog')
const moreDialog = useTemplateRef('moreDialog')
const againDialog = useTemplateRef('againDialog')
const revokeDialog = useTemplateRef('revokeDialog')

const selected = ref<Member>() // the account that the open dialog is about

const groups = computed(() => [
  { title: text.admin.waiting, members: waitingMembers.value, waiting: true },
  {
    title: text.admin.accounts,
    members: members.items.filter(({ role }) => role !== 'pending'),
    waiting: false,
  },
])

watch(() => members.loading, restoreScroll, { flush: 'post' })

const nameOf = (member?: Member) => member?.name || member?.email || ''
const playerOf = (member?: Member) => playerById(member?.playerId ?? '')

async function approve(member: Member) {
  const player = playerOf(member)
  if (!player || isTaken(player.id, member.id)) return linkDialog.value!.open(member)

  // Had access before, and still has a player.
  selected.value = member
  if (await againDialog.value!.ask()) {
    await change(() => linkPlayer(member, player.id), text.admin.approved(nameOf(member)))
  }
}

function showMore(member: Member) {
  selected.value = member
  moreDialog.value!.showModal()
}

async function revoke(member: Member) {
  moreDialog.value!.close()
  if (await revokeDialog.value!.ask()) {
    await change(() => revokeAccess(member), text.admin.revoked(nameOf(member)))
  }
}

async function change(work: () => Promise<unknown>, success: string) {
  try {
    await work()
    showToast(success)
  } catch (error) {
    showToast(errorMessage(error))
  }
}
</script>

<template>
  <PageHeader :title="text.admin.title" />
  <LiveContent :list="members">
    <template v-for="group in groups" :key="group.title">
      <section v-if="group.members.length">
        <h2>
          {{ group.title }}
          <span :class="group.waiting ? 'badge' : 'count'">{{ group.members.length }}</span>
        </h2>
        <ul class="list">
          <li v-for="member in group.members" :key="member.id" class="row">
            <Avatar
              kind="player"
              :id="member.playerId || member.id"
              :name="nameOf(member)"
              :thumbnail="playerOf(member)?.thumbnail ?? ''"
              size="s"
            />
            <div class="grow who">
              <span class="name">
                <strong>{{ nameOf(member) }}</strong>
                <span v-if="member.role === 'admin'" class="small">
                  {{ member.id === account.uid ? text.admin.adminYou : text.admin.admin }}
                </span>
              </span>
              <span v-if="playerOf(member)" class="small player">
                {{ text.admin.player(playerOf(member)!.name) }}
              </span>
              <span class="small email">{{ member.email }}</span>
            </div>
            <button v-if="group.waiting" class="compact" @click="approve(member)">
              {{ text.admin.approve }}
            </button>
            <button v-else-if="!member.playerId" class="compact" @click="linkDialog!.open(member)">
              {{ text.admin.link }}
            </button>
            <button
              v-if="member.role === 'player'"
              class="quiet more"
              aria-haspopup="dialog"
              :aria-label="text.admin.more(nameOf(member))"
              @click="showMore(member)"
            >
              ⋯
            </button>
            <!-- Keeps the columns in line. -->
            <span v-else-if="member.role === 'admin' && member.playerId" class="more" />
          </li>
        </ul>
      </section>
    </template>
  </LiveContent>

  <LinkPlayerDialog ref="linkDialog" />

  <dialog ref="moreDialog" aria-labelledby="more-title" @click.self="moreDialog?.close()">
    <div v-if="selected" class="sheet">
      <div>
        <h2 id="more-title">{{ nameOf(selected) }}</h2>
        <p class="small">{{ selected.email }}</p>
        <p v-if="playerOf(selected)" class="small">
          {{ text.admin.player(playerOf(selected)!.name) }}
        </p>
      </div>
      <a v-if="playerOf(selected)" class="button quiet" :href="`#/spelers/${selected.playerId}`">
        {{ text.admin.profile }}
      </a>
      <button class="quiet error" @click="revoke(selected)">{{ text.admin.revoke }}</button>
      <button class="quiet" @click="moreDialog?.close()">{{ text.common.close }}</button>
    </div>
  </dialog>

  <ConfirmDialog
    ref="againDialog"
    :title="text.admin.approveAgain(nameOf(selected))"
    :text="text.admin.approveAgainText(playerOf(selected)?.name ?? '')"
    :confirm="text.admin.approve"
  />
  <ConfirmDialog
    ref="revokeDialog"
    :title="text.admin.revokeTitle(nameOf(selected))"
    :text="text.admin.revokeText"
    :confirm="text.admin.revoke"
  />
</template>

<style scoped>
.row {
  gap: 0.5rem;
  padding-block: 0.25rem;
}

.count {
  font-weight: 400;
}

/* Always two lines on a phone: the name, then the player and as much of the email as fits. The
   dialogs show the whole email. */
.who {
  display: grid;
  grid-template-columns: fit-content(70%) minmax(0, 1fr);
  column-gap: 0.75rem;
  line-height: 1.35;
}

.name {
  grid-column: 1 / -1;
}

.name .small {
  margin-left: 0.25rem;
}

strong {
  font-weight: 600;
}

.player,
.email {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.email {
  grid-column-end: -1;
}

.email:nth-child(2) {
  grid-column-start: 1; /* no player */
}

.compact {
  flex: none;
  padding-inline: 0.5rem;
  font-size: 0.875rem;
}

.more {
  flex: none;
  width: 2.75rem;
  padding: 0;
}

.sheet {
  display: grid;
  gap: 0.75rem;
  padding: 1.25rem;
  overflow-wrap: anywhere;
}

.sheet h2 {
  color: var(--text);
  font-size: 1.25rem;
}

.sheet .error {
  color: var(--error);
}

@media (min-width: 48rem) {
  .who {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    align-items: center;
  }

  .name,
  .email {
    grid-column: 1;
  }

  .player {
    grid-area: 1 / 2 / 3 / 3;
  }
}
</style>
