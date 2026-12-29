<script setup lang="ts">
import { computed } from 'vue'
import { meepleColor } from '../meeple'
import Meeple from './Meeple.vue'

// Always show the name next to it: colors repeat, and screen readers skip the avatar.
const props = withDefaults(
  defineProps<{
    kind: 'player' | 'game'
    id: string
    name: string
    thumbnail: string // '' shows a meeple or a letter
    size?: 's' | 'm' | 'l' | 'xl'
  }>(),
  { size: 'm' },
)

const meeple = computed(() => props.kind === 'player' && !props.thumbnail)
// Spreading keeps an emoji in one piece.
const letter = computed(() => [...props.name.trim()][0]?.toUpperCase())
</script>

<template>
  <span
    :class="['avatar', kind, size, { meeple }]"
    :style="meeple ? { '--meeple': meepleColor(id) } : undefined"
  >
    <img v-if="thumbnail" :src="thumbnail" alt="" />
    <Meeple v-else-if="meeple" />
    <span v-else aria-hidden="true">{{ letter }}</span>
  </span>
</template>

<style scoped>
.avatar {
  --size: 3rem;
  display: grid;
  flex: none;
  place-items: center;
  width: var(--size);
  height: var(--size);
  overflow: hidden;
  background: var(--soft);
  color: var(--accent);
  font: 700 calc(var(--size) * 0.36) / 1 var(--font-title);
}

.s {
  --size: 2rem;
}

.l {
  --size: 4.5rem;
}

.xl {
  --size: 12rem;
}

.player {
  border-radius: 50%;
}

.game {
  border-radius: min(var(--radius-s), 25%);
}

.meeple {
  background: color-mix(in srgb, var(--meeple) 20%, var(--surface));
}

.meeple svg {
  width: 72%;
  height: 72%;
}

img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
