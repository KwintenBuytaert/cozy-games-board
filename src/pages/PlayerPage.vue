<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Avatar from '../components/Avatar.vue'
import LiveContent from '../components/LiveContent.vue'
import PageHeader from '../components/PageHeader.vue'
import { loadFullPicture } from '../data/pictures'
import { mayEditPlayer, playerById, players } from '../data/players'
import { route } from '../router'
import { text } from '../text'

const { id } = route.params
const player = computed(() => playerById(id))

// The small picture is there right away. A new one means that the large one changed too.
const fullPicture = ref('')
watch(
  () => player.value?.thumbnail,
  async (thumbnail) => {
    fullPicture.value = ''
    if (!thumbnail) return
    const loaded = await loadFullPicture('players', id)
    if (thumbnail === player.value?.thumbnail) fullPicture.value = loaded
  },
  { immediate: true },
)
</script>

<template>
  <PageHeader :title="player?.name ?? text.players.title" back="/spelers">
    <template v-if="player && mayEditPlayer(id)" #action>
      <a class="button quiet" :href="`#/spelers/${id}/bewerken`">{{ text.players.edit }}</a>
    </template>
  </PageHeader>
  <LiveContent :list="players">
    <Avatar
      v-if="player"
      class="picture"
      kind="player"
      :id
      :name="player.name"
      :thumbnail="fullPicture || player.thumbnail"
      size="xl"
    />
    <p v-else>{{ text.players.notFound }}</p>
  </LiveContent>
</template>

<style scoped>
@media (max-width: 47.99rem) {
  .picture {
    justify-self: center;
  }
}
</style>
