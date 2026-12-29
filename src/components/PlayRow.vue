<script setup lang="ts">
import { computed } from 'vue'
import { gameById } from '../data/games'
import { namesOf } from '../data/players'
import type { PlaySummary } from '../data/types'
import { formatShortDate, formatTime } from '../format'
import type { ScoredPlay } from '../play-history'
import { formatScore, playPath } from '../plays'
import { text } from '../text'
import Avatar from './Avatar.vue'
import AvatarStack from './AvatarStack.vue'
import Crown from './Crown.vue'

// One play in a list, inside an <li>: the game, who won and who played. The game links to its own page
// and the rest of the row to the play. In a list by score it shows that score, who had it and the date.
const { play, scored } = defineProps<{
  play: PlaySummary
  sessionId: string
  scored?: ScoredPlay
}>()

const MAX_AVATARS = 4

const game = computed(() => gameById(play.gameId))
const gameName = computed(() => game.value?.name ?? text.history.unknownGame)

const playerIds = computed(() => play.sides.flatMap((side) => side.playerIds))
const winnerIds = computed(() =>
  play.sides.filter(({ position }) => position === 1).flatMap((side) => side.playerIds),
)

const together = computed(() => {
  if (play.mode !== 'coop') return ''
  return winnerIds.value.length ? text.history.wonTogether : text.history.lostTogether
})
const named = computed(() => scored?.playerIds ?? winnerIds.value)
const names = computed(() => together.value || namesOf(named.value))
const won = computed(() => named.value.some((id) => winnerIds.value.includes(id)))

const when = computed(() => {
  const playedAt = play.playedAt.toDate()
  return scored ? formatShortDate(playedAt) : formatTime(playedAt)
})

// The crown and the pictures say nothing to a screen reader.
const label = computed(() => {
  const result = scored
    ? text.history.scoredBy(formatScore(scored.score), names.value)
    : together.value || text.history.wonBy(names.value)
  return text.history.open(gameName.value, when.value, result)
})
</script>

<template>
  <div class="row play">
    <a class="game picture" :href="`#/spellen/${play.gameId}`" tabindex="-1" aria-hidden="true">
      <Avatar kind="game" :id="play.gameId" :name="gameName" :thumbnail="game?.thumbnail ?? ''" size="s" />
    </a>
    <div class="grow lines">
      <div class="line">
        <a class="grow game" :href="`#/spellen/${play.gameId}`">{{ gameName }}</a>
        <span class="small when">{{ when }}</span>
      </div>
      <div class="line">
        <a class="grow result" :href="`#${playPath(sessionId, play.id)}`" :aria-label="label">
          <Crown v-if="won" :class="{ won }" />
          <span class="names">{{ names }}</span>
        </a>
        <span class="players" role="img" :aria-label="namesOf(playerIds)">
          <AvatarStack :player-ids :max="MAX_AVATARS" />
          <span class="small others">
            {{ playerIds.length > MAX_AVATARS ? `+${playerIds.length - MAX_AVATARS}` : '' }}
          </span>
        </span>
      </div>
    </div>
    <span v-if="scored" class="score">{{ formatScore(scored.score) }}</span>
  </div>
</template>

<style scoped>
/* Isolated, so that its links stay below the button and the navigation at the bottom. */
.play {
  position: relative;
  isolation: isolate;
}

.play:has(.result:hover) {
  background: var(--soft);
}

.lines {
  display: grid;
}

.line {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

/* Above the link to the play, which covers the row. */
.game {
  z-index: 1;
  text-decoration: none;
}

.game:not(.picture) {
  flex: 0 1 auto;
  margin-right: auto;
  color: var(--text);
  font-weight: 600;
  line-height: 1.3;
}

.game:not(.picture):hover {
  text-decoration: underline;
}

.result {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  color: var(--text);
  line-height: 1.3;
  text-decoration: none;
}

.result::after {
  position: absolute;
  inset: 0;
  content: '';
}

.result:focus-visible {
  outline: none;
}

.result:focus-visible::after {
  outline: 3px solid var(--accent);
  outline-offset: -3px;
}

.won {
  color: var(--accent);
}

/* A large winning team would take half of the screen. */
.names {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.when,
.others,
.score {
  flex: none;
  font-variant-numeric: tabular-nums;
}

.players {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.25rem;
}

.others:empty {
  display: none;
}

.score {
  min-width: 2.5rem;
  font: 700 1.375rem/1 var(--font-title);
  text-align: end;
}

/* Room for everything next to each other, in columns that line up between rows. */
@media (min-width: 48rem) {
  .lines {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 7.5rem auto;
    align-items: center;
    column-gap: 0.75rem;
  }

  .line {
    display: contents;
  }

  .game:not(.picture) {
    justify-self: start;
  }

  .when {
    order: 1;
    min-width: 3rem;
    text-align: end;
  }
}
</style>
