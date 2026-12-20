<template>
  <div class="tutorial-screen">
    <div class="card">
      <h2>Как играть в Trash Rush</h2>
      <div class="rules">
        <p><b>Цель:</b> за 10 минут очистить парк от мусора и набрать максимум очков.</p>
        <p><b>Управление:</b> WASD или стрелки — движение.</p>
        <p><b>Сбор:</b> персонаж автоматически подбирает мусор и бонусы при касании.</p>
        <p><b>Мусор:</b> бумажки, банки, бутылки, пакеты — 1 очко. Мешки, коробки, еда — 3 очка.</p>
        <p><b>Бонусы:</b></p>
        <ul>
          <li>🟢 Зелёный — ускорение</li>
          <li>🔵 Синий — замедление</li>
          <li>🟡 Жёлтый — +1 к цене мусора</li>
          <li>⚫ Чёрный — радиус подбора</li>
          <li>🔴 Красный — сброс эффектов</li>
        </ul>
        <p><b>NPC:</b> посетители парка ходят и оставляют мусор и шарики.</p>
        <p><b>Таймер:</b> 10:00. Последние 60 секунд — тиканье.</p>
      </div>
      <button class="btn" @click="$emit('back')">← Назад</button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineEmits(['back']);
</script>

<style scoped>
.tutorial-screen {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(180deg, #0b1f12 0%, #06110a 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  box-sizing: border-box;
  color: #e8f5e9;
  font-family: 'Segoe UI', sans-serif;
}
.card {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  padding: 32px 40px;
  max-width: 680px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6);
}
h2 { margin-top: 0; font-size: 32px; color: #81c784; }
.rules { line-height: 1.7; font-size: 16px; }
ul { margin: 6px 0 16px 20px; }
.btn {
  margin-top: 20px;
  padding: 12px 28px;
  font-size: 18px;
  font-weight: 700;
  border-radius: 12px;
  border: none;
  background: linear-gradient(180deg, #66bb6a 0%, #2e7d32 100%);
  color: #fff;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.btn:hover { transform: translateY(-2px); }
</style>