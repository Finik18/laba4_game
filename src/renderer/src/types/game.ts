export interface Position {
  x: number;
  y: number;
}

export interface Obstacle {
  id: string;
  type: 'flowerbed' | 'bench' | 'puddle' | 'solid';
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ItemCategory = 'trash_basic' | 'trash_rare' | 'bonus';
export type BonusType = 'speed' | 'slow' | 'price' | 'radius' | 'reset';

export interface GameItem {
  id: string;
  category: ItemCategory;
  subType: string;
  bonusType?: BonusType;
  x: number;
  y: number;
  radius: number;
  points: number;
}

export interface ActiveBonus {
  type: BonusType;
  remainingTime: number;
  maxTime: number;
}

export interface NPC {
  id: string;
  x: number;
  y: number;
  speed: number;
  direction: 1 | -1;
  variant: number;
  lane: number;
  path: Position[];
  pathIndex: number;
  dropCooldown: number;
}

export interface User {
  id: string;
  username: string;
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  score: number;
  isCurrentUser?: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface LeaderboardResponse {
  top20: LeaderboardEntry[];
  playerEntry: LeaderboardEntry | null;
}

export interface GameHudState {
  timeLeft: number;
  score: number;
  combo: number;
  activeBonuses: ActiveBonus[];
}