<template>
  <div class="game-screen">
    <div class="hud">
      <div class="hud-left">
        <div class="pill">Очки: <b>{{ score }}</b></div>
        <div class="pill" v-if="activeBonuses.length > 0">
          <span v-for="bonus in activeBonuses" :key="bonus.type" class="bonus">
            <span class="dot" :style="{ backgroundColor: BONUS_COLORS[bonus.type] }"></span>
            {{ Math.ceil(bonus.remainingTime) }}с
          </span>
        </div>
      </div>
      <div class="timer" :class="{ urgent: isUrgent }">{{ formattedTime }}</div>
      <div class="hud-right">
        <div class="pill">🗑 {{ itemCount }}</div>
        <button class="hud-btn" @click="resetSimulation">Сброс</button>
        <button class="hud-btn" @click="handlePause">Меню</button>
      </div>
    </div>
    <canvas ref="canvasRef" :width="MAP_WIDTH" :height="MAP_HEIGHT" class="game-canvas"></canvas>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { GameTimer } from '../game/timer';
import { NPCManager } from '../game/npc';
import { ItemSpawner } from '../game/spawner';
import { Player } from '../game/player';
import { circlesOverlap } from '../game/collision';
import { ActiveBonus, BonusType, Obstacle } from '../types/game';
import { SPRITES } from '../game/sprites';
import { audio } from '../game/audio';

const emit = defineEmits(['game-over', 'pause']);

const canvasRef = ref<HTMLCanvasElement | null>(null);
const formattedTime = ref('10:00');
const isUrgent = ref(false);
const itemCount = ref(0);
const score = ref(0);
const activeBonuses = ref<ActiveBonus[]>([]);
let gameOverSent = false;

const MAP_WIDTH = 1600;
const MAP_HEIGHT = 900;
const SPEED_UP_MULTIPLIER = 1.5;
const SLOW_DOWN_MULTIPLIER = 0.5;
const PRICE_BONUS_MULTIPLIER = 2;
const BONUS_PICKUP_RADIUS = 50;

const BONUS_COLORS: Record<BonusType, string> = {
  speed: '#2ecc71',
  slow: '#1d4ed8',
  price: '#fee440',
  radius: '#000000',
  reset: '#e63946'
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
let tickInterval: number | null = null;

const mapImg = new Image(); mapImg.src = SPRITES.map;
const playerImg = new Image(); playerImg.src = SPRITES.player;
const npcImgs = SPRITES.npcs.map(src => { const i = new Image(); i.src = src; return i; });
const trashBasicImg = new Image(); trashBasicImg.src = SPRITES.trash.basic;
const trashRareImg = new Image(); trashRareImg.src = SPRITES.trash.rare;
const trashBottleImg = new Image(); trashBottleImg.src = SPRITES.trash.bottle;

const handlePause = () => { emit('pause'); };

const onKeyDown = (event: KeyboardEvent): void => {
  if (!player.isMoveKey(event.code)) return;
  event.preventDefault();
  player.handleKeyDown(event.code);
};
const onKeyUp = (event: KeyboardEvent): void => { player.handleKeyUp(event.code); };
const onWindowBlur = (): void => { player.clearInput(); };

const startSimulation = (): void => {
  npcManager.initNPCs(8);
  timer.start();
  lastTimestamp = performance.now();
  animationFrameId = requestAnimationFrame(gameLoop);

  if (tickInterval !== null) clearInterval(tickInterval);
  tickInterval = window.setInterval(() => {
    timer.update(0.25);
    formattedTime.value = timer.getFormattedTime();
    isUrgent.value = timer.isUrgentPhase();
  }, 250);
};

const resetSimulation = (): void => {
  timer.reset();
  timer.start();
  npcManager.initNPCs(8);
  player.reset();
  score.value = 0;
  gameOverSent = false;
  spawner.clearBonuses();
  const currentItems = [...spawner.getItems()];
  currentItems.forEach((item) => spawner.removeItem(item.id));
};

const getPickupRadius = (): number =>
  spawner.hasBonus('radius') ? BONUS_PICKUP_RADIUS : player.radius;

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
    audio.playPickup();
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
  try {
    const deltaTime = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    timer.update(deltaTime);
    spawner.updateBonuses(deltaTime);

    if (!timer.isFinished()) {
      const prevX = player.x;
      const prevY = player.y;
      player.update(deltaTime, testObstacles, getSpeedMultiplier());
      if (player.x !== prevX || player.y !== prevY) audio.playStep();
      collectItems();
      npcManager.update(deltaTime, (pos) => { spawner.spawnFromNPC(pos, testObstacles); });
    } else if (!gameOverSent) {
      gameOverSent = true;
      audio.playGong();
      emit('game-over', score.value);
    }

    if (timer.isUrgentPhase()) audio.playTick();

    formattedTime.value = timer.getFormattedTime();
    isUrgent.value = timer.isUrgentPhase();
    itemCount.value = spawner.getItems().length;
    activeBonuses.value = spawner.getActiveBonuses().map((bonus) => ({ ...bonus }));

    render();
  } catch (e) {
    console.error('Game loop error:', e);
  }
  animationFrameId = requestAnimationFrame(gameLoop);
};

const render = (): void => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (mapImg.complete) ctx.drawImage(mapImg, 0, 0, MAP_WIDTH, MAP_HEIGHT);
  else { ctx.fillStyle = '#2e5a27'; ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT); }

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  for (const obs of testObstacles) ctx.fillRect(obs.x, obs.y, obs.width, obs.height);

  for (const item of spawner.getItems()) {
    let img = trashBasicImg;
    if (item.category === 'trash_rare') img = trashRareImg;
    else if (item.subType === 'bottle') img = trashBottleImg;
    if (item.category !== 'bonus' && img.complete) {
      ctx.drawImage(img, item.x - 20, item.y - 20, 40, 40);
    } else {
      ctx.fillStyle = item.bonusType ? BONUS_COLORS[item.bonusType] : '#ffffff';
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const npcs = npcManager.getNPCs();
  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    const img = npcImgs[i % npcImgs.length];
    if (img.complete) ctx.drawImage(img, npc.x - 30, npc.y - 30, 60, 60);
  }

  if (spawner.hasBonus('radius')) {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, BONUS_PICKUP_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (playerImg.complete) ctx.drawImage(playerImg, player.x - 30, player.y - 30, 60, 60);
};

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);

  try {
    audio.playAll();
  } catch (e) {
    console.warn('Audio error:', e);
  }

  startSimulation();
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onWindowBlur);
  cancelAnimationFrame(animationFrameId);
  if (tickInterval !== null) clearInterval(tickInterval);
});
</script>

<style scoped>
.game-screen {
  position: relative;
  width: 100vw;
  height: 100vh;
  background: #0b1f12;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: 'Segoe UI', sans-serif;
}
.game-canvas {
  max-width: 100vw;
  max-height: 100vh;
  width: auto;
  height: auto;
  display: block;
}
.hud {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  pointer-events: none;
  color: #fff;
}
.hud-left, .hud-right {
  display: flex;
  align-items: center;
  gap: 10px;
  pointer-events: auto;
}
.pill {
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 12px;
  padding: 8px 14px;
  font-size: 16px;
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  gap: 8px;
}
.timer {
  font-size: 32px;
  font-weight: 900;
  letter-spacing: 1px;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 14px;
  padding: 6px 20px;
  backdrop-filter: blur(6px);
  text-shadow: 0 2px 6px rgba(0,0,0,0.8);
}
.timer.urgent {
  color: #ff5252;
  border-color: #ff5252;
  animation: pulse 1s infinite;
}
@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}
.hud-btn {
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-weight: 700;
  cursor: pointer;
  backdrop-filter: blur(6px);
  transition: background 0.2s;
}
.hud-btn:hover { background: rgba(255, 255, 255, 0.25); }
.bonus {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid #fff;
}
</style>