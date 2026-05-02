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

const REGIONS_POLY = [
  "50,5 72,8 88,28 65,42 50,48 44,28 25,15",
  "88,28 96,48 85,75 58,62 50,48 65,42",
  "85,75 70,92 45,95 20,85 36,68 58,62",
  "20,85 4,60 12,35 32,45 36,68",
  "25,15 44,28 32,45 12,35",
  "44,28 50,48 58,62 36,68 32,45"
].map(p => p.split(' ').map(c => c.split(',').map(Number)));

function pointInPolygon(px: number, py: number, poly: number[][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    let xi = poly[i][0], yi = poly[i][1];
    let xj = poly[j][0], yj = poly[j][1];
    let intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function generateGrid(): GridMap {
  const COLS = 50;
  const ROWS = 50;
  const tiles: Tile[][] = [];
  
  for (let y = 0; y < ROWS; y++) {
    const row: Tile[] = [];
    for (let x = 0; x < COLS; x++) {
      const px = x * 2 + 1;
      const py = y * 2 + 1;
      let biomeIdx = -1;
      
      for (let i = 0; i < REGIONS_POLY.length; i++) {
        if (pointInPolygon(px, py, REGIONS_POLY[i])) {
          biomeIdx = i;
          break;
        }
      }
      
      let decor = 0;
      if (biomeIdx !== -1 && Math.random() > 0.8) {
        decor = Math.floor(Math.random() * 3) + 1; // 1, 2, or 3
      }
      
      row.push({ x, y, biomeIdx, decor });
    }
    tiles.push(row);
  }
  return { cols: COLS, rows: ROWS, tiles };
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
  worlds:  World[]
  current: World | null
  onSelect: (w: World) => void
}

function WorldSidebar({ worlds, current, onSelect }: WorldSidebarProps) {
  return (
    <aside className="world-sidebar" aria-label="World selector">
      <div className="world-sidebar__logo">⚔</div>
      <div className="world-sidebar__divider" />

      {worlds.map((w, i) => {
        const isActive = current?.id === w.id
        // Initials: up to 2 chars
        const initials = w.name.split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase()
        const color    = WORLD_COLORS[i % WORLD_COLORS.length]

        return (
          <div className="world-sidebar__item" key={w.id}>
            {/* Active pill */}
            <span className={`world-sidebar__pill${isActive ? ' active' : ''}`} />

            <button
              className={`world-sidebar__icon${isActive ? ' active' : ''}`}
              style={{ background: color }}
              onClick={() => onSelect(w)}
              title={w.name}
              aria-label={`Switch to ${w.name}`}
              id={`world-btn-${w.id}`}
            >
              {initials}
            </button>

            {/* Tooltip */}
            <div className="world-sidebar__tooltip">
              <strong>{w.name}</strong>
              <span>⚔ {w.character_xp} xp</span>
              <span>❤ {w.character_current_health}/{w.character_max_health}</span>
            </div>
          </div>
        )
      })}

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
    
    const grid = generateGrid()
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
      const bTiles = availTiles.get(biomeIdx % REGIONS_POLY.length) || [];
      bTiles.sort(() => Math.random() - 0.5); // Shuffle safe tiles
      
      group.forEach((d, i) => {
        const t = bTiles[i % bTiles.length];
        if (t) {
           t.decor = 0; // Clear any decoration
           placed.push({
             ...d,
             biome: bs[biomeIdx],
             worldId: w.id,
             mapX: t.x * 2 + 1,
             mapY: t.y * 2 + 1,
             regionIdx: biomeIdx % REGIONS_POLY.length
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

  const visibleDungeons = dungeons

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
      <WorldSidebar worlds={worlds} current={world} onSelect={loadWorld} />

      {/* ── Main column ─────────────────────────────────────────────────── */}
      <div className="main-col">

        {/* Topbar */}
        <header className="topbar">
          <div className="topbar__left">
            <span className="topbar__logo">⚔ MINDFORGE</span>
            <div className="topbar__sep" />
            {world && (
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
          </div>

        </header>

        {/* Content */}
        <main className="content">
          <MapView
            dungeons={visibleDungeons}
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
          onClose={() => setFightQuest(null)}
          onStatUpdate={(hp, xp) => {
            setWorld(prev => prev ? { ...prev, character_current_health: hp, character_xp: xp } : prev)
          }}
        />
      )}
    </div>
  )
}
