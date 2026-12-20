<template>
  <div class="screen">
    <h2>Время вышло!</h2>
    <p class="score">{{ score }}</p>
    <p class="place" v-if="place > 0">Позиция в таблице: {{ place }}</p>
    <div class="buttons">
      <button @click="$emit('restart')">Ещё раз</button>
      <button @click="$emit('menu')">В меню</button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ score: number; place: number }>();
defineEmits(['restart', 'menu']);
</script>

<style scoped>
.screen { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; gap: 16px; background: #1a1a1a; color: white; }
.score { font-size: 64px; font-weight: bold; margin: 0; color: #4caf50; }
.place { opacity: 0.8; }
.buttons { display: flex; gap: 12px; }
button { padding: 12px 24px; cursor: pointer; border-radius: 8px; border: none; background: #4caf50; color: white; font-weight: bold; font-size: 16px; }
</style>