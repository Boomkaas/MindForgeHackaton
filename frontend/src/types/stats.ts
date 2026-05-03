// src/types/stats.ts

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
