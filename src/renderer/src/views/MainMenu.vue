<template>
  <div class="screen">
    <h1>Название игры</h1>
    <button @click="$emit('play')">Играть</button>
    <button @click="$emit('tutorial')">Туториал</button>
    <button @click="$emit('leaderboard')">Таблица лидеров</button>
  </div>
</template>

<script setup lang="ts">
defineEmits(['play', 'tutorial', 'leaderboard']);
</script>

<style scoped>
.screen { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 40px; }
button { padding: 10px 24px; font-size: 16px; cursor: pointer; }
</style>