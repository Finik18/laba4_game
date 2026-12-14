<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { GameTimer } from './game/timer';
import { NPCManager } from './game/npc';
import { ItemSpawner } from './game/spawner';
import { Obstacle } from './types/game';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const formattedTime = ref('10:00');
const isUrgent = ref(false);
const itemCount = ref(0);

const MAP_WIDTH = 1600;
const MAP_HEIGHT = 900;

const timer = new GameTimer(600);
const npcManager = new NPCManager(MAP_WIDTH, MAP_HEIGHT);
const spawner = new ItemSpawner(40);

const testObstacles: Obstacle[] = [
  { id: 'obs_1', type: 'flowerbed', x: 400, y: 300, width: 200, height: 120 },
  { id: 'obs_2', type: 'bench', x: 1000, y: 550, width: 220, height: 100 }
];

let animationFrameId = 0;
let lastTimestamp = 0;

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
  const currentItems = [...spawner.getItems()];
  currentItems.forEach((item) => spawner.removeItem(item.id));
};

const gameLoop = (timestamp: number): void => {
  const deltaTime = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;

  timer.update(deltaTime);
  spawner.updateBonuses(deltaTime);

  if (!timer.isFinished()) {
    npcManager.update(deltaTime, (pos) => {
      spawner.spawnFromNPC(pos, testObstacles);
    });
  }

  formattedTime.value = timer.getFormattedTime();
  isUrgent.value = timer.isUrgentPhase();
  itemCount.value = spawner.getItems().length;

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
      ctx.fillStyle = item.bonusType === 'speed' ? '#00f5d4' : '#fee440';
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
};

onMounted(() => {
  startSimulation();
});

onUnmounted(() => {
  cancelAnimationFrame(animationFrameId);
});
</script>

<template>
  <div class="wrapper">
    <div class="hud">
      <span :class="['timer', { urgent: isUrgent }]">Время: {{ formattedTime }}</span>
      <span>Предметов на карте: {{ itemCount }}</span>
      <button @click="resetSimulation">Сброс</button>
    </div>
    <canvas ref="canvasRef" :width="MAP_WIDTH" :height="MAP_HEIGHT" class="game-canvas"></canvas>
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
  max-height: 85vh;
  border: 2px solid #444;
  border-radius: 8px;
}
</style>
