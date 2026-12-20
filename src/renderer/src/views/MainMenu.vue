<template>
  <div class="screen">
    <h1>Trash Rush</h1>
    <p class="subtitle">10 минут, одна карта, гора мусора</p>
    <div class="buttons">
      <button @click="$emit('play')">Играть</button>
      <button @click="$emit('tutorial')">Туториал</button>
      <button @click="$emit('leaderboard')">Таблица лидеров</button>
    </div>
    <div class="settings">
      <label>
        <input type="checkbox" :checked="musicOn" @change="$emit('toggle-music', ($event.target as HTMLInputElement).checked)" />
        Фоновая музыка
      </label>
      <label>
        <input type="checkbox" :checked="ambientOn" @change="$emit('toggle-ambient', ($event.target as HTMLInputElement).checked)" />
        Звуки парка
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ musicOn: boolean; ambientOn: boolean }>();
defineEmits(['play', 'tutorial', 'leaderboard', 'toggle-music', 'toggle-ambient']);
</script>

<style scoped>
.screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  gap: 16px;
  background: linear-gradient(rgba(0,0,0,0.5), rgba(0,0,0,0.5)), url('/assets/sprites/map_park.png') center/cover no-repeat;
  color: white;
}
h1 { font-size: 64px; margin: 0; text-shadow: 0 4px 12px rgba(0,0,0,0.8); }
.subtitle { opacity: 0.8; margin-bottom: 16px; }
.buttons { display: flex; flex-direction: column; gap: 12px; width: 260px; }
button { padding: 14px 24px; font-size: 18px; cursor: pointer; border-radius: 8px; border: none; background: #4caf50; color: white; font-weight: bold; }
button:hover { background: #43a047; }
.settings { margin-top: 24px; display: flex; flex-direction: column; gap: 8px; }
label { display: flex; align-items: center; gap: 8px; cursor: pointer; }
</style>