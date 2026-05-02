// src/App.tsx — Root component

import { useEffect, useState, useCallback } from 'react'
import {
  fetchWorlds, fetchBiomes, fetchDungeons, fetchQuests, fetchRandomTask,
  type Biome, type Dungeon, type Quest, type Task, type World,
} from './api'
import MapView from './MapView'
import QuestPanel from './QuestPanel'
import FightPage from './FightPage'
import AuthPage from './AuthPage'
import StatsPage from './StatsPage'

// ─── Enriched types ───────────────────────────────────────────────────────────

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

// ─── Stats ────────────────────────────────────────────────────────────────────

export interface SessionStats {
  totalAnswered: number
  totalCorrect: number
  totalWrong: number
  xpEarned: number
  hpLost: number
  questsCompleted: number
  // per-quest history
  history: HistoryEntry[]
}

export interface HistoryEntry {
  questName: string
  dungeonName: string
  correct: boolean
  timestamp: number
}

const STATS_KEY = 'vk_stats'

export function loadStats(): SessionStats {
  try {
    const raw = localStorage.getItem(STATS_KEY)
    if (raw) return JSON.parse(raw) as SessionStats
  } catch { /* ignore */ }
  return { totalAnswered: 0, totalCorrect: 0, totalWrong: 0, xpEarned: 0, hpLost: 0, questsCompleted: 0, history: [] }
}

export function saveStats(s: SessionStats) {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(s)) } catch { /* ignore */ }
}

export function resetStats() {
  try { localStorage.removeItem(STATS_KEY) } catch { /* ignore */ }
}

// ─── Map scanning ─────────────────────────────────────────────────────────────

async function scanMapImage(): Promise<GridMap> {
  const COLS = 50;
  const ROWS = 50;
  return new Promise((resolve) => {
    const img = new Image();
    img.src = '/map.png';
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = COLS;
      canvas.height = ROWS;
      const ctx = canvas.getContext('2d');
      if (!ctx) return resolve({ cols: COLS, rows: ROWS, tiles: [] });

      ctx.drawImage(img, 0, 0, COLS, ROWS);
      const imgData = ctx.getImageData(0, 0, COLS, ROWS).data;

      const grid: Tile[][] = [];
      for (let y = 0; y < ROWS; y++) {
        const row: Tile[] = [];
        for (let x = 0; x < COLS; x++) {
          const i = (y * COLS + x) * 4;
          const r = imgData[i];
          const g = imgData[i+1];
          const b = imgData[i+2];

          let biomeIdx = -1;

          if (b > r + 15 && b > g + 15) {
            biomeIdx = -1;
          } else if (r > 200 && g > 200 && b > 200) {
            biomeIdx = 2;
          } else if (r > 150 && g > 150 && b < 100) {
            biomeIdx = 1;
          } else if (r > g && b > g && r > 100 && b > 100) {
            biomeIdx = 5;
          } else if (r > g + 20 && r > b + 20) {
            biomeIdx = 3;
          } else if (r < 80 && g < 80 && b < 80) {
            biomeIdx = 3;
          } else if (g > r && g > b) {
             if (g > 100) biomeIdx = 0;
             else biomeIdx = 4;
          } else {
             biomeIdx = 0;
          }

          row.push({ x, y, biomeIdx, decor: 0 });
        }
        grid.push(row);
      }
      resolve({ cols: COLS, rows: ROWS, tiles: grid });
    };

    img.onerror = () => {
       const grid: Tile[][] = [];
       for(let i=0; i<ROWS; i++) {
         const row: Tile[] = [];
         for(let j=0; j<COLS; j++) row.push({x:j, y:i, biomeIdx: -1, decor: 0});
         grid.push(row);
       }
       resolve({ cols: COLS, rows: ROWS, tiles: grid });
    };
  });
}

// Palette for world icon backgrounds
const WORLD_COLORS = [
  'linear-gradient(135deg,#5865f2,#7983f5)',
  'linear-gradient(135deg,#c9a84c,#e08b2e)',
  'linear-gradient(135deg,#5865f2,#a855f7)',
  'linear-gradient(135deg,#22c55e,#16a34a)',
  'linear-gradient(135deg,#ef4444,#dc2626)',
]

// ─── Discord-style World Sidebar ──────────────────────────────────────────────

interface WorldSidebarProps {
  worlds:   World[]
  current:  World | null
  onSelect: (w: World) => void
  activeTab: 'map' | 'stats'
  onTabChange: (t: 'map' | 'stats') => void
}

function WorldSidebar({ worlds, current, onSelect, activeTab, onTabChange }: WorldSidebarProps) {
  return (
    <aside className="world-sidebar" aria-label="World selector">
      <div className="world-sidebar__logo">⚔</div>
      <div className="world-sidebar__divider" />

      {worlds.map((w, i) => {
        const isActive = current?.id === w.id && activeTab === 'map'
        const initials = w.name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()
        const color    = WORLD_COLORS[i % WORLD_COLORS.length]

        return (
          <div className="world-sidebar__item" key={w.id}>
            <span className={`world-sidebar__pill${isActive ? ' active' : ''}`} />
            <button
              className={`world-sidebar__icon${isActive ? ' active' : ''}`}
              style={{ background: color }}
              onClick={() => { onSelect(w); onTabChange('map') }}
              title={w.name}
              aria-label={`Switch to ${w.name}`}
              id={`world-btn-${w.id}`}
            >
              {initials}
            </button>
            <div className="world-sidebar__tooltip">
              <strong>{w.name}</strong>
              <span>⚔ {w.character_xp} xp</span>
              <span>❤ {w.character_current_health}/{w.character_max_health}</span>
            </div>
          </div>
        )
      })}

      <div className="world-sidebar__divider" />

      {/* Stats tab */}
      <div className="world-sidebar__item">
        <span className={`world-sidebar__pill${activeTab === 'stats' ? ' active' : ''}`} />
        <button
          className={`world-sidebar__icon world-sidebar__stats-btn${activeTab === 'stats' ? ' active' : ''}`}
          onClick={() => onTabChange('stats')}
          title="Statistics"
          aria-label="View statistics"
          id="sidebar-stats-btn"
        >
          📊
        </button>
        <div className="world-sidebar__tooltip">
          <strong>Statistics</strong>
          <span>Your progress overview</span>
        </div>
      </div>

      <div className="world-sidebar__divider" />

      {/* Add world placeholder */}
      <div className="world-sidebar__item">
        <span className="world-sidebar__pill" />
        <button className="world-sidebar__icon world-sidebar__add" title="More worlds coming soon" disabled>
          +
        </button>
      </div>
    </aside>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [hasToken, setHasToken] = useState(() => !!sessionStorage.getItem('vk_token'))
  const [activeTab, setActiveTab] = useState<'map' | 'stats'>('map')
  const [worlds, setWorlds]           = useState<World[]>([])
  const [world, setWorld]             = useState<World | null>(null)
  const [biomes, setBiomes]           = useState<Biome[]>([])
  const [gridMap, setGridMap]         = useState<GridMap | null>(null)
  const [dungeons, setDungeons]       = useState<DungeonWithContext[]>([])
  const [selDungeon, setSelDungeon]   = useState<DungeonWithContext | null>(null)
  const [quests, setQuests]           = useState<QuestWithTask[]>([])
  const [questsLoading, setQuestsLoading] = useState(false)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)
  const [fightQuest, setFightQuest]   = useState<QuestWithTask | null>(null)

  // ── Stats ─────────────────────────────────────────────────────────────────
  const [stats, setStats] = useState<SessionStats>(loadStats)

  function recordRound(correct: boolean, quest: QuestWithTask, dungeon: DungeonWithContext, xp: number, hp: number) {
    setStats(prev => {
      const next: SessionStats = {
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (correct ? 1 : 0),
        totalWrong: prev.totalWrong + (correct ? 0 : 1),
        xpEarned: prev.xpEarned + xp,
        hpLost: prev.hpLost + hp,
        questsCompleted: prev.questsCompleted,
        history: [
          { questName: quest.name, dungeonName: dungeon.name, correct, timestamp: Date.now() },
          ...prev.history,
        ].slice(0, 100),
      }
      saveStats(next)
      return next
    })
  }

  function recordQuestComplete() {
    setStats(prev => {
      const next = { ...prev, questsCompleted: prev.questsCompleted + 1 }
      saveStats(next)
      return next
    })
  }

  // ── Load biomes + dungeons for a world ────────────────────────────────────
  const loadWorld = useCallback(async (w: World) => {
    setWorld(w)
    setSelDungeon(null)
    setQuests([])
    setBiomes([])
    setDungeons([])
    setGridMap(null)

    const bs = await fetchBiomes(w.id)
    setBiomes(bs)

    const grid = await scanMapImage()
    setGridMap(grid)

    const groups = await Promise.all(
      bs.map(b => fetchDungeons(w.id, b.id))
    )

    const placed: DungeonWithContext[] = []
    const availTiles = new Map<number, Tile[]>()

    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        const t = grid.tiles[y][x];
        if (t.biomeIdx !== -1) {
          if (!availTiles.has(t.biomeIdx)) availTiles.set(t.biomeIdx, []);
          availTiles.get(t.biomeIdx)!.push(t);
        }
      }
    }

    groups.forEach((group, biomeIdx) => {
      const bTiles = availTiles.get(biomeIdx % 6) || [];
      bTiles.sort(() => Math.random() - 0.5);

      group.forEach((d, i) => {
        const t = bTiles[i % bTiles.length];
        if (t) {
           t.decor = 0;
           placed.push({
             ...d,
             biome: bs[biomeIdx],
             worldId: w.id,
             mapX: t.x * 2 + 1,
             mapY: t.y * 2 + 1,
             regionIdx: biomeIdx % 6
           })
        }
      })
    })

    setDungeons(placed)
  }, [])

  // ── Bootstrap ─────────────────────────────────────────────────────────────
  useEffect(() => {
    async function boot() {
      try {
        const ws = await fetchWorlds()
        if (!ws.length) throw new Error('No worlds found — run `make fakedata` first')
        setWorlds(ws)
        await loadWorld(ws[0])
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setLoading(false)
      }
    }
    boot()
  }, [loadWorld])

  // ── Quests ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!selDungeon) { setQuests([]); return }
    setQuestsLoading(true)
    fetchQuests(selDungeon.worldId, selDungeon.biome.id, selDungeon.id)
      .then(qs => setQuests(qs.map(q => ({ ...q, task: undefined, taskLoading: false }))))
      .catch(() => setQuests([]))
      .finally(() => setQuestsLoading(false))
  }, [selDungeon])

  // ── Task lazy-load ────────────────────────────────────────────────────────
  const loadTask = useCallback(async (quest: QuestWithTask) => {
    if (!selDungeon || quest.task !== undefined) return
    setQuests(prev => prev.map(q => q.id === quest.id ? { ...q, taskLoading: true } : q))
    try {
      const task = await fetchRandomTask(
        selDungeon.worldId, selDungeon.biome.id, selDungeon.id, quest.id
      )
      setQuests(prev => prev.map(q => q.id === quest.id ? { ...q, task, taskLoading: false } : q))
    } catch {
      setQuests(prev => prev.map(q => q.id === quest.id ? { ...q, task: null, taskLoading: false } : q))
    }
  }, [selDungeon])

  if (!hasToken) {
    return <AuthPage onAuthSuccess={() => setHasToken(true)} />
  }

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="loading-rune">⚔️</div>
        <div className="loading-text">Loading the realm…</div>
      </div>
    )
  }

  return (
    <div className="shell">

      {/* ── Discord-style world sidebar ──────────────────────────────────── */}
      <WorldSidebar
        worlds={worlds}
        current={world}
        onSelect={loadWorld}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* ── Main column ─────────────────────────────────────────────────── */}
      <div className="main-col">

        {/* Topbar */}
        <header className="topbar">
          <div className="topbar__left">
            <span className="topbar__logo">⚔ MINDFORGE</span>
            <div className="topbar__sep" />
            {world && activeTab === 'map' && (
              <div className="topbar__world-info">
                <span className="topbar__world-name">{world.name}</span>
                <div className="topbar__stats">
                  <span className="topbar__stat topbar__stat--xp">⚔ {world.character_xp} XP</span>
                  <span className="topbar__stat topbar__stat--hp">
                    ❤ {world.character_current_health}/{world.character_max_health}
                  </span>
                </div>
              </div>
            )}
            {activeTab === 'stats' && (
              <span className="topbar__world-name" style={{ color: 'var(--gold)' }}>📊 Statistics</span>
            )}
          </div>
        </header>

        {/* Content */}
        <main className="content">
          {activeTab === 'map' ? (
            <>
              <MapView
                dungeons={dungeons}
                biomes={biomes}
                gridMap={gridMap}
                selectedDungeon={selDungeon}
                onSelectDungeon={(d: DungeonWithContext | null) => setSelDungeon(d)}
              />
              <QuestPanel
                dungeon={selDungeon}
                quests={quests}
                loading={questsLoading}
                onQuestClick={loadTask}
                onFightQuest={setFightQuest}
              />
            </>
          ) : (
            <StatsPage
              stats={stats}
              onReset={() => {
                resetStats()
                setStats({ totalAnswered: 0, totalCorrect: 0, totalWrong: 0, xpEarned: 0, hpLost: 0, questsCompleted: 0, history: [] })
              }}
            />
          )}
        </main>

      </div>

      {error && <div className="error-banner">⚠ {error}</div>}

      {/* ── Fight overlay ─────────────────────────────────────────────────── */}
      {fightQuest && selDungeon && world && (
        <FightPage
          dungeon={selDungeon}
          quest={fightQuest}
          worldId={world.id}
          charHp={world.character_current_health}
          charMaxHp={world.character_max_health}
          charXp={world.character_xp}
          onClose={() => {
            setFightQuest(null)
            // Re-fetch world to get updated stats from server
            fetchWorlds().then(ws => {
              const updated = ws.find(w => w.id === world.id)
              if (updated) setWorld(updated)
            }).catch(() => {})
          }}
          onStatUpdate={(hp, xp) => {
            setWorld(prev => prev ? { ...prev, character_current_health: hp, character_xp: xp } : prev)
          }}
          onRoundResult={(correct) => {
            if (selDungeon && fightQuest) {
              // We don't have xp/hp delta here directly — track via state update
              recordRound(correct, fightQuest, selDungeon, correct ? 100 : 0, correct ? 0 : 10)
            }
          }}
          onVictory={recordQuestComplete}
        />
      )}
    </div>
  )
}
