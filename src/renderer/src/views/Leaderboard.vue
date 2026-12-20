<template>
  <div class="screen">
    <h2>Таблица лидеров</h2>
    <ol class="list">
      <li v-for="p in players" :key="p.rank" :class="{ current: p.isCurrentUser }">
        <span class="rank">{{ p.rank }}</span>
        <span class="name">{{ p.username }}</span>
        <span class="score">{{ p.score }}</span>
      </li>
    </ol>
    <button @click="$emit('back')">Назад</button>
  </div>
</template>

<script setup lang="ts">
import type { LeaderboardEntry } from '../types/game';
defineProps<{ players: LeaderboardEntry[] }>();
defineEmits(['back']);
</script>

<style scoped>
.screen { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; gap: 16px; padding: 40px; background: #1a1a1a; color: white; }
.list { list-style: none; padding: 0; margin: 0; width: 420px; max-height: 60vh; overflow-y: auto; background: #262626; border-radius: 12px; }
.list li { display: flex; justify-content: space-between; padding: 10px 16px; border-bottom: 1px solid #333; }
.list li.current { background: #2e4a2e; font-weight: bold; }
.rank { opacity: 0.6; width: 30px; }
.name { flex: 1; }
.score { font-weight: bold; }
button { padding: 12px 24px; cursor: pointer; border-radius: 8px; border: none; background: #4caf50; color: white; font-weight: bold; font-size: 16px; }
</style>