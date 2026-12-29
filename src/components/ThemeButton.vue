<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { text } from '../text'
import { color, COLORS, mode, MODES } from '../theme'
import ModalDialog from './ModalDialog.vue'

const dialog = useTemplateRef('dialog')
</script>

<template>
  <button class="quiet" aria-haspopup="dialog" @click="dialog?.open()">{{ text.theme.title }}</button>

  <ModalDialog ref="dialog" :title="text.theme.title">
    <fieldset>
      <legend>{{ text.theme.mode }}</legend>
      <ul class="list">
        <li v-for="option in MODES" :key="option">
          <label class="row">
            <span class="grow">{{ text.theme.modes[option] }}</span>
            <input v-model="mode" type="radio" name="mode" :value="option" />
          </label>
        </li>
      </ul>
    </fieldset>
    <fieldset>
      <legend>{{ text.theme.color }}</legend>
      <ul class="list">
        <li v-for="option in COLORS" :key="option">
          <label class="row">
            <!-- The attribute gives it the colors of that theme. -->
            <span class="swatch" :data-color="option" />
            <span class="grow">{{ text.theme.colors[option] }}</span>
            <input v-model="color" type="radio" name="color" :value="option" />
          </label>
        </li>
      </ul>
    </fieldset>
  </ModalDialog>
</template>

<style scoped>
.swatch {
  flex: none;
  width: 2rem;
  height: 2rem;
  border: 1px solid var(--edge);
  border-radius: 50%;
  background: linear-gradient(90deg, var(--fill) 50%, var(--second) 50%);
}
</style>
