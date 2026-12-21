<template>
  <div class="results-screen">
    <div class="card">
      <h2>Время вышло!</h2>
      <p class="score">{{ score }}</p>
      <p class="place" v-if="place > 0">Ваше место в таблице: <b>{{ place }}</b></p>
      <div class="buttons">
        <button class="btn primary" @click="$emit('restart')">Ещё раз</button>
        <button class="btn" @click="$emit('menu')">В меню</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ score: number; place: number }>();
defineEmits(['restart', 'menu']);
</script>

<style scoped>
.results-screen {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(180deg, #0b1f12 0%, #06110a 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #e8f5e9;
  font-family: 'Segoe UI', sans-serif;
}
.card {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 20px;
  padding: 40px 56px;
  text-align: center;
  box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6);
}
h2 { margin: 0 0 12px; font-size: 32px; color: #81c784; }
.score { font-size: 72px; font-weight: 900; margin: 8px 0; color: #fff59d; text-shadow: 0 4px 16px rgba(0,0,0,0.5); }
.place { font-size: 20px; opacity: 0.9; margin-bottom: 28px; }
.buttons { display: flex; gap: 14px; justify-content: center; }
.btn {
  padding: 14px 28px;
  font-size: 18px;
  font-weight: 700;
  border-radius: 12px;
  border: 1px solid rgba(255,255,255,0.15);
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.btn:hover { transform: translateY(-2px); }
.btn.primary {
  background: linear-gradient(180deg, #66bb6a 0%, #2e7d32 100%);
  border-color: #81c784;
}
</style>