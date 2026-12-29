<script setup lang="ts">
const title = 'Cozy Games Board'
</script>

<template>
  <main>
    <img :src="'./icon.svg'" alt="" width="72" height="72" />
    <h1>{{ title }}</h1>
    <p>Board game rules, sessions and scores in one place.</p>
  </main>
</template>

<style scoped>
main {
  max-width: 40rem;
  margin: 0 auto;
  padding: 4rem 1.5rem;
}

img {
  border-radius: 1rem;
}

h1 {
  margin: 1.25rem 0 0.5rem;
  font-size: 2rem;
  line-height: 1.15;
}

p {
  margin: 0;
}
</style>
