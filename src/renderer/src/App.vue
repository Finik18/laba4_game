<template>
  <MainMenu
    v-if="screen === 'menu'"
    :music-on="musicOn"
    :ambient-on="ambientOn"
    @play="startGame"
    @tutorial="screen = 'tutorial'"
    @leaderboard="screen = 'leaderboard'"
    @toggle-music="setMusic"
    @toggle-ambient="setAmbient"
  />
  <Tutorial v-else-if="screen === 'tutorial'" @back="screen = 'menu'" />
  <Leaderboard
    v-else-if="screen === 'leaderboard'"
    :players="players"
    @back="screen = 'menu'"
  />
  <GameView
    v-else-if="screen === 'game'"
    @game-over="onGameOver"
    @pause="screen = 'menu'"
  />
  <Results
    v-else-if="screen === 'results'"
    :score="finalScore"
    :place="finalPlace"
    @restart="startGame"
    @menu="screen = 'menu'"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue';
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
  audio.playAll();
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
</script>

<style>
body { margin: 0; background: #1a1a1a; color: white; font-family: sans-serif; }
</style>