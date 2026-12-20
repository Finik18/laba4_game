<template>
  <div class="wrapper">
    <GameHUD
      :score="score"
      :formatted-time="formattedTime"
      :is-urgent="isUrgent"
      :item-count="itemCount"
      :active-bonuses="activeBonuses"
      @reset="resetSimulation"
      @pause="handlePause"
    />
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
import GameHUD from './GameHUD.vue';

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

const BONUS_INFO: Record<BonusType, { name: string; color: string }> = {
  speed: { name: 'Ускорение', color: '#2ecc71' },
  slow: { name: 'Замедление', color: '#1d4ed8' },
  price: { name: 'Цена ×2', color: '#fee440' },
  radius: { name: 'Радиус', color: '#000000' },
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

const mapImg = new Image(); mapImg.src = SPRITES.map;
const playerImg = new Image(); playerImg.src = SPRITES.player;
const npcImgs = SPRITES.npcs.map(src => { const i = new Image(); i.src = src; return i; });
const trashBasicImg = new Image(); trashBasicImg.src = SPRITES.trash.basic;
const trashRareImg = new Image(); trashRareImg.src = SPRITES.trash.rare;
const trashBottleImg = new Image(); trashBottleImg.src = SPRITES.trash.bottle;

const handlePause = () => {
  emit('pause');
};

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
      ctx.fillStyle = item.bonusType ? BONUS_INFO[item.bonusType].color : '#ffffff';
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
  audio.playAll();
  startSimulation();
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onWindowBlur);
  cancelAnimationFrame(animationFrameId);
});
</script>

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
.game-canvas {
  max-width: 95vw;
  max-height: 80vh;
  border: 2px solid #444;
  border-radius: 8px;
}
</style>