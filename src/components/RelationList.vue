<script setup lang="ts">
import { computed } from 'vue'
import { playerById } from '../data/players'
import { RELATIONS, topRelation } from '../relations'
import type { Metrics } from '../scoring'
import { text } from '../text'
import Avatar from './Avatar.vue'

// With whom someone played most, their nemesis and their squire. Each links to that profile.
const { metrics } = defineProps<{
  metrics: Metrics
  who: string // the name of this player, or "jij"
}>()

const nameOf = (id: string) => playerById(id)?.name ?? text.players.unknown

const relations = computed(() =>
  RELATIONS.map((key) => {
    const { ids, others, count } = topRelation(metrics[key], nameOf)
    const people = ids.map((id) => ({
      id,
      name: nameOf(id),
      thumbnail: playerById(id)?.thumbnail ?? '',
    }))
    return { key, people, others, count }
  }),
)
</script>

<template>
  <div class="relations">
    <section v-for="{ key, people, others, count } in relations" :key="key">
      <p v-if="!count" class="small">{{ text.profile.relations[key].none }}</p>
      <template v-else>
        <div class="about">
          <h2>{{ text.profile.relations[key].title }}</h2>
          <p class="small">{{ text.profile.relations[key].count(count, who) }}</p>
        </div>
        <div class="people">
          <a v-for="{ id, name, thumbnail } in people" :key="id" :href="`#/spelers/${id}`">
            <Avatar kind="player" :id :name :thumbnail size="s" />
            <span class="grow">{{ name }}</span>
          </a>
          <span v-if="others" class="small">{{ text.profile.others(others) }}</span>
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.relations {
  display: grid;
  border-block: 1px solid var(--line);
}

section {
  padding: 0.375rem 0;
}

section + section {
  border-top: 1px solid var(--line);
}

.about {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  column-gap: 0.75rem;
}

.people {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 1rem;
}

a {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  min-height: 2.75rem;
  color: var(--text);
  line-height: 1.3;
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

@media (min-width: 48rem) {
  .relations {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 1.5rem;
  }

  section + section {
    border-top: 0;
  }

  .about {
    display: block;
  }
}
</style>
