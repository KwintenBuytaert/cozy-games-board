<script setup lang="ts">
import { namesOf } from '../data/players'
import AvatarStack from './AvatarStack.vue'

// A player, or a team with its members, as the wide part of a .row.
defineProps<{ playerIds: string[] }>()
</script>

<template>
  <span class="grow side">
    <!-- Overlapping, so a team leaves room for its names. -->
    <AvatarStack :player-ids :max="3" />
    <span class="names">{{ namesOf(playerIds) }}</span>
  </span>
</template>

<style scoped>
.side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.125rem 0.625rem;
}

/* Below the pictures when there is hardly any room next to them. */
.names {
  flex: 1 1 5rem;
  min-width: 0;
  line-height: 1.3;
}
</style>
