class AudioManager {
  private bgm = new Audio('/assets/audio/bgm.mp3');
  private ambient = new Audio('/assets/audio/ambient_park.mp3');

  constructor() {
    this.bgm.loop = true;
    this.bgm.volume = 0.4;

    this.ambient.loop = true;
    this.ambient.volume = 0.3;
  }

  playAll() {
    this.bgm.play().catch(() => {});
    this.ambient.play().catch(() => {});
  }

  stopAll() {
    this.bgm.pause(); this.bgm.currentTime = 0;
    this.ambient.pause(); this.ambient.currentTime = 0;
  }

  setMusicEnabled(on: boolean) {
    if (on) this.bgm.play().catch(() => {});
    else this.bgm.pause();
  }

  setAmbientEnabled(on: boolean) {
    if (on) this.ambient.play().catch(() => {});
    else this.ambient.pause();
  }

  play(name: 'step' | 'pickup' | 'tick' | 'gong') {
    const paths = {
      step: '/assets/audio/step.wav',
      pickup: '/assets/audio/pickup.wav',
      tick: '/assets/audio/tick.wav',
      gong: '/assets/audio/gong.wav',
    };
    const a = new Audio(paths[name]);
    a.volume = 0.7;
    a.play().catch(() => {});
  }
}

export const audio = new AudioManager();