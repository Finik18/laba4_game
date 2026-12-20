<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { GameTimer } from './game/timer';
import { NPCManager } from './game/npc';
import { ItemSpawner } from './game/spawner';
import { Player } from './game/player';
import { circlesOverlap } from './game/collision';
import { ActiveBonus, BonusType, Obstacle } from './types/game';
import { apiService, LeaderboardEntry, UserProfile } from './services/api';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const formattedTime = ref('10:00');
const isUrgent = ref(false);
const itemCount = ref(0);
const score = ref(0);
const activeBonuses = ref<ActiveBonus[]>([]);

const currentUser = ref<UserProfile | null>(apiService.getCurrentUser());
const authUsername = ref('');
const authPassword = ref('');
const authError = ref('');

const isGameOver = ref(false);
const isNewRecord = ref(false);
const playerRank = ref<LeaderboardEntry | null>(null);
const top20List = ref<LeaderboardEntry[]>([]);

const MAP_WIDTH = 1600;
const MAP_HEIGHT = 900;

const SPEED_UP_MULTIPLIER = 1.5;
const SLOW_DOWN_MULTIPLIER = 0.5;
const PRICE_BONUS_MULTIPLIER = 2;
const BONUS_PICKUP_RADIUS = 50;

const BONUS_INFO: Record<BonusType, { name: string; color: string }> = {
  speed: { name: 'Ускорение', color: '#2ecc71' },
  slow: { name: 'Замедление', color: '#1d4ed8' },
  price: { name: 'Цена мусора ×2', color: '#fee440' },
  radius: { name: 'Радиус подбора', color: '#000000' },
  reset: { name: 'Сброс', color: '#e63946' }
};

const timer = new GameTimer(600);
const npcManager = new NPCManager(MAP_WIDTH, MAP_HEIGHT);
const spawner = new ItemSpawner(40);
const player = new Player(MAP_WIDTH, MAP_HEIGHT);

const testObstacles: Obstacle[] = [
  { id: 'obs_1', type: 'flowerbed', x: 400, y: 300, width: 200, height: 120 },
  { id: 'obs_2', type: 'bench', x: 1000, y: 550, width: 220, height: 100 }
];

let animationFrameId = 0;
let lastTimestamp = 0;

const startSimulation = (): void => {
  cancelAnimationFrame(animationFrameId);
  timer.reset();
  timer.start();
  npcManager.initNPCs(8);
  player.reset();
  score.value = 0;
  isGameOver.value = false;
  isNewRecord.value = false;
  spawner.clearBonuses();
  const currentItems = [...spawner.getItems()];
  currentItems.forEach((item) => spawner.removeItem(item.id));

  lastTimestamp = performance.now();
  animationFrameId = requestAnimationFrame(gameLoop);
};

const handleAuth = async (mode: 'login' | 'register'): Promise<void> => {
  authError.value = '';
  try {
    currentUser.value =
      mode === 'login'
        ? await apiService.login(authUsername.value, authPassword.value)
        : await apiService.register(authUsername.value, authPassword.value);
    authUsername.value = '';
    authPassword.value = '';
    startSimulation();
  } catch (err) {
    authError.value = err instanceof Error ? err.message : 'Ошибка авторизации';
  }
};

const handleLogout = (): void => {
  cancelAnimationFrame(animationFrameId);
  apiService.logout();
  currentUser.value = null;
};

const onKeyDown = (event: KeyboardEvent): void => {
  if (!currentUser.value || document.activeElement?.tagName === 'INPUT') return;
  if (!player.isMoveKey(event.code)) return;
  event.preventDefault();
  player.handleKeyDown(event.code);
};

const onKeyUp = (event: KeyboardEvent): void => {
  player.handleKeyUp(event.code);
};

const onWindowBlur = (): void => {
  player.clearInput();
};

const getPickupRadius = (): number => {
  return spawner.hasBonus('radius') ? BONUS_PICKUP_RADIUS : player.radius;
};

const getSpeedMultiplier = (): number => {
  const isFast = spawner.hasBonus('speed');
  const isSlow = spawner.hasBonus('slow');
  if (isFast === isSlow) return 1;
  return isFast ? SPEED_UP_MULTIPLIER : SLOW_DOWN_MULTIPLIER;
};

const collectItems = (): void => {
  const pickupRadius = getPickupRadius();

  for (const item of [...spawner.getItems()]) {
    if (!circlesOverlap(player.x, player.y, pickupRadius, item.x, item.y, item.radius)) continue;

    spawner.removeItem(item.id);

    if (item.category !== 'bonus') {
      score.value += item.points * (spawner.hasBonus('price') ? PRICE_BONUS_MULTIPLIER : 1);
    } else if (item.bonusType === 'reset') {
      spawner.clearBonuses();
    } else if (item.bonusType) {
      spawner.activateBonus(item.bonusType);
    }
  }
};

const finishRound = async (): Promise<void> => {
  try {
    const res = await apiService.submitScore(score.value);
    isNewRecord.value = res.isNewRecord;
    playerRank.value = res.currentUserRank;
    top20List.value = res.top20;
    currentUser.value = apiService.getCurrentUser();
  } catch (err) {
    console.error('Ошибка сохранения результата:', err);
  }
};

const gameLoop = (timestamp: number): void => {
  const deltaTime = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;

  timer.update(deltaTime);
  spawner.updateBonuses(deltaTime);

  if (!timer.isFinished()) {
    player.update(deltaTime, testObstacles, getSpeedMultiplier());
    collectItems();
    npcManager.update(deltaTime, (pos) => {
      spawner.spawnFromNPC(pos, testObstacles);
    });
  } else if (!isGameOver.value) {
    isGameOver.value = true;
    void finishRound();
  }

  formattedTime.value = timer.getFormattedTime();
  isUrgent.value = timer.isUrgentPhase();
  itemCount.value = spawner.getItems().length;
  activeBonuses.value = spawner.getActiveBonuses().map((bonus) => ({ ...bonus }));

  render();
  animationFrameId = requestAnimationFrame(gameLoop);
};
const render = (): void => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#2e5a27';
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

  ctx.fillStyle = '#6c757d';
  for (const obs of testObstacles) {
    ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
  }

  for (const item of spawner.getItems()) {
    if (item.category === 'trash_basic') {
      ctx.fillStyle = '#f8f9fa';
    } else if (item.category === 'trash_rare') {
      ctx.fillStyle = '#c77dff';
    } else {
      ctx.fillStyle = item.bonusType ? BONUS_INFO[item.bonusType].color : '#ffffff';
    }
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#ff6b35';
  for (const npc of npcManager.getNPCs()) {
    ctx.beginPath();
    ctx.arc(npc.x, npc.y, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  if (spawner.hasBonus('radius')) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, BONUS_PICKUP_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#4dabf7';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
};

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  if (currentUser.value) {
    startSimulation();
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onWindowBlur);
  cancelAnimationFrame(animationFrameId);
});
</script>

<template>
  <div class="wrapper">
    <!-- Экран входа / регистрации перед началом игры -->
    <div v-if="!currentUser" class="auth-screen">
      <div class="auth-card">
        <h1>Trash Rush</h1>
        <p class="auth-subtitle">Войдите или зарегистрируйтесь, чтобы начать уборку</p>
        <input v-model="authUsername" placeholder="Никнейм (от 3 символов)" @keyup.enter="handleAuth('login')" />
        <input
          v-model="authPassword"
          type="password"
          placeholder="Пароль (от 4 символов)"
          @keyup.enter="handleAuth('login')"
        />
        <p v-if="authError" class="auth-error">{{ authError }}</p>
        <div class="auth-actions">
          <button @click="handleAuth('login')">Войти и играть</button>
          <button class="btn-secondary" @click="handleAuth('register')">Регистрация</button>
        </div>
      </div>
    </div>

    <!-- Игровой экран -->
    <template v-else>
      <div class="hud">
        <span>Очки: {{ score }}</span>
        <span :class="['timer', { urgent: isUrgent }]">Время: {{ formattedTime }}</span>
        <span>Предметов на карте: {{ itemCount }}</span>
        <button @click="startSimulation">Сброс</button>
        <div class="user-bar">
          <span>Игрок: <b>{{ currentUser.username }}</b> (Рекорд: {{ currentUser.bestScore }})</span>
          <button class="btn-secondary" @click="handleLogout">Выйти</button>
        </div>
      </div>

      <div class="canvas-container">
        <canvas ref="canvasRef" :width="MAP_WIDTH" :height="MAP_HEIGHT" class="game-canvas"></canvas>

        <div v-if="isGameOver" class="gameover-overlay">
          <div class="gameover-modal">
            <h2>Время вышло!</h2>
            <p class="final-score">Итоговые очки: <b>{{ score }}</b></p>
            <p v-if="isNewRecord" class="new-record">Новый личный рекорд!</p>
            <p v-if="playerRank">Ваше место в таблице: <b>#{{ playerRank.rank }}</b></p>

            <div class="leaderboard-box">
              <h3>Топ-20 игроков</h3>
              <div v-if="top20List.length === 0" class="empty-lb">Пока нет записей</div>
              <div
                v-for="entry in top20List"
                :key="entry.id"
                :class="['lb-row', { me: currentUser?.id === entry.id }]"
              >
                <span>#{{ entry.rank }} {{ entry.username }}</span>
                <span>{{ entry.bestScore }}</span>
              </div>
            </div>

            <button @click="startSimulation">Ещё раз</button>
          </div>
        </div>
      </div>

      <div class="bonuses">
        <span v-if="activeBonuses.length === 0" class="bonuses-empty">Активных бонусов нет</span>
        <span v-for="bonus in activeBonuses" :key="bonus.type" class="bonus">
          <span class="bonus-dot" :style="{ backgroundColor: BONUS_INFO[bonus.type].color }"></span>
          {{ BONUS_INFO[bonus.type].name }}: {{ Math.ceil(bonus.remainingTime) }} с
        </span>
      </div>
    </template>
  </div>
</template>

<style scoped>
.wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100vh;
  background-color: #1a1a1a;
  color: white;
  font-family: sans-serif;
  overflow: hidden;
}

.auth-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.auth-card {
  background: #242424;
  border: 1px solid #444;
  border-radius: 12px;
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
}

.auth-subtitle {
  margin: 0 0 6px 0;
  color: #bbb;
  font-size: 14px;
}

.auth-card input {
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid #555;
  background: #1a1a1a;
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
}

.auth-error {
  color: #ff6b6b;
  font-size: 13px;
  margin: 0;
}

.hud {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  padding: 10px 20px;
  font-size: 16px;
}

.user-bar {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-left: 12px;
}

.timer.urgent {
  color: #ff4d4d;
  font-weight: bold;
}

.canvas-container {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
}

.gameover-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.78);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}

.gameover-modal {
  background: #242424;
  border: 1px solid #444;
  border-radius: 12px;
  padding: 20px 28px;
  min-width: 340px;
  max-height: 90%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.final-score {
  font-size: 20px;
  margin: 0;
}

.new-record {
  color: #2ecc71;
  font-weight: bold;
  margin: 0;
}

.leaderboard-box {
  width: 100%;
  max-height: 220px;
  overflow-y: auto;
  background: #1a1a1a;
  border-radius: 8px;
  padding: 10px;
  margin: 6px 0;
}

.leaderboard-box h3 {
  margin: 0 0 8px 0;
  font-size: 15px;
  text-align: center;
}

.lb-row {
  display: flex;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 14px;
}

.lb-row.me {
  background: rgba(77, 171, 247, 0.25);
  font-weight: bold;
}

.empty-lb {
  text-align: center;
  color: #777;
  font-size: 13px;
}

.bonuses {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  min-height: 36px;
  padding: 8px 20px;
  font-size: 16px;
}

.bonuses-empty {
  opacity: 0.5;
}

.bonus {
  display: flex;
  gap: 6px;
  align-items: center;
}

.bonus-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid #ffffff;
}

button {
  padding: 6px 14px;
  cursor: pointer;
  border-radius: 6px;
  border: none;
  background: #4caf50;
  color: white;
  font-weight: bold;
}

.btn-secondary {
  background: #495057;
}

.game-canvas {
  max-width: 95vw;
  max-height: 78vh;
  border: 2px solid #444;
  border-radius: 8px;
}
</style>
