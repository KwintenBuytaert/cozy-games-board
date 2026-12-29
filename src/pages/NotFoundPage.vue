<script setup lang="ts">
import PageHeader from '../components/PageHeader.vue'
import { text } from '../text'
</script>

<template>
  <PageHeader :title="text.notFound.title" />
  <p>{{ text.notFound.text }}</p>
  <p><a class="button" href="#/">{{ text.notFound.home }}</a></p>
</template>
