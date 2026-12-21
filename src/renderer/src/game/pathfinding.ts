import { Position } from '../types/game';
import { GROUND_BLOCKS, MAP_HEIGHT, MAP_WIDTH } from './mapObjects';

const CELL = 10;
const PAD = 80;
const CLEARANCE_X = 28;
const CLEARANCE_Y = 8;

const COLS = Math.ceil((MAP_WIDTH + PAD * 2) / CELL);
const ROWS = Math.ceil(MAP_HEIGHT / CELL);

const NEIGHBORS: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2]
];

const blocked: boolean[] = new Array(COLS * ROWS).fill(false);

for (const rect of GROUND_BLOCKS) {
  const left = rect.x - CLEARANCE_X;
  const right = rect.x + rect.width + CLEARANCE_X;
  const top = rect.y - CLEARANCE_Y;
  const bottom = rect.y + rect.height + CLEARANCE_Y;

  for (let row = 0; row < ROWS; row++) {
    const centerY = (row + 0.5) * CELL;
    if (centerY < top || centerY > bottom) continue;

    for (let col = 0; col < COLS; col++) {
      const centerX = (col + 0.5) * CELL - PAD;
      if (centerX >= left && centerX <= right) {
        blocked[row * COLS + col] = true;
      }
    }
  }
}

const toCol = (x: number): number => Math.floor((x + PAD) / CELL);
const toRow = (y: number): number => Math.floor(y / CELL);

export const isBlockedAt = (x: number, y: number): boolean => {
  const col = toCol(x);
  const row = toRow(y);
  if (col < 0 || col >= COLS) return false;
  if (row < 0 || row >= ROWS) return true;
  return blocked[row * COLS + col];
};

export const isLaneOpen = (feetY: number): boolean => {
  return !isBlockedAt(0, feetY) && !isBlockedAt(MAP_WIDTH - 1, feetY);
};

const hasLineOfSight = (a: Position, b: Position): boolean => {
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const steps = Math.max(1, Math.ceil(distance / (CELL / 2)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (isBlockedAt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return false;
  }
  return true;
};

const smooth = (points: Position[]): Position[] => {
  const result: Position[] = [points[0]];
  let anchor = 0;

  while (anchor < points.length - 1) {
    let next = points.length - 1;
    while (next > anchor + 1 && !hasLineOfSight(points[anchor], points[next])) {
      next--;
    }
    result.push(points[next]);
    anchor = next;
  }

  return result;
};

const octile = (col: number, row: number, goalCol: number, goalRow: number): number => {
  const dx = Math.abs(col - goalCol);
  const dy = Math.abs(row - goalRow);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
};

export const findPath = (start: Position, goal: Position): Position[] | null => {
  const startCol = toCol(start.x);
  const startRow = toRow(start.y);
  const goalCol = toCol(goal.x);
  const goalRow = toRow(goal.y);

  if (startCol < 0 || startCol >= COLS || goalCol < 0 || goalCol >= COLS) return null;
  if (startRow < 0 || startRow >= ROWS || goalRow < 0 || goalRow >= ROWS) return null;

  const startId = startRow * COLS + startCol;
  const goalId = goalRow * COLS + goalCol;
  if (blocked[startId] || blocked[goalId]) return null;

  const cost = new Float32Array(COLS * ROWS).fill(Infinity);
  const parent = new Int32Array(COLS * ROWS).fill(-1);
  const closed = new Uint8Array(COLS * ROWS);

  const heap: { id: number; score: number }[] = [];

  const push = (id: number, score: number): void => {
    heap.push({ id, score });
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].score <= heap[i].score) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };

  const pop = (): number => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l].score < heap[m].score) m = l;
        if (r < heap.length && heap[r].score < heap[m].score) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top.id;
  };

  cost[startId] = 0;
  push(startId, octile(startCol, startRow, goalCol, goalRow));

  while (heap.length > 0) {
    const current = pop();
    if (closed[current]) continue;
    closed[current] = 1;
    if (current === goalId) break;

    const col = current % COLS;
    const row = (current - col) / COLS;

    for (const [dc, dr, step] of NEIGHBORS) {
      const nc = col + dc;
      const nr = row + dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;

      const nid = nr * COLS + nc;
      if (blocked[nid] || closed[nid]) continue;
      if (dc !== 0 && dr !== 0 && (blocked[row * COLS + nc] || blocked[nr * COLS + col])) continue;

      const newCost = cost[current] + step;
      if (newCost < cost[nid]) {
        cost[nid] = newCost;
        parent[nid] = current;
        push(nid, newCost + octile(nc, nr, goalCol, goalRow));
      }
    }
  }

  if (parent[goalId] === -1 && goalId !== startId) return null;

  const cells: Position[] = [];
  for (let id = goalId; id !== -1; id = parent[id]) {
    const col = id % COLS;
    const row = (id - col) / COLS;
    cells.push({ x: (col + 0.5) * CELL - PAD, y: (row + 0.5) * CELL });
  }
  cells.reverse();
  cells[0] = { x: start.x, y: start.y };
  cells[cells.length - 1] = { x: goal.x, y: goal.y };

  return smooth(cells);
};