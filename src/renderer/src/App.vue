<template>
  <div v-if="currentUser && screen === 'menu'" class="account-badge">
    <span>Игрок: <b>{{ currentUser.username }}</b></span>
    <button @click="handleLogout">Сменить аккаунт</button>
  </div>

  <Transition name="fade" mode="out-in">
    <div v-if="!currentUser" key="auth" class="auth-screen">
      <div class="auth-card">
        <h1>TRASH RUSH</h1>
        <p class="auth-subtitle">Войдите или зарегистрируйтесь, чтобы попасть в меню</p>
        <input
          v-model="authUsername"
          placeholder="Никнейм (от 3 символов)"
          @keyup.enter="handleAuth('login')"
        />
        <input
          v-model="authPassword"
          type="password"
          placeholder="Пароль (от 4 символов)"
          @keyup.enter="handleAuth('login')"
        />
        <p v-if="authError" class="auth-error">{{ authError }}</p>
        <div class="auth-actions">
          <button @click="handleAuth('login')">Войти</button>
          <button class="btn-secondary" @click="handleAuth('register')">Регистрация</button>
        </div>
      </div>
    </div>

    <MainMenu
      v-else-if="screen === 'menu'"
      key="menu"
      :music-on="musicOn"
      :ambient-on="ambientOn"
      @play="startGame"
      @tutorial="screen = 'tutorial'"
      @leaderboard="openLeaderboard"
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
import { apiService, UserProfile } from './services/api';
import type { LeaderboardEntry } from './types/game';

const currentUser = ref<UserProfile | null>(apiService.getCurrentUser());
const authUsername = ref('');
const authPassword = ref('');
const authError = ref('');

const screen = ref<'menu' | 'tutorial' | 'leaderboard' | 'game' | 'results'>('menu');
const musicOn = ref(true);
const ambientOn = ref(true);
const finalScore = ref(0);
const finalPlace = ref(0);
const players = ref<LeaderboardEntry[]>([]);

function mapLeaderboard(
  top20: Array<{ rank: number; id: string; username: string; bestScore: number }>,
  currentRank: { rank: number; id: string; username: string; bestScore: number } | null
): LeaderboardEntry[] {
  const list: LeaderboardEntry[] = top20.map((item) => ({
    rank: item.rank,
    username: item.username,
    score: item.bestScore,
    isCurrentUser: item.id === currentUser.value?.id
  }));

  if (currentRank && !list.some((p) => p.isCurrentUser)) {
    list.push({
      rank: currentRank.rank,
      username: currentRank.username,
      score: currentRank.bestScore,
      isCurrentUser: true
    });
  }
  return list;
}
async function loadLeaderboard(): Promise<void> {
  const data = await apiService.getLeaderboard();
  players.value = mapLeaderboard(data.top20, data.currentUserRank);
}

async function handleAuth(mode: 'login' | 'register'): Promise<void> {
  authError.value = '';
  try {
    currentUser.value =
      mode === 'login'
        ? await apiService.login(authUsername.value, authPassword.value)
        : await apiService.register(authUsername.value, authPassword.value);
    authUsername.value = '';
    authPassword.value = '';
    await loadLeaderboard();
    screen.value = 'menu';
  } catch (err) {
    authError.value = err instanceof Error ? err.message : 'Ошибка авторизации';
  }
}

async function openLeaderboard(): Promise<void> {
  await loadLeaderboard();
  screen.value = 'leaderboard';
}

function startGame(): void {
  if (musicOn.value) audio.setMusicEnabled(true);
  if (ambientOn.value) audio.setAmbientEnabled(true);
  screen.value = 'game';
}

function setMusic(on: boolean): void {
  musicOn.value = on;
  audio.setMusicEnabled(on);
}

function setAmbient(on: boolean): void {
  ambientOn.value = on;
  audio.setAmbientEnabled(on);
}

function handleLogout(): void {
  apiService.logout();
  currentUser.value = null;
  screen.value = 'menu';
}

function exitApp(): void {
  window.close();
}

async function onGameOver(score: number): Promise<void> {
  finalScore.value = score;
  const res = await apiService.submitScore(score);
  currentUser.value = apiService.getCurrentUser();
  players.value = mapLeaderboard(res.top20, res.currentUserRank);
  finalPlace.value = res.currentUserRank?.rank ?? 0;
  screen.value = 'results';
}

onMounted(() => {
  if (currentUser.value) {
    void loadLeaderboard();
  }
  if (musicOn.value) audio.setMusicEnabled(true);
  if (ambientOn.value) audio.setAmbientEnabled(true);

  const unlock = (): void => {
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

.auth-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100vh;
}

.auth-card {
  background: #13241d;
  border: 1px solid #2a4d3e;
  border-radius: 14px;
  padding: 28px 32px;
  width: 340px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: center;
}

.auth-card h1 {
  margin: 0;
  color: #4caf50;
  letter-spacing: 1px;
}

.auth-subtitle {
  margin: 0 0 6px 0;
  color: #a8c5b8;
  font-size: 14px;
}

.auth-card input {
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid #2a4d3e;
  background: #0a1410;
  color: white;
  font-size: 15px;
}

.auth-actions {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

.auth-actions button {
  flex: 1;
  padding: 10px;
  border: none;
  border-radius: 6px;
  background: #4caf50;
  color: white;
  font-weight: bold;
  cursor: pointer;
}

.auth-actions .btn-secondary {
  background: #2d473c;
}

.auth-error {
  color: #ff6b6b;
  font-size: 13px;
  margin: 0;
}

.account-badge {
  position: fixed;
  top: 20px;
  right: 24px;
  z-index: 9999;
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(19, 36, 29, 0.95);
  border: 1px solid #4caf50;
  padding: 10px 16px;
  border-radius: 10px;
  font-size: 14px;
  color: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

.account-badge button {
  background: #2d473c;
  color: white;
  border: 1px solid #4caf50;
  border-radius: 6px;
  padding: 6px 12px;
  cursor: pointer;
  font-weight: bold;
}

.account-badge button:hover {
  background: #3b5c4e;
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
