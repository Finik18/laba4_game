import { NPC, Position } from '../types/game';

export class NPCManager {
  private npcs: NPC[] = [];
  private readonly mapWidth: number;
  private readonly mapHeight: number;
  private idCounter: number = 0;

  constructor(mapWidth: number = 1600, mapHeight: number = 900) {
    this.mapWidth = mapWidth;
    this.mapHeight = mapHeight;
  }

  public initNPCs(count: number = 6): void {
    this.npcs = [];
    for (let i = 0; i < count; i++) {
      this.spawnNPC();
    }
  }

  public spawnNPC(): void {
    const margin = 80;
    const x = margin + Math.random() * (this.mapWidth - margin * 2);
    const y = margin + Math.random() * (this.mapHeight - margin * 2);
    const direction: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
    const speed = 70 + Math.random() * 60;

    this.npcs.push({
      id: `npc_${++this.idCounter}`,
      x,
      y,
      speed,
      direction,
      dropCooldown: 1.5 + Math.random() * 3
    });
  }

  public update(deltaTime: number, onDropRequest: (pos: Position) => void): void {
    const margin = 50;

    for (const npc of this.npcs) {
      npc.x += npc.speed * npc.direction * deltaTime;

      if (npc.x <= margin) {
        npc.x = margin;
        npc.direction = 1;
      } else if (npc.x >= this.mapWidth - margin) {
        npc.x = this.mapWidth - margin;
        npc.direction = -1;
      }

      npc.dropCooldown -= deltaTime;
      if (npc.dropCooldown <= 0) {
        onDropRequest({ x: npc.x, y: npc.y });
        npc.dropCooldown = 2.5 + Math.random() * 3.5;
      }
    }
  }

  public getNPCs(): NPC[] {
    return this.npcs;
  }
}