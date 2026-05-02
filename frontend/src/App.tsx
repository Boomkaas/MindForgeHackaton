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
}

export interface QuestWithTask extends Quest {
  task?: Task | null
  taskLoading?: boolean
}

export interface BiomeLayout {
  poly: string;
  x: number; y: number; w: number; h: number;
  safePoints: {x: number, y: number}[];
}

const REGIONS: BiomeLayout[] = [
  { poly: "50,5 72,8 88,28 65,42 50,48 44,28 25,15", x: 40, y: 15, w: 25, h: 25, safePoints: [{x: 55, y: 20}, {x: 65, y: 30}, {x: 45, y: 25}, {x: 55, y: 35}, {x: 70, y: 20}] },
  { poly: "88,28 96,48 85,75 58,62 50,48 65,42", x: 65, y: 35, w: 20, h: 25, safePoints: [{x: 75, y: 50}, {x: 82, y: 40}, {x: 65, y: 55}, {x: 80, y: 60}, {x: 70, y: 45}] },
  { poly: "85,75 70,92 45,95 20,85 36,68 58,62", x: 35, y: 75, w: 35, h: 15, safePoints: [{x: 50, y: 80}, {x: 65, y: 80}, {x: 35, y: 80}, {x: 45, y: 85}, {x: 55, y: 72}] },
  { poly: "20,85 4,60 12,35 32,45 36,68", x: 10, y: 45, w: 15, h: 30, safePoints: [{x: 20, y: 60}, {x: 18, y: 50}, {x: 25, y: 70}, {x: 28, y: 55}, {x: 15, y: 70}] },
  { poly: "25,15 44,28 32,45 12,35", x: 20, y: 20, w: 15, h: 15, safePoints: [{x: 28, y: 30}, {x: 22, y: 25}, {x: 35, y: 35}, {x: 25, y: 38}, {x: 32, y: 25}] },
  { poly: "44,28 50,48 58,62 36,68 32,45", x: 40, y: 45, w: 10, h: 15, safePoints: [{x: 45, y: 48}, {x: 50, y: 40}, {x: 42, y: 55}, {x: 48, y: 55}, {x: 38, y: 45}] }
]

function computeBiomeLayouts(biomes: Biome[]): Record<string, BiomeLayout> {
  const layouts: Record<string, BiomeLayout> = {}
  biomes.forEach((b, i) => {
    layouts[b.id] = REGIONS[i % REGIONS.length]
  })
  
  return layouts
}

// Return hardcoded safe positions for dungeons in a biome
function getBiomePositions(count: number, layout: BiomeLayout) {
  if (!layout) return []
  
  // Use the pre-defined safe points that are guaranteed to be far from the water and well-spaced.
  // If we somehow have more dungeons than safe points, we just wrap around or reuse them (though unlikely)
  const positions = []
  for (let i = 0; i < count; i++) {
    positions.push(layout.safePoints[i % layout.safePoints.length])
  }
  
  return positions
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
  const [biomeLayouts, setBiomeLayouts] = useState<Record<string, BiomeLayout>>({})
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

    const bs = await fetchBiomes(w.id)
    setBiomes(bs)
    
    const layouts = computeBiomeLayouts(bs)
    setBiomeLayouts(layouts)

    const groups = await Promise.all(
      bs.map(b =>
        fetchDungeons(w.id, b.id).then(ds => {
          const positions = getBiomePositions(ds.length, layouts[b.id])
          return ds.map((d, i): DungeonWithContext => ({
            ...d,
            biome: b,
            worldId: w.id,
            mapX: positions[i] ? positions[i].x : 50,
            mapY: positions[i] ? positions[i].y : 50,
          }))
        })
      )
    )
    setDungeons(groups.flat())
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
            <span className="topbar__logo">⚔ VIBEKODERY</span>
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
            biomeLayouts={biomeLayouts}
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
