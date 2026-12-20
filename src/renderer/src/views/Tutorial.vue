<template>
  <div class="screen">
    <h2>Как играть в Trash Rush</h2>
    <div class="rules">
      <p><b>Цель:</b> за 10 минут очистить парк от мусора и набрать максимум очков.</p>
      <p><b>Управление:</b> WASD или стрелки — движение.</p>
      <p><b>Сбор:</b> персонаж автоматически подбирает мусор и бонусы при касании.</p>
      <p><b>Мусор:</b> бумажки, банки, бутылки, пакеты — 1 очко. Мешки, коробки, еда — 3 очка (редко).</p>
      <p><b>Бонусы (цветные шарики):</b></p>
      <ul>
        <li>🟢 Зелёный — ускорение</li>
        <li>🔵 Синий — замедление</li>
        <li>🟡 Жёлтый — +1 к цене мусора</li>
        <li>⚫ Чёрный — увеличивает радиус подбора</li>
        <li>🔴 Красный — сбрасывает эффекты бонусов</li>
      </ul>
      <p><b>NPC:</b> посетители парка ходят по карте и периодически оставляют мусор и шарики.</p>
      <p><b>Таймер:</b> 10:00. Последние 60 секунд — тиканье и напряжение.</p>
    </div>
    <button @click="$emit('back')">Назад</button>
  </div>
</template>

<script setup lang="ts">
defineEmits(['back']);
</script>

<style scoped>
.screen { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 40px; max-width: 700px; margin: 0 auto; }
.rules { text-align: left; line-height: 1.5; }
ul { margin: 4px 0 12px 20px; }
</style>