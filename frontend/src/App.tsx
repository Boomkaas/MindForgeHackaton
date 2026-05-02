// src/App.tsx — Root component

import { useEffect, useState, useCallback } from 'react'
import {
  fetchWorlds, fetchBiomes, fetchDungeons, fetchQuests, fetchRandomTask,
  type Biome, type Dungeon, type Quest, type Task, type World,
} from './api'
import MapView from './MapView'
import QuestPanel from './QuestPanel'

// ─── Enriched types ───────────────────────────────────────────────────────────

export interface DungeonWithContext extends Dungeon {
  biome: Biome
  worldId: string
  mapX: number  // 0–100 percent positions on the map canvas
  mapY: number
}

export interface QuestWithTask extends Quest {
  task?: Task | null
  taskLoading?: boolean
}

// Known positions for seeded dungeons (% of map canvas)
const DUNGEON_POSITIONS: Record<string, { x: number; y: number }> = {
  'The Root Labyrinth':  { x: 22, y: 40 },
  'Moonveil Glade':      { x: 32, y: 58 },
  'The Ember Catacombs': { x: 58, y: 66 },
  'Server Farm 7':       { x: 74, y: 28 },
}

function getPos(name: string, idx: number) {
  if (DUNGEON_POSITIONS[name]) return DUNGEON_POSITIONS[name]
  const a = (idx * 137.5) * (Math.PI / 180)
  const r = 15 + idx * 8
  return { x: 50 + r * Math.cos(a), y: 50 + r * Math.sin(a) }
}

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [world, setWorld]             = useState<World | null>(null)
  const [biomes, setBiomes]           = useState<Biome[]>([])
  const [dungeons, setDungeons]       = useState<DungeonWithContext[]>([])
  const [activeBiome, setActiveBiome] = useState<string | null>(null)
  const [selDungeon, setSelDungeon]   = useState<DungeonWithContext | null>(null)
  const [quests, setQuests]           = useState<QuestWithTask[]>([])
  const [questsLoading, setQuestsLoading] = useState(false)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)

  // ── Bootstrap ─────────────────────────────────────────────────────────────
  useEffect(() => {
    async function boot() {
      try {
        // Discover world via GET /api/worlds (hero_alice's world)
        const worlds = await fetchWorlds()
        if (!worlds.length) {
          throw new Error('No worlds found — run `make fakedata` first')
        }
        const w = worlds[0]
        setWorld(w)

        const bs = await fetchBiomes(w.id)
        setBiomes(bs)

        // Load all dungeons across all biomes in parallel
        const groups = await Promise.all(
          bs.map(b =>
            fetchDungeons(w.id, b.id).then(ds =>
              ds.map((d, i): DungeonWithContext => ({
                ...d,
                biome: b,
                worldId: w.id,
                mapX: getPos(d.name, i).x,
                mapY: getPos(d.name, i).y,
              }))
            )
          )
        )
        setDungeons(groups.flat())
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setLoading(false)
      }
    }
    boot()
  }, [])

  // ── Quests: load when dungeon selected ───────────────────────────────────
  useEffect(() => {
    if (!selDungeon) { setQuests([]); return }
    setQuestsLoading(true)
    fetchQuests(selDungeon.worldId, selDungeon.biome.id, selDungeon.id)
      .then(qs => setQuests(qs.map(q => ({ ...q, task: undefined, taskLoading: false }))))
      .catch(() => setQuests([]))
      .finally(() => setQuestsLoading(false))
  }, [selDungeon])

  // ── Task: lazy-load on quest expand ──────────────────────────────────────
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

  const visibleDungeons = activeBiome
    ? dungeons.filter(d => d.biome.id === activeBiome)
    : dungeons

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
      {/* ── Top bar ──────────────────────────────────────────────────────── */}
      <header className="topbar">
        <span className="topbar__logo">⚔ VIBEKODERY</span>
        <div className="topbar__sep" />
        <span className="topbar__world">
          World: <strong>{world?.name ?? '—'}</strong>
        </span>

        <div className="biome-tabs">
          <button
            className={`biome-tab${activeBiome === null ? ' active' : ''}`}
            onClick={() => setActiveBiome(null)}
          >
            All Biomes
          </button>
          {biomes.map(b => (
            <button
              key={b.id}
              className={`biome-tab${activeBiome === b.id ? ' active' : ''}`}
              onClick={() => setActiveBiome(prev => prev === b.id ? null : b.id)}
            >
              {b.name}
            </button>
          ))}
        </div>
      </header>

      <main className="content">
        <MapView
          dungeons={visibleDungeons}
          biomes={biomes}
          selectedDungeon={selDungeon}
          onSelectDungeon={(d: DungeonWithContext | null) => setSelDungeon(d)}
        />
        <QuestPanel
          dungeon={selDungeon}
          quests={quests}
          loading={questsLoading}
          onQuestClick={loadTask}
        />
      </main>

      {error && <div className="error-banner">⚠ {error}</div>}
    </div>
  )
}
