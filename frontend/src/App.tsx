// src/App.tsx — Root component

import { useEffect, useState, useCallback } from 'react'
import {
  fetchWorlds, fetchBiomes, fetchDungeons, fetchQuests, fetchRandomTask,
  type Biome, type Dungeon, type Quest, type Task, type World,
} from './api'
import MapView from './MapView'
import QuestPanel from './QuestPanel'
import FightPage from './FightPage'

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

// Fibonacci-spiral position for dungeon pins
function getPos(idx: number) {
  const a = idx * 137.508 * (Math.PI / 180)
  const r = 10 + idx * 9
  return {
    x: Math.max(8, Math.min(92, 50 + r * Math.cos(a))),
    y: Math.max(8, Math.min(88, 48 + r * Math.sin(a))),
  }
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
  const [worlds, setWorlds]           = useState<World[]>([])
  const [world, setWorld]             = useState<World | null>(null)
  const [biomes, setBiomes]           = useState<Biome[]>([])
  const [dungeons, setDungeons]       = useState<DungeonWithContext[]>([])
  const [activeBiome, setActiveBiome] = useState<string | null>(null)
  const [selDungeon, setSelDungeon]   = useState<DungeonWithContext | null>(null)
  const [quests, setQuests]           = useState<QuestWithTask[]>([])
  const [questsLoading, setQuestsLoading] = useState(false)
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)
  const [fightQuest, setFightQuest]   = useState<QuestWithTask | null>(null)

  // ── Load biomes + dungeons for a world ────────────────────────────────────
  const loadWorld = useCallback(async (w: World) => {
    setWorld(w)
    setActiveBiome(null)
    setSelDungeon(null)
    setQuests([])
    setBiomes([])
    setDungeons([])

    const bs = await fetchBiomes(w.id)
    setBiomes(bs)

    const groups = await Promise.all(
      bs.map(b =>
        fetchDungeons(w.id, b.id).then(ds =>
          ds.map((d, i): DungeonWithContext => ({
            ...d,
            biome: b,
            worldId: w.id,
            mapX: getPos(i).x,
            mapY: getPos(i).y,
          }))
        )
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

        {/* Content */}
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
