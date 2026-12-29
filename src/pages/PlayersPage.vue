<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { account } from '../account'
import Avatar from '../components/Avatar.vue'
import EmptyState from '../components/EmptyState.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import { players } from '../data/players'
import { restoreScroll } from '../router'
import { matchesSearch } from '../search'
import { text } from '../text'

const query = ref('')
const found = computed(() => players.items.filter(({ name }) => matchesSearch(name, query.value)))

watch(() => players.loading, restoreScroll, { flush: 'post' })
</script>

<template>
  <PageHeader :title="text.players.title">
    <template #action>
      <a class="button" href="#/spelers/nieuw">{{ text.players.new }}</a>
    </template>
  </PageHeader>
  <LiveContent :list="players">
    <EmptyState v-if="!players.items.length" :title="text.players.empty" />
    <div v-else class="stack">
      <input
        v-model="query"
        type="search"
        :placeholder="text.players.search"
        :aria-label="text.players.search"
      />
      <ul v-if="found.length" class="list">
        <li v-for="player in found" :key="player.id">
          <a class="row" :href="`#/spelers/${player.id}`">
            <Avatar kind="player" :id="player.id" :name="player.name" :thumbnail="player.thumbnail" size="s" />
            <span class="grow">{{ player.name }}</span>
            <span v-if="player.id === account.playerId" class="small">{{ text.players.you }}</span>
          </a>
        </li>
      </ul>
      <p v-else class="muted" role="status">{{ text.common.noResults(query) }}</p>
    </div>
  </LiveContent>
</template>

<style scoped>
/* A name is short, so a wide screen has room for two next to each other. */
@media (min-width: 48rem) {
  .list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 1.5rem;
  }
}
</style>
