<script setup lang="ts">
import { computed } from 'vue'
import { namePartsOf, namesOf, playerById } from '../data/players'
import AvatarStack from './AvatarStack.vue'

// A player, or a team with its members, as the wide part of a .row. With `linked`, a player alone is one
// link to their profile, and in a team each name is.
const { playerIds, linked } = defineProps<{ playerIds: string[]; linked?: boolean }>()

const path = (id: string) => `#/spelers/${id}`
const single = computed(() => linked && playerIds.length === 1 && !!playerById(playerIds[0]))
</script>

<template>
  <component
    :is="single ? 'a' : 'span'"
    :class="['grow', 'side', { single }]"
    :href="single ? path(playerIds[0]) : undefined"
  >
    <!-- Overlapping, so a team leaves room for its names. -->
    <AvatarStack :player-ids :max="3" />
    <span class="names">
      <template v-if="linked && !single">
        <template v-for="({ text, id }, index) in namePartsOf(playerIds)" :key="index">
          <a v-if="id" :href="path(id)">{{ text }}</a>
          <template v-else>{{ text }}</template>
        </template>
      </template>
      <template v-else>{{ namesOf(playerIds) }}</template>
    </span>
  </component>
</template>

<style scoped>
.side {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.125rem 0.625rem;
}

.single {
  min-height: 2.75rem;
  text-decoration: none;
}

.single .names {
  text-decoration: underline;
}

/* Below the pictures when there is hardly any room next to them. */
.names {
  flex: 1 1 5rem;
  min-width: 0;
  line-height: 1.3;
}

/* Easier to hit with a finger, without moving the lines apart. */
.names a {
  padding-block: 0.5rem;
}
</style>
