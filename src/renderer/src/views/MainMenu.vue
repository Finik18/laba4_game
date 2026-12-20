<template>
  <div class="menu-screen">
    <div class="overlay"></div>
    <div class="content">
      <h1 class="title">Trash Rush</h1>
      <p class="subtitle">10 минут · одна карта · гора мусора</p>

      <div class="buttons">
        <button class="btn primary" @click="$emit('play')">▶ Играть</button>
        <button class="btn" @click="$emit('tutorial')">📖 Туториал</button>
        <button class="btn" @click="$emit('leaderboard')">🏆 Таблица лидеров</button>
      </div>

      <div class="settings">
        <label class="toggle">
          <input type="checkbox" :checked="musicOn" @change="$emit('toggle-music', ($event.target as HTMLInputElement).checked)" />
          <span class="slider"></span>
          <span class="label-text">Фоновая музыка</span>
        </label>
        <label class="toggle">
          <input type="checkbox" :checked="ambientOn" @change="$emit('toggle-ambient', ($event.target as HTMLInputElement).checked)" />
          <span class="slider"></span>
          <span class="label-text">Звуки парка</span>
        </label>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ musicOn: boolean; ambientOn: boolean }>();
defineEmits(['play', 'tutorial', 'leaderboard', 'toggle-music', 'toggle-ambient']);
</script>

<style scoped>
.menu-screen {
  position: relative;
  width: 100vw;
  height: 100vh;
  background: url('/assets/sprites/map_park.png') center/cover no-repeat;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  font-family: 'Segoe UI', sans-serif;
}

.overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10, 25, 15, 0.75) 0%, rgba(5, 15, 10, 0.85) 100%);
  backdrop-filter: blur(2px);
}

.content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 40px;
  width: 100%;
  max-width: 520px;
}

.title {
  font-size: clamp(48px, 8vw, 96px);
  font-weight: 900;
  margin: 0;
  letter-spacing: 2px;
  color: #ffffff;
  text-shadow: 0 4px 0 #1b5e20, 0 8px 24px rgba(0, 0, 0, 0.8);
  background: linear-gradient(180deg, #ffffff 0%, #b9f6ca 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.subtitle {
  color: #c8e6c9;
  font-size: 18px;
  margin: 0 0 28px;
  letter-spacing: 0.5px;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.8);
}

.buttons {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
}

.btn {
  padding: 16px 24px;
  font-size: 20px;
  font-weight: 700;
  border-radius: 14px;
  border: 2px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;
  backdrop-filter: blur(6px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
}

.btn:hover {
  transform: translateY(-2px);
  background: rgba(255, 255, 255, 0.18);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
}

.btn.primary {
  background: linear-gradient(180deg, #66bb6a 0%, #2e7d32 100%);
  border-color: #81c784;
  box-shadow: 0 6px 20px rgba(46, 125, 50, 0.6);
}

.btn.primary:hover {
  background: linear-gradient(180deg, #81c784 0%, #388e3c 100%);
}

.settings {
  margin-top: 32px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  align-items: flex-start;
  padding: 0 8px;
}

.toggle {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  color: #e8f5e9;
  font-size: 16px;
  user-select: none;
}

.toggle input {
  display: none;
}

.slider {
  position: relative;
  width: 46px;
  height: 24px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 24px;
  transition: background 0.25s;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.slider::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 18px;
  height: 18px;
  background: #fff;
  border-radius: 50%;
  transition: transform 0.25s;
}

.toggle input:checked + .slider {
  background: #43a047;
}

.toggle input:checked + .slider::after {
  transform: translateX(22px);
}

.label-text {
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8);
}
</style>