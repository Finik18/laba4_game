import { ActiveBonus, BonusType, GameItem, Obstacle, Position } from '../types/game';

const BONUS_TYPES: BonusType[] = ['speed', 'slow', 'price', 'radius', 'reset'];

const BONUS_CHANCE = 0.1;
const RARE_CHANCE = 0.2 / 3;

export class ItemSpawner {
  private items: GameItem[] = [];
  private activeBonuses: ActiveBonus[] = [];
  private readonly maxItems: number;
  private idCounter: number = 0;

  constructor(maxItems: number = 35) {
    this.maxItems = maxItems;
  }

  public spawnFromNPC(pos: Position, obstacles: Obstacle[]): GameItem | null {
    if (this.items.length >= this.maxItems) return null;

    const offsetX = (Math.random() - 0.5) * 40;
    const offsetY = (Math.random() - 0.5) * 40;
    const targetX = pos.x + offsetX;
    const targetY = pos.y + offsetY;

    if (this.isBlocked(targetX, targetY, 18, obstacles)) {
      return null;
    }

    const roll = Math.random();
    let newItem: GameItem;

    if (roll < 1 - RARE_CHANCE - BONUS_CHANCE) {
      const types = ['paper', 'bottle', 'can', 'wrapper'];
      newItem = {
        id: `item_${++this.idCounter}`,
        category: 'trash_basic',
        subType: types[Math.floor(Math.random() * types.length)],
        x: targetX,
        y: targetY,
        radius: 14,
        points: 1
      };
    } else if (roll < 1 - BONUS_CHANCE) {
      const types = ['battery', 'glass', 'electronics'];
      newItem = {
        id: `item_${++this.idCounter}`,
        category: 'trash_rare',
        subType: types[Math.floor(Math.random() * types.length)],
        x: targetX,
        y: targetY,
        radius: 16,
        points: 3
      };
    } else {
      const bonusType: BonusType = BONUS_TYPES[Math.floor(Math.random() * BONUS_TYPES.length)];
      newItem = {
        id: `item_${++this.idCounter}`,
        category: 'bonus',
        subType: bonusType,
        bonusType,
        x: targetX,
        y: targetY,
        radius: 18,
        points: 0
      };
    }

    this.items.push(newItem);
    return newItem;
  }

  private isBlocked(x: number, y: number, radius: number, obstacles: Obstacle[]): boolean {
    for (const obs of obstacles) {
      const closestX = Math.max(obs.x, Math.min(x, obs.x + obs.width));
      const closestY = Math.max(obs.y, Math.min(y, obs.y + obs.height));
      const dx = x - closestX;
      const dy = y - closestY;
      if (dx * dx + dy * dy < radius * radius) {
        return true;
      }
    }
    return false;
  }

  public removeItem(id: string): void {
    this.items = this.items.filter((item) => item.id !== id);
  }

  public getItems(): GameItem[] {
    return this.items;
  }

  public activateBonus(type: BonusType, duration: number = 20): void {
    const existing = this.activeBonuses.find((b) => b.type === type);
    if (existing) {
      existing.remainingTime = Math.min(existing.maxTime * 2, existing.remainingTime + duration);
    } else {
      this.activeBonuses.push({
        type,
        remainingTime: duration,
        maxTime: duration
      });
    }
  }

  public updateBonuses(deltaTime: number): void {
    for (const bonus of this.activeBonuses) {
      bonus.remainingTime -= deltaTime;
    }
    this.activeBonuses = this.activeBonuses.filter((b) => b.remainingTime > 0);
  }

  public clearBonuses(): void {
    this.activeBonuses = [];
  }

  public getActiveBonuses(): ActiveBonus[] {
    return this.activeBonuses;
  }

  public hasBonus(type: BonusType): boolean {
    return this.activeBonuses.some((b) => b.type === type && b.remainingTime > 0);
  }
}