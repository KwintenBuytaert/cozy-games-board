<script setup lang="ts">
import { computed } from 'vue'
import { namesOf, playerById } from '../data/players'
import Avatar from './Avatar.vue'

// A player, or a team with its members, as the wide part of a .row.
const props = defineProps<{ playerIds: string[] }>()

const MAX_AVATARS = 3
const shown = computed(() =>
  props.playerIds.slice(0, MAX_AVATARS).flatMap((id) => playerById(id) ?? []),
)
</script>

<template>
  <span class="grow side">
    <span class="avatars">
      <Avatar
        v-for="player in shown"
        :id="player.id"
        :key="player.id"
        kind="player"
        :name="player.name"
        :thumbnail="player.thumbnail"
        size="s"
      />
    </span>
    <span class="names">{{ namesOf(playerIds) }}</span>
  </span>
</template>

<style scoped>
.side,
.avatars {
  display: flex;
  align-items: center;
}

.side {
  flex-wrap: wrap;
  gap: 0.125rem 0.625rem;
}

/* Overlapping, so a team leaves room for its names. */
.avatars > * + * {
  margin-left: -1rem;
  box-shadow: 0 0 0 2px var(--bg);
}

/* Below the pictures when there is hardly any room next to them. */
.names {
  flex: 1 1 5rem;
  min-width: 0;
  line-height: 1.3;
}
</style>
