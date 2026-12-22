import { NPC, Position } from '../types/game';
import { FEET_OFFSET } from './mapObjects';
import { findPath, isLaneOpen } from './pathfinding';

const PLAY_LEFT = 30;
const PLAY_RIGHT = 1570;
const PLAY_TOP = 40;
const PLAY_BOTTOM = 810;
const DROP_BOTTOM = 860;

const OFFSCREEN_MARGIN = 70;
const VARIANT_COUNT = 5;
const START_STAGGER = 110;
const MIN_LANE_GAP = 56;
const LANE_STEP = 6;

export class NPCManager {
  private npcs: NPC[] = [];
  private readonly mapWidth: number;
  private idCounter: number = 0;

  constructor(mapWidth: number = 1600) {
    this.mapWidth = mapWidth;
  }

  public initNPCs(count: number = 6): void {
    this.npcs = [];
    for (let i = 0; i < count; i++) {
      this.spawnNPC(i * START_STAGGER);
    }
  }

  public spawnNPC(extraDistance: number = 0): void {
    const direction: 1 | -1 = Math.random() > 0.5 ? 1 : -1;
    const lane = this.pickLane();
    const feetY = lane + FEET_OFFSET;
    const startX = direction === 1 ? -OFFSCREEN_MARGIN : this.mapWidth + OFFSCREEN_MARGIN;
    const endX = direction === 1 ? this.mapWidth + OFFSCREEN_MARGIN : -OFFSCREEN_MARGIN;

    const start: Position = { x: startX, y: feetY };
    const end: Position = { x: endX, y: feetY };
    const route = findPath(start, end) ?? [start, end];
    const path =
      extraDistance > 0 ? [{ x: startX - direction * extraDistance, y: feetY }, ...route] : route;

    this.npcs.push({
      id: `npc_${++this.idCounter}`,
      x: path[0].x,
      y: path[0].y - FEET_OFFSET,
      speed: 70 + Math.random() * 60,
      direction,
      variant: Math.floor(Math.random() * VARIANT_COUNT),
      lane,
      path,
      pathIndex: 1,
      dropCooldown: 2.5 + Math.random() * 3
    });
  }

  private pickLane(): number {
    const openLanes: number[] = [];
    let bestLane = PLAY_TOP;
    let bestGap = -1;

    for (let y = PLAY_TOP; y <= PLAY_BOTTOM; y += LANE_STEP) {
      if (!isLaneOpen(y + FEET_OFFSET)) continue;

      const gap = this.npcs.reduce((min, other) => Math.min(min, Math.abs(other.lane - y)), Infinity);
      if (gap >= MIN_LANE_GAP) openLanes.push(y);
      if (gap > bestGap) {
        bestGap = gap;
        bestLane = y;
      }
    }

    if (openLanes.length > 0) {
      return openLanes[Math.floor(Math.random() * openLanes.length)];
    }
    return bestLane;
  }

  private advance(npc: NPC, deltaTime: number): boolean {
    let remaining = npc.speed * deltaTime;

    while (remaining > 0 && npc.pathIndex < npc.path.length) {
      const target = npc.path[npc.pathIndex];
      const dx = target.x - npc.x;
      const dy = target.y - (npc.y + FEET_OFFSET);
      const distance = Math.hypot(dx, dy);

      if (Math.abs(dx) > 0.01) {
        npc.direction = dx > 0 ? 1 : -1;
      }

      if (distance <= remaining) {
        npc.x = target.x;
        npc.y = target.y - FEET_OFFSET;
        remaining -= distance;
        npc.pathIndex++;
      } else {
        npc.x += (dx / distance) * remaining;
        npc.y += (dy / distance) * remaining;
        remaining = 0;
      }
    }

    return npc.pathIndex >= npc.path.length;
  }

  public update(deltaTime: number, onDropRequest: (pos: Position) => void): void {
    const remaining: NPC[] = [];
    let leftCount = 0;

    for (const npc of this.npcs) {
      if (this.advance(npc, deltaTime)) {
        leftCount++;
        continue;
      }

      if (npc.x >= PLAY_LEFT && npc.x <= PLAY_RIGHT) {
        npc.dropCooldown -= deltaTime;
        if (npc.dropCooldown <= 0) {
          onDropRequest({ x: npc.x, y: Math.min(npc.y + FEET_OFFSET, DROP_BOTTOM) });
          npc.dropCooldown = 4 + Math.random() * 4;
        }
      }

      remaining.push(npc);
    }

    this.npcs = remaining;
    for (let i = 0; i < leftCount; i++) {
      this.spawnNPC();
    }
  }

  public getNPCs(): NPC[] {
    return this.npcs;
  }
}