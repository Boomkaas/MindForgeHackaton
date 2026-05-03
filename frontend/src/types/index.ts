// src/types/index.ts
import { type Biome, type Dungeon, type Task, type Quest } from '../api'

export interface DungeonWithContext extends Dungeon {
  biome: Biome
  worldId: string
  mapX: number
  mapY: number
  regionIdx: number
}

export interface QuestWithTask extends Quest {
  task?: Task | null
  taskLoading?: boolean
}

export interface Tile {
  x: number;
  y: number;
  biomeIdx: number; // -1 for water
  decor: number;
}

export interface GridMap {
  cols: number;
  rows: number;
  tiles: Tile[][];
}

export interface HistoryEntry {
  questName: string
  dungeonName: string
  question?: string
  correct: boolean
  timestamp: number
}

export interface BasicStats {
  totalAnswered: number
  totalCorrect: number
  totalWrong: number
  xpEarned: number
  hpLost: number
  questsCompleted: number
  history: HistoryEntry[]
}

export interface SessionStats extends BasicStats {
  // perWorld stats
  perWorld: Record<string, BasicStats>
}
