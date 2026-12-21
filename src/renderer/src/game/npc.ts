import { NPC, Position } from '../types/game';

const PLAY_LEFT = 260;
const PLAY_RIGHT = 1340;
const PLAY_TOP = 220;
const PLAY_BOTTOM = 700;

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
    const x = PLAY_LEFT + Math.random() * (PLAY_RIGHT - PLAY_LEFT);
    const y = PLAY_TOP + Math.random() * (PLAY_BOTTOM - PLAY_TOP);
    const direction: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
    const speed = 70 + Math.random() * 60;

    this.npcs.push({
      id: `npc_${++this.idCounter}`,
      x,
      y,
      speed,
      direction,
      dropCooldown: 2.5 + Math.random() * 3
    });
  }

  public update(deltaTime: number, onDropRequest: (pos: Position) => void): void {
    for (const npc of this.npcs) {
      npc.x += npc.speed * npc.direction * deltaTime;

      if (npc.x <= PLAY_LEFT) {
        npc.x = PLAY_LEFT;
        npc.direction = 1;
      } else if (npc.x >= PLAY_RIGHT) {
        npc.x = PLAY_RIGHT;
        npc.direction = -1;
      }

      npc.dropCooldown -= deltaTime;
      if (npc.dropCooldown <= 0) {
        onDropRequest({ x: npc.x, y: npc.y });
        npc.dropCooldown = 4 + Math.random() * 4;
      }
    }
  }

  public getNPCs(): NPC[] {
    return this.npcs;
  }
}