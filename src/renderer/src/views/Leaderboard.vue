<template>
  <div class="leaderboard-screen">
    <div class="card">
      <h2>🏆 Таблица лидеров</h2>
      <ol class="list">
        <li v-for="p in players" :key="p.rank" :class="{ current: p.isCurrentUser }">
          <span class="rank">{{ p.rank }}</span>
          <span class="name">{{ p.username }}</span>
          <span class="score">{{ p.score }}</span>
        </li>
      </ol>
      <button class="btn" @click="$emit('back')">← Назад</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LeaderboardEntry } from '../types/game';
defineProps<{ players: LeaderboardEntry[] }>();
defineEmits(['back']);
</script>

<style scoped>
.leaderboard-screen {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(180deg, #0b1f12 0%, #06110a 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  color: #e8f5e9;
  font-family: 'Segoe UI', sans-serif;
}
.card {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  padding: 32px 40px;
  width: 100%;
  max-width: 560px;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6);
}
h2 { margin-top: 0; font-size: 32px; color: #81c784; text-align: center; }
.list {
  list-style: none;
  padding: 0;
  margin: 0 0 24px;
  background: rgba(0, 0, 0, 0.25);
  border-radius: 12px;
  overflow: hidden;
}
.list li {
  display: flex;
  justify-content: space-between;
  padding: 12px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 18px;
}
.list li:last-child { border-bottom: none; }
.list li.current {
  background: rgba(102, 187, 106, 0.25);
  font-weight: 700;
  color: #a5d6a7;
}
.rank { width: 40px; opacity: 0.7; }
.name { flex: 1; }
.score { font-weight: 700; color: #fff59d; }
.btn {
  display: block;
  margin: 0 auto;
  padding: 12px 28px;
  font-size: 18px;
  font-weight: 700;
  border-radius: 12px;
  border: none;
  background: linear-gradient(180deg, #66bb6a 0%, #2e7d32 100%);
  color: #fff;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.btn:hover { transform: translateY(-2px); }
</style>