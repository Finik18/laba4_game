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
import { ActiveBonus, BonusType, NPC } from '../types/game';
import { SPRITES } from '../game/sprites';
import { FEET_OFFSET, GROUND_BLOCKS, ITEM_BLOCKERS, OCCLUDERS } from '../game/mapObjects';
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

const CHAR_WIDTH = 140;
const CHAR_HEIGHT = 180;
const TRASH_SIZE = 42;
const BONUS_SIZE = 28;

const BONUS_COLORS: Record<BonusType, string> = {
  speed: '#2ecc71',
  slow: '#1d4ed8',
  price: '#fee440',
  radius: '#000000',
  reset: '#e63946'
};

const timer = new GameTimer(600);
const npcManager = new NPCManager(MAP_WIDTH);
const spawner = new ItemSpawner(40);
const player = new Player(MAP_WIDTH, MAP_HEIGHT);


let animationFrameId = 0;
let lastTimestamp = 0;
let tickInterval: number | null = null;

let playerDir: 'down' | 'up' | 'left' | 'right' = 'down';
let playerMoving = false;

const mapImg = new Image(); mapImg.src = SPRITES.map;
const occluderImgs = OCCLUDERS.map((item) => {
  const img = new Image();
  img.src = item.src;
  return img;
});

const playerImgs = {
  standDown: new Image(),
  standUp: new Image(),
  standLeft: new Image(),
  standRight: new Image(),
  up: new Image(),
  down: new Image(),
  left: new Image(),
  right: new Image(),
};
playerImgs.standDown.src = SPRITES.player.standDown;
playerImgs.standUp.src = SPRITES.player.standUp;
playerImgs.standLeft.src = SPRITES.player.standLeft;
playerImgs.standRight.src = SPRITES.player.standRight;
playerImgs.up.src = SPRITES.player.up;
playerImgs.down.src = SPRITES.player.down;
playerImgs.left.src = SPRITES.player.left;
playerImgs.right.src = SPRITES.player.right;

const npcLeftImgs = SPRITES.npcLefts.map(src => { const i = new Image(); i.src = src; return i; });
const npcRightImgs = SPRITES.npcRights.map(src => { const i = new Image(); i.src = src; return i; });

function removeLightBackground(img: HTMLImageElement): void {
  if ((img as any)._bgRemoved) return;
  (img as any)._bgRemoved = true;
  const off = document.createElement('canvas');
  off.width = img.naturalWidth;
  off.height = img.naturalHeight;
  const c = off.getContext('2d');
  if (!c) return;
  c.drawImage(img, 0, 0);
  const data = c.getImageData(0, 0, off.width, off.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > 235 && g > 235 && b > 235) d[i + 3] = 0;
  }
  c.putImageData(data, 0, 0);
  img.src = off.toDataURL();
}

const trashBasicImg = new Image();
const trashRareImg = new Image();
const trashBottleImg = new Image();

function loadTrashImg(img: HTMLImageElement, src: string): void {
  img.onload = () => removeLightBackground(img);
  img.src = src;
}

loadTrashImg(trashBasicImg, SPRITES.trash.basic);
loadTrashImg(trashRareImg, SPRITES.trash.rare);
loadTrashImg(trashBottleImg, SPRITES.trash.bottle);

const handlePause = () => { emit('pause'); };

const onKeyDown = (event: KeyboardEvent): void => {
  if (!player.isMoveKey(event.code)) return;
  event.preventDefault();
  player.handleKeyDown(event.code);
  updatePlayerDir(event.code);
};
const onKeyUp = (event: KeyboardEvent): void => { player.handleKeyUp(event.code); };
const updatePlayerDir = (code: string): void => {
  if (code === 'KeyA' || code === 'ArrowLeft') playerDir = 'left';
  else if (code === 'KeyD' || code === 'ArrowRight') playerDir = 'right';
  else if (code === 'KeyW' || code === 'ArrowUp') playerDir = 'up';
  else if (code === 'KeyS' || code === 'ArrowDown') playerDir = 'down';
};
const onWindowBlur = (): void => { player.clearInput(); playerMoving = false; };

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
  playerDir = 'down';
  playerMoving = false;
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
    if (!circlesOverlap(player.x, player.y + FEET_OFFSET, pickupRadius, item.x, item.y, item.radius)) continue;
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
      player.update(deltaTime, GROUND_BLOCKS, getSpeedMultiplier());
      playerMoving = player.x !== prevX || player.y !== prevY;
      if (playerMoving) audio.playStep();
      collectItems();
      npcManager.update(deltaTime, (pos) => { spawner.spawnFromNPC(pos, ITEM_BLOCKERS); });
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

const getPlayerImg = (): HTMLImageElement => {
  if (playerMoving) {
    if (playerDir === 'left') return playerImgs.left;
    if (playerDir === 'right') return playerImgs.right;
    if (playerDir === 'up') return playerImgs.up;
    return playerImgs.down;
  }
  if (playerDir === 'left') return playerImgs.standLeft;
  if (playerDir === 'right') return playerImgs.standRight;
  if (playerDir === 'up') return playerImgs.standUp;
  return playerImgs.standDown;
};

const drawOccluder = (ctx: CanvasRenderingContext2D, index: number): void => {
  const img = occluderImgs[index];
  const item = OCCLUDERS[index];
  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, item.x, item.y, item.width, item.height);
  }
};

const drawNpc = (ctx: CanvasRenderingContext2D, npc: NPC): void => {
  const variantIndex = npc.variant % npcLeftImgs.length;
  const isLeft = npc.direction === -1;
  const img = isLeft ? npcLeftImgs[variantIndex] : npcRightImgs[variantIndex];
  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, npc.x - CHAR_WIDTH / 2, npc.y - CHAR_HEIGHT / 2, CHAR_WIDTH, CHAR_HEIGHT);
  } else {
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.arc(npc.x, npc.y, 20, 0, Math.PI * 2);
    ctx.fill();
  }
};

const drawPlayer = (ctx: CanvasRenderingContext2D): void => {
  if (spawner.hasBonus('radius')) {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y + FEET_OFFSET, BONUS_PICKUP_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  const pImg = getPlayerImg();
  if (pImg.complete && pImg.naturalWidth > 0) {
    ctx.drawImage(pImg, player.x - CHAR_WIDTH / 2, player.y - CHAR_HEIGHT / 2, CHAR_WIDTH, CHAR_HEIGHT);
  } else {
    ctx.fillStyle = '#4dabf7';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
};

const render = (): void => {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (mapImg.complete && mapImg.naturalWidth > 0) ctx.drawImage(mapImg, 0, 0, MAP_WIDTH, MAP_HEIGHT);
  else { ctx.fillStyle = '#2e5a27'; ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT); }

  for (const item of spawner.getItems()) {
    let img = trashBasicImg;
    if (item.category === 'trash_rare') img = trashRareImg;
    else if (item.subType === 'bottle') img = trashBottleImg;

    if (item.category !== 'bonus' && img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, item.x - TRASH_SIZE / 2, item.y - TRASH_SIZE / 2, TRASH_SIZE, TRASH_SIZE);
    } else if (item.category === 'bonus') {
      ctx.fillStyle = item.bonusType ? BONUS_COLORS[item.bonusType] : '#ffffff';
      ctx.beginPath();
      ctx.arc(item.x, item.y, BONUS_SIZE / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const characters = [
    ...npcManager.getNPCs().map((npc) => ({ y: npc.y + FEET_OFFSET, draw: () => drawNpc(ctx, npc) })),
    { y: player.y + FEET_OFFSET, draw: () => drawPlayer(ctx) },
    ...OCCLUDERS.map((item, index) => ({ y: item.sortY, draw: () => drawOccluder(ctx, index) }))
  ].sort((a, b) => a.y - b.y);

  for (const character of characters) {
    character.draw();
  }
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