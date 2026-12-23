class AudioManager {
  private bgm = new Audio('./assets/audio/bgm.mp3');
  private ambient = new Audio('./assets/audio/ambient_park.mp3');
  private stepSound = new Audio('./assets/audio/step.wav');
  private pickupSound = new Audio('./assets/audio/pickup.wav');
  private tickSound = new Audio('./assets/audio/tick.wav');
  private gongSound = new Audio('./assets/audio/gong.wav');

  private lastStepTime = 0;
  private lastTickTime = 0;

  public musicEnabled = true;
  public ambientEnabled = true;

  constructor() {
    this.bgm.loop = true;
    this.bgm.volume = 0.4;
    this.ambient.loop = true;
    this.ambient.volume = 0.3;
  }

  playAll() {
    if (this.musicEnabled) this.bgm.play().catch(() => {});
    if (this.ambientEnabled) this.ambient.play().catch(() => {});
  }

  stopAll() {
    this.bgm.pause();
    this.bgm.currentTime = 0;
    this.ambient.pause();
    this.ambient.currentTime = 0;
  }

  setMusicEnabled(on: boolean) {
    this.musicEnabled = on;
    if (on) {
      this.bgm.play().catch(() => {});
    } else {
      this.bgm.pause();
    }
  }

  setAmbientEnabled(on: boolean) {
    this.ambientEnabled = on;
    if (on) {
      this.ambient.play().catch(() => {});
    } else {
      this.ambient.pause();
    }
  }

  playStep() {
    const now = performance.now();
    if (now - this.lastStepTime < 300) return;
    this.lastStepTime = now;
    this.stepSound.currentTime = 0;
    this.stepSound.volume = 0.3;
    this.stepSound.play().catch(() => {});
  }

  playPickup() {
    this.pickupSound.currentTime = 0;
    this.pickupSound.volume = 0.7;
    this.pickupSound.play().catch(() => {});
  }

  playTick() {
    const now = performance.now();
    if (now - this.lastTickTime < 900) return;
    this.lastTickTime = now;
    this.tickSound.currentTime = 0;
    this.tickSound.volume = 0.7;
    this.tickSound.play().catch(() => {});
  }

  playGong() {
    this.gongSound.currentTime = 0;
    this.gongSound.volume = 0.8;
    this.gongSound.play().catch(() => {});
  }
}

export const audio = new AudioManager();