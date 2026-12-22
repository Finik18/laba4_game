import { FEET_OFFSET } from './mapObjects';

interface SolidRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const KEY_LEFT = ['KeyA', 'ArrowLeft'];
const KEY_RIGHT = ['KeyD', 'ArrowRight'];
const KEY_UP = ['KeyW', 'ArrowUp'];
const KEY_DOWN = ['KeyS', 'ArrowDown'];
const ALL_KEYS = [...KEY_LEFT, ...KEY_RIGHT, ...KEY_UP, ...KEY_DOWN];

const PLAY_LEFT = 30;
const PLAY_RIGHT = 1570;
const PLAY_TOP = 40;
const PLAY_BOTTOM = 810;
const FEET_RADIUS = 12;

export type Facing = 'up' | 'down' | 'left' | 'right';

export const resolveFacing = (dx: number, dy: number, current: Facing): Facing => {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const horizontal: Facing = dx > 0 ? 'right' : 'left';
  const vertical: Facing = dy > 0 ? 'down' : 'up';

  if (absX > absY + 0.001) return horizontal;
  if (absY > absX + 0.001) return vertical;
  if (current === horizontal || current === vertical) return current;
  return horizontal;
};

export class Player {
  public x: number;
  public y: number;
  public readonly radius: number = 20;

  private readonly baseSpeed: number = 240;
  private readonly mapWidth: number;
  private readonly mapHeight: number;
  private pressedKeys: Set<string> = new Set();

  constructor(mapWidth: number, mapHeight: number) {
    this.mapWidth = mapWidth;
    this.mapHeight = mapHeight;
    this.x = mapWidth / 2;
    this.y = mapHeight / 2;
  }

  public isMoveKey(code: string): boolean {
    return ALL_KEYS.includes(code);
  }

  public handleKeyDown(code: string): void {
    if (this.isMoveKey(code)) this.pressedKeys.add(code);
  }

  public handleKeyUp(code: string): void {
    this.pressedKeys.delete(code);
  }

  public clearInput(): void {
    this.pressedKeys.clear();
  }

  public reset(): void {
    this.x = this.mapWidth / 2;
    this.y = this.mapHeight / 2;
    this.clearInput();
  }

  public update(deltaTime: number, obstacles: SolidRect[], speedMultiplier: number = 1): void {
    const dt = Math.min(deltaTime, 0.05);

    let dirX = (this.isAnyPressed(KEY_RIGHT) ? 1 : 0) - (this.isAnyPressed(KEY_LEFT) ? 1 : 0);
    let dirY = (this.isAnyPressed(KEY_DOWN) ? 1 : 0) - (this.isAnyPressed(KEY_UP) ? 1 : 0);
    if (dirX === 0 && dirY === 0) return;

    const length = Math.hypot(dirX, dirY);
    dirX /= length;
    dirY /= length;

    const step = this.baseSpeed * speedMultiplier * dt;

    const newX = this.clamp(this.x + dirX * step, PLAY_LEFT, PLAY_RIGHT);
    if (!this.collidesWithAny(newX, this.y, obstacles)) {
      this.x = newX;
    }

    const newY = this.clamp(this.y + dirY * step, PLAY_TOP, PLAY_BOTTOM);
    if (!this.collidesWithAny(this.x, newY, obstacles)) {
      this.y = newY;
    }
  }

  private isAnyPressed(codes: string[]): boolean {
    return codes.some((code) => this.pressedKeys.has(code));
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(value, max));
  }

  private collidesWithAny(x: number, y: number, obstacles: SolidRect[]): boolean {
    const feetY = y + FEET_OFFSET;
    for (const obs of obstacles) {
      const closestX = this.clamp(x, obs.x, obs.x + obs.width);
      const closestY = this.clamp(feetY, obs.y, obs.y + obs.height);
      const dx = x - closestX;
      const dy = feetY - closestY;
      if (dx * dx + dy * dy < FEET_RADIUS * FEET_RADIUS) {
        return true;
      }
    }
    return false;
  }
}