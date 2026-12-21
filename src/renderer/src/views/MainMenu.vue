<template>
  <div class="menu-screen">
    <div class="overlay"></div>

    <div class="content">
      <header class="header">
        <h1 class="title">Trash Rush</h1>
        <p class="subtitle">10 минут · одна карта · гора мусора</p>
      </header>

      <main class="buttons">
        <button class="btn primary" @click="$emit('play')">
          <span class="icon">▶</span> Играть
        </button>
        <button class="btn" @click="$emit('tutorial')">
          <span class="icon">📖</span> Туториал
        </button>
        <button class="btn" @click="$emit('leaderboard')">
          <span class="icon">🏆</span> Таблица лидеров
        </button>
        <button class="btn exit-btn" @click="$emit('exit')">
          <span class="icon">🚪</span> Выход
        </button>
      </main>

      <footer class="settings">
        <label class="toggle">
          <input
            type="checkbox"
            :checked="musicOn"
            @change="$emit('toggle-music', ($event.target as HTMLInputElement).checked)"
          />
          <span class="slider"></span>
          <span class="label-text">Фоновая музыка</span>
        </label>
        <label class="toggle">
          <input
            type="checkbox"
            :checked="ambientOn"
            @change="$emit('toggle-ambient', ($event.target as HTMLInputElement).checked)"
          />
          <span class="slider"></span>
          <span class="label-text">Звуки парка</span>
        </label>
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ musicOn: boolean; ambientOn: boolean }>();
defineEmits(['play', 'tutorial', 'leaderboard', 'toggle-music', 'toggle-ambient', 'exit']);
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
  font-family: 'Segoe UI', system-ui, sans-serif;
  box-sizing: border-box;
}
.overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10, 25, 15, 0.78) 0%, rgba(5, 15, 10, 0.9) 100%);
  backdrop-filter: blur(3px);
}
.content {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  height: 100%;
  width: 100%;
  max-width: 900px;
  padding: 48px 24px 32px;
  box-sizing: border-box;
}
.header {
  text-align: center;
  margin-top: auto;
}
.title {
  margin: 0;
  font-size: clamp(36px, 7vw, 84px);
  font-weight: 900;
  letter-spacing: 2px;
  line-height: 1.05;
  white-space: nowrap;
  background: linear-gradient(180deg, #ffffff 0%, #a5d6a7 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 4px 24px rgba(0, 0, 0, 0.6);
}
.subtitle {
  margin: 12px 0 0;
  font-size: clamp(14px, 1.8vw, 20px);
  color: #c8e6c9;
  letter-spacing: 0.5px;
  text-shadow: 0 2px 6px rgba(0, 0, 0, 0.8);
}
.buttons {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  max-width: 420px;
  margin: 32px 0;
}
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px 24px;
  font-size: 19px;
  font-weight: 700;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  cursor: pointer;
  transition: transform 0.15s ease, background 0.2s ease, box-shadow 0.2s ease;
  backdrop-filter: blur(6px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
}
.btn:hover {
  transform: translateY(-2px);
  background: rgba(255, 255, 255, 0.18);
}
.btn.primary {
  background: linear-gradient(180deg, #66bb6a 0%, #2e7d32 100%);
  border-color: #81c784;
  box-shadow: 0 6px 20px rgba(46, 125, 50, 0.55);
}
.btn.primary:hover {
  background: linear-gradient(180deg, #81c784 0%, #388e3c 100%);
}
.exit-btn {
  background: rgba(220, 53, 69, 0.2);
  border-color: rgba(220, 53, 69, 0.55);
}
.exit-btn:hover {
  background: rgba(220, 53, 69, 0.4);
}
.settings {
  display: flex;
  flex-direction: row;
  gap: 32px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: auto;
  padding-top: 16px;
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
@media (max-width: 600px) {
  .settings {
    flex-direction: column;
    gap: 12px;
    align-items: center;
  }
}
</style>