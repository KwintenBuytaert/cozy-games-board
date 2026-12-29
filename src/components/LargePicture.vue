<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { loadFullPicture } from '../data/pictures'
import Avatar from './Avatar.vue'

// The picture on a detail page. The small one is there right away; the large one follows.
const props = defineProps<{
  kind: 'player' | 'game'
  id: string
  name: string
  thumbnail: string
}>()

const full = ref('')
const collection = computed(() => (props.kind === 'player' ? 'players' : 'games'))

// A new thumbnail means that the large picture changed too.
watch(
  () => props.thumbnail,
  async (thumbnail) => {
    full.value = ''
    if (!thumbnail) return
    const loaded = await loadFullPicture(collection.value, props.id)
    if (thumbnail === props.thumbnail) full.value = loaded
  },
  { immediate: true },
)
</script>

<template>
  <Avatar class="picture" :kind :id :name :thumbnail="full || thumbnail" size="xl" />
</template>

<style scoped>
@media (max-width: 47.99rem) {
  .picture {
    justify-self: center;
  }
}
</style>
