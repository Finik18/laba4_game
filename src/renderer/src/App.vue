<template>
  <Transition name="fade" mode="out-in">
    <MainMenu
      v-if="screen === 'menu'"
      key="menu"
      :music-on="musicOn"
      :ambient-on="ambientOn"
      @play="startGame"
      @tutorial="screen = 'tutorial'"
      @leaderboard="screen = 'leaderboard'"
      @toggle-music="setMusic"
      @toggle-ambient="setAmbient"
      @exit="exitApp"
    />
    <Tutorial
      v-else-if="screen === 'tutorial'"
      key="tutorial"
      @back="screen = 'menu'"
    />
    <Leaderboard
      v-else-if="screen === 'leaderboard'"
      key="leaderboard"
      :players="players"
      @back="screen = 'menu'"
    />
    <GameView
      v-else-if="screen === 'game'"
      key="game"
      @game-over="onGameOver"
      @pause="screen = 'menu'"
    />
    <Results
      v-else-if="screen === 'results'"
      key="results"
      :score="finalScore"
      :place="finalPlace"
      @restart="startGame"
      @menu="screen = 'menu'"
    />
  </Transition>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import MainMenu from './views/MainMenu.vue';
import Tutorial from './views/Tutorial.vue';
import Leaderboard from './views/Leaderboard.vue';
import Results from './views/Results.vue';
import GameView from './views/GameView.vue';
import { audio } from './game/audio';
import type { LeaderboardEntry } from './types/game';

const screen = ref<'menu' | 'tutorial' | 'leaderboard' | 'game' | 'results'>('menu');
const musicOn = ref(true);
const ambientOn = ref(true);
const finalScore = ref(0);
const finalPlace = ref(0);

const players = ref<LeaderboardEntry[]>([
  { rank: 1, username: 'EcoHero', score: 250 },
  { rank: 2, username: 'CleanMaster', score: 180 },
  { rank: 3, username: 'ParkKeeper', score: 120 },
]);

function startGame() {
  if (musicOn.value) audio.setMusicEnabled(true);
  if (ambientOn.value) audio.setAmbientEnabled(true);
  screen.value = 'game';
}

function setMusic(on: boolean) {
  musicOn.value = on;
  audio.setMusicEnabled(on);
}

function setAmbient(on: boolean) {
  ambientOn.value = on;
  audio.setAmbientEnabled(on);
}

function exitApp() {
  window.close();
}

function onGameOver(score: number) {
  finalScore.value = score;
  const newEntry: LeaderboardEntry = {
    rank: players.value.length + 1,
    username: 'Вы',
    score,
    isCurrentUser: true,
  };
  players.value = [...players.value, newEntry]
    .sort((a, b) => b.score - a.score)
    .map((p, i) => ({ ...p, rank: i + 1 }));
  finalPlace.value = players.value.find((p) => p.isCurrentUser)?.rank ?? 0;
  screen.value = 'results';
}

onMounted(() => {
  if (musicOn.value) audio.setMusicEnabled(true);
  if (ambientOn.value) audio.setAmbientEnabled(true);

  const unlock = () => {
    if (musicOn.value) audio.setMusicEnabled(true);
    if (ambientOn.value) audio.setAmbientEnabled(true);
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
});
</script>

<style>
body {
  margin: 0;
  background: #0a1410;
  color: white;
  font-family: 'Segoe UI', sans-serif;
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.35s ease, transform 0.35s ease;
}
.fade-enter-from {
  opacity: 0;
  transform: scale(1.02);
}
.fade-leave-to {
  opacity: 0;
  transform: scale(0.98);
}
</style>