<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { GameTimer } from './game/timer';
import { NPCManager } from './game/npc';
import { ItemSpawner } from './game/spawner';
import { Player } from './game/player';
import { circlesOverlap } from './game/collision';
import { ActiveBonus, BonusType, Obstacle } from './types/game';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const formattedTime = ref('10:00');
const isUrgent = ref(false);
const itemCount = ref(0);
const score = ref(0);
const activeBonuses = ref<ActiveBonus[]>([]);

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

const onKeyDown = (event: KeyboardEvent): void => {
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

const startSimulation = (): void => {
  npcManager.initNPCs(8);
  timer.start();
  lastTimestamp = performance.now();
  animationFrameId = requestAnimationFrame(gameLoop);
};

const resetSimulation = (): void => {
  timer.reset();
  timer.start();
  npcManager.initNPCs(8);
  player.reset();
  score.value = 0;
  spawner.clearBonuses();
  const currentItems = [...spawner.getItems()];
  currentItems.forEach((item) => spawner.removeItem(item.id));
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
  startSimulation();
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
    <div class="hud">
      <span>Очки: {{ score }}</span>
      <span :class="['timer', { urgent: isUrgent }]">Время: {{ formattedTime }}</span>
      <span>Предметов на карте: {{ itemCount }}</span>
      <button @click="resetSimulation">Сброс</button>
    </div>
    <canvas ref="canvasRef" :width="MAP_WIDTH" :height="MAP_HEIGHT" class="game-canvas"></canvas>
    <div class="bonuses">
      <span v-if="activeBonuses.length === 0" class="bonuses-empty">Активных бонусов нет</span>
      <span v-for="bonus in activeBonuses" :key="bonus.type" class="bonus">
        <span class="bonus-dot" :style="{ backgroundColor: BONUS_INFO[bonus.type].color }"></span>
        {{ BONUS_INFO[bonus.type].name }}: {{ Math.ceil(bonus.remainingTime) }} с
      </span>
    </div>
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

.hud {
  display: flex;
  gap: 24px;
  align-items: center;
  padding: 10px 20px;
  font-size: 18px;
}

.timer.urgent {
  color: #ff4d4d;
  font-weight: bold;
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

.game-canvas {
  max-width: 95vw;
  max-height: 78vh;
  border: 2px solid #444;
  border-radius: 8px;
}
</style>