// src/App.tsx — Root component

import { useEffect, useState, useCallback, useRef } from 'react'
import {
  fetchWorlds, fetchBiomes, fetchDungeons, fetchQuests, fetchRandomTask, fetchTheories,
  type Biome, type Dungeon, type World, type Theory,
} from './api'
import MapView from './MapView'
import QuestPanel from './QuestPanel'
import FightPage from './FightPage'
import AuthPage from './AuthPage'
import StatsPage from './StatsPage'

// ─── Level Logic ──────────────────────────────────────────────────────────────
export function calculateLevel(totalXp: number) {
  let level = 1;
  let xpForNext = 100;
  let xpRemaining = totalXp;
  
  while (xpRemaining >= xpForNext) {
    xpRemaining -= xpForNext;
    level++;
    xpForNext *= 2;
  }
  
  return { level, currentLevelXp: xpRemaining, nextLevelXp: xpForNext };
}

// ─── Enriched types ───────────────────────────────────────────────────────────

import { type DungeonWithContext, type QuestWithTask, type Tile, type GridMap } from './types/index'

// ─── Stats ────────────────────────────────────────────────────────────────────

import type { SessionStats, BasicStats, HistoryEntry } from './types/index'

const STATS_KEY = 'vk_stats'
const AVATAR_KEY = 'vk_avatar'

export function loadStats(): SessionStats {
  const emptyBasic = (): BasicStats => ({ totalAnswered: 0, totalCorrect: 0, totalWrong: 0, xpEarned: 0, hpLost: 0, questsCompleted: 0, history: [] })
  try {
    const raw = localStorage.getItem(STATS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as SessionStats
      if (!parsed.perWorld) parsed.perWorld = {}
      return parsed
    }
  } catch { /* ignore */ }
  return { ...emptyBasic(), perWorld: {} }
}

export function saveStats(s: SessionStats) {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(s)) } catch { /* ignore */ }
}

export function resetStats() {
  try { localStorage.removeItem(STATS_KEY) } catch { /* ignore */ }
}

// ─── Map scanning ─────────────────────────────────────────────────────────────

const BIOME_COORDINATES: Record<number, {x: number, y: number}[]> = {
  0: [{x: 10, y: 35}, {x: 25, y: 45}, {x: 12, y: 55}, {x: 20, y: 62}], // Forest
  1: [{x: 32, y: 35}, {x: 48, y: 25}, {x: 40, y: 22}, {x: 60, y: 40}],  // Desert / History / Derivs
  2: [{x: 12, y: 12}, {x: 25, y: 12}],                               // Ice
  3: [{x: 75, y: 32}, {x: 88, y: 35}, {x: 75, y: 60}, {x: 88, y: 70}], // Right Landmass
  4: [{x: 32, y: 72}, {x: 44, y: 68}, {x: 42, y: 60}, {x: 38, y: 75}, {x: 58, y: 68}, {x: 55, y: 82}], // Plains
  5: [{x: 52, y: 12}, {x: 12, y: 92}]                                // Islands
};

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
      
      // Draw image scaled down to 50x50 to sample grid points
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
          
          let biomeIdx = -1; // Default water

          // Simple heuristic based on RGB values
          if (b > r + 15 && b > g + 15) {
            biomeIdx = -1; // Water (Blue dominates)
          } else if (r > 200 && g > 200 && b > 200) {
            biomeIdx = 2; // Ice (White/very bright)
          } else if (r > 150 && g > 150 && b < 100) {
            biomeIdx = 1; // Desert (Yellow/Sand)
          } else if (r > g && b > g && r > 100 && b > 100) {
            biomeIdx = 5; // Magic (Purple/Magenta)
          } else if (r > g + 20 && r > b + 20) {
            biomeIdx = 3; // Volcano (Reddish)
          } else if (r < 80 && g < 80 && b < 80) {
            biomeIdx = 3; // Volcano (Dark basalt)
          } else if (g > r && g > b) {
             if (g > 100) biomeIdx = 0; // Forest
             else biomeIdx = 4; // Jungle (Dark green)
          } else {
             biomeIdx = 0; // Fallback Land
          }

          row.push({
            x, y,
            biomeIdx,
            decor: 0 // Decor is not used in this image-based background
          });
        }
        grid.push(row);
      }
      resolve({ cols: COLS, rows: ROWS, tiles: grid });
    };
    
    img.onerror = () => {
       // Fallback empty grid if image fails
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

// Simple hash for deterministic placement
function getStringHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

// Palette for world icon backgrounds
const WORLD_COLORS = [
  'var(--biome-0)',
  'var(--biome-1)',
  'var(--biome-2)',
  'var(--biome-3)',
  'var(--biome-4)',
  'var(--biome-5)',
]

// ─── Discord-style World Sidebar ──────────────────────────────────────────────

interface WorldSidebarProps {
  worlds:   World[]
  current:  World | null
  onSelect: (w: World) => void
  activeTab: 'map' | 'stats'
  onTabChange: (t: 'map' | 'stats') => void
  onOpenBrowser: () => void
}

function WorldSidebar({ worlds, current, onSelect, activeTab, onTabChange, onOpenBrowser }: WorldSidebarProps) {
  return (
    <aside className="world-sidebar" aria-label="World selector">
      <div className="world-sidebar__logo">
        #
      </div>
      <div className="world-sidebar__divider" />

      {worlds.map((w, i) => {
        const isActive = current?.id === w.id && activeTab === 'map'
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
              {w.name.substring(0, 2).toUpperCase()}
            </button>
            <div className="world-sidebar__tooltip">
              <strong>{w.name}</strong>
              <span>⚔ {w.character_xp} xp</span>
            </div>
          </div>
        )
      })}

      <div className="world-sidebar__item">
        <button 
          className="world-sidebar__icon world-sidebar__add" 
          title="Discover more worlds" 
          onClick={onOpenBrowser}
          id="discover-worlds-btn"
        >
          +
        </button>
      </div>

      <div className="world-sidebar__spacer" style={{ flex: 1 }} />
    </aside>
  )
}

// ── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [hasToken, setHasToken] = useState(() => !!sessionStorage.getItem('vk_token'))
  const [username, setUsername] = useState(() => sessionStorage.getItem('vk_username') || 'Adventurer')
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
  const [theories, setTheories]       = useState<Theory[]>([])
  const [showTheory, setShowTheory]   = useState(false)
  const [theoryLoading, setTheoryLoading] = useState(false)
  const [showLevelUp, setShowLevelUp] = useState(false)
  const [avatar, setAvatar] = useState<string>(localStorage.getItem(AVATAR_KEY) || 'Icon1.png')
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)
  const [showWorldBrowser, setShowWorldBrowser] = useState(false)
  const [isWorldBoss, setIsWorldBoss] = useState(false)
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('vk_theme')
    return (saved && saved !== 'light') ? saved : 'dark'
  })

  useEffect(() => {
    document.body.className = theme === 'dark' ? '' : `theme-${theme}`
    localStorage.setItem('vk_theme', theme)
  }, [theme])

  // ─── Background Music ───────────────────────────────────────────────────────
  const bgMusicRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const audio = new Audio('/bg_music.mp3')
    audio.loop = true
    audio.volume = 0.25 // Clear background atmosphere, but not as loud as combat
    bgMusicRef.current = audio

    const startMusic = () => {
      audio.play()
        .then(() => {
          // Only remove listeners if playback actually started
          window.removeEventListener('click', startMusic, { capture: true })
          window.removeEventListener('keydown', startMusic, { capture: true })
          window.removeEventListener('touchstart', startMusic, { capture: true })
        })
        .catch(() => {
          // If failed (likely blocked), keep listeners for next interaction
        })
    }

    // Use capture: true to ensure we catch the interaction even if stopPropagation is called
    window.addEventListener('click', startMusic, { capture: true })
    window.addEventListener('keydown', startMusic, { capture: true })
    window.addEventListener('touchstart', startMusic, { capture: true })

    return () => {
      audio.pause()
      window.removeEventListener('click', startMusic, { capture: true })
      window.removeEventListener('keydown', startMusic, { capture: true })
      window.removeEventListener('touchstart', startMusic, { capture: true })
    }
  }, [])

  // Pause music during combat
  useEffect(() => {
    if (bgMusicRef.current) {
      if (fightQuest) {
        bgMusicRef.current.pause()
      } else {
        bgMusicRef.current.play().catch(() => {})
      }
    }
  }, [fightQuest])

  const [discoveredWorlds] = useState<World[]>([
    { id: 'fake-math', name: 'Mathematics', character_xp: 0, user_id: 'sys', description: 'Calculus, Algebra and more', tags: ['science'], created_at: '', updated_at: '' },
    { id: 'fake-cyber', name: 'Cybersecurity', character_xp: 0, user_id: 'sys', description: 'Hacking and defense', tags: ['tech'], created_at: '', updated_at: '' },
    { id: 'fake-history', name: 'Ancient History', character_xp: 0, user_id: 'sys', description: 'Greece and Rome', tags: ['humanities'], created_at: '', updated_at: '' },
    { id: 'fake-ai', name: 'Artificial Intelligence', character_xp: 0, user_id: 'sys', description: 'Neural networks', tags: ['tech'], created_at: '', updated_at: '' },
    { id: 'fake-literature', name: 'Literature', character_xp: 0, user_id: 'sys', description: 'Classic novels and poetry', tags: ['humanities'], created_at: '', updated_at: '' },
    { id: 'fake-biology', name: 'Biology', character_xp: 0, user_id: 'sys', description: 'Cellular life and ecosystems', tags: ['science'], created_at: '', updated_at: '' },
    { id: 'fake-physics', name: 'Physics', character_xp: 0, user_id: 'sys', description: 'Mechanics and quantum theory', tags: ['science'], created_at: '', updated_at: '' },
    { id: 'fake-geography', name: 'Geography', character_xp: 0, user_id: 'sys', description: 'Continents, oceans, and capitals', tags: ['humanities'], created_at: '', updated_at: '' },
    { id: 'fake-astronomy', name: 'Astronomy', character_xp: 0, user_id: 'sys', description: 'Stars, planets, and galaxies', tags: ['science'], created_at: '', updated_at: '' },
    { id: 'fake-music', name: 'Music Theory', character_xp: 0, user_id: 'sys', description: 'Chords, scales, and rhythm', tags: ['arts'], created_at: '', updated_at: '' },
  ])

  const prevWorldIdRef = useRef<string | null>(null)
  const prevLevelRef = useRef<number>(0)
  const { level, currentLevelXp, nextLevelXp } = world ? calculateLevel(world.character_xp) : { level: 1, currentLevelXp: 0, nextLevelXp: 100 }

  useEffect(() => {
    if (world) {
      const isSameWorld = prevWorldIdRef.current === world.id
      if (isSameWorld && prevLevelRef.current > 0 && level > prevLevelRef.current) {
        setShowLevelUp(true)
        setTimeout(() => setShowLevelUp(false), 4000)
      }
      prevLevelRef.current = level
      prevWorldIdRef.current = world.id
    }
  }, [level, world])

  // ── Stats ─────────────────────────────────────────────────────────────────
  const [stats, setStats] = useState<SessionStats>(loadStats)

  function recordRound(correct: boolean, quest: QuestWithTask, dungeon: DungeonWithContext, xp: number, hp: number, question?: string) {
    setStats(prev => {
      const wid = dungeon.worldId
      const emptyBasic = (): BasicStats => ({ totalAnswered: 0, totalCorrect: 0, totalWrong: 0, xpEarned: 0, hpLost: 0, questsCompleted: 0, history: [] })
      const wStats = prev.perWorld[wid] || emptyBasic()

      const newHistoryEntry: HistoryEntry = { questName: quest.name, dungeonName: dungeon.name, correct, timestamp: Date.now(), question }

      const nextWStats: BasicStats = {
        totalAnswered: wStats.totalAnswered + 1,
        totalCorrect: wStats.totalCorrect + (correct ? 1 : 0),
        totalWrong: wStats.totalWrong + (correct ? 0 : 1),
        xpEarned: wStats.xpEarned + xp,
        hpLost: wStats.hpLost + hp,
        questsCompleted: wStats.questsCompleted,
        history: [newHistoryEntry, ...wStats.history].slice(0, 100),
      }

      const next: SessionStats = {
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (correct ? 1 : 0),
        totalWrong: prev.totalWrong + (correct ? 0 : 1),
        xpEarned: prev.xpEarned + xp,
        hpLost: prev.hpLost + hp,
        questsCompleted: prev.questsCompleted,
        history: [newHistoryEntry, ...prev.history].slice(0, 100),
        perWorld: {
          ...prev.perWorld,
          [wid]: nextWStats,
        }
      }
      saveStats(next)
      return next
    })
  }

  function recordQuestComplete() {
    setStats(prev => {
      if (!selDungeon) return prev
      const wid = selDungeon.worldId
      const wStats = prev.perWorld[wid]
      if (!wStats) return prev

      const next: SessionStats = { 
        ...prev, 
        questsCompleted: prev.questsCompleted + 1,
        perWorld: {
          ...prev.perWorld,
          [wid]: {
            ...wStats,
            questsCompleted: wStats.questsCompleted + 1
          }
        }
      }
      saveStats(next)
      return next
    })
  }

  function joinWorld(w: World) {
    if (worlds.some(existing => existing.id === w.id)) return
    setWorlds(prev => [...prev, w])
    setShowWorldBrowser(false)
    loadWorld(w)
    setActiveTab('map')
  }

  // ── Load biomes + dungeons for a world ────────────────────────────────────
  const loadWorld = useCallback(async (w: World | null) => {
    setWorld(w)
    if (!w) {
      setDungeons([])
      setBiomes([])
      return
    }
    setSelDungeon(null)
    setQuests([])
    setBiomes([])
    setDungeons([])
    setGridMap(null)

    let bs: Biome[] = []
    try {
      bs = await fetchBiomes(w.id)
    } catch (e) {
      console.warn("World has no biomes or fetch failed:", e)
    }
    setBiomes(bs)
    
    const grid = await scanMapImage()
    setGridMap(grid)

    let groups: Dungeon[][] = []
    try {
      groups = await Promise.all(
        bs.map(b => fetchDungeons(w.id, b.id))
      )
    } catch (e) {
      console.warn("Failed to fetch dungeons:", e)
    }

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
      const coords = BIOME_COORDINATES[biomeIdx % 6] || [];
      
      group.forEach((d, i) => {
        // Try to use hardcoded coordinates first
        let mapX = 0;
        let mapY = 0;

        if (coords[i]) {
          mapX = coords[i].x;
          mapY = coords[i].y;
        } else {
          // Fallback to deterministic hash if we run out of hardcoded coords
          const hash = getStringHash(d.name + i);
          const t = bTiles[hash % bTiles.length];
          if (t) {
            mapX = t.x * 2 + 1;
            mapY = t.y * 2 + 1;
          }
        }
        
        if (mapX > 0) {
           placed.push({
             ...d,
             biome: bs[biomeIdx],
             worldId: w.id,
             mapX,
             mapY,
             regionIdx: biomeIdx % 6
           })
        }
      })
    })

    // Add World Boss dungeon
    placed.push({
      id: 'world-boss-dungeon',
      name: 'WORLD BOSS',
      biome_id: 'boss',
      description: 'The ultimate challenge awaits.',
      created_at: '',
      updated_at: '',
      biome: { id: 'boss', name: 'Boss Realm', world_id: w.id, description: '', created_at: '', updated_at: '' },
      worldId: w.id,
      mapX: 50, // Center of the map
      mapY: 50,
      regionIdx: 3 // Volcano-like (Red)
    })

    setDungeons(placed)
  }, [])

  // ── Bootstrap ─────────────────────────────────────────────────────────────
  useEffect(() => {
    async function boot() {
      try {
        const ws = await fetchWorlds()
        setWorlds(ws)
        if (ws.length > 0) {
          const calculus = ws.find(w => w.name.toLowerCase().includes('calculus')) || ws[0]
          await loadWorld(calculus)
        } else {
          // New user with no worlds — show world browser
          setShowWorldBrowser(true)
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setLoading(false)
      }
    }

    if (hasToken) {
      boot()
    }
  }, [loadWorld, hasToken])

  // ── Quests ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!selDungeon) { setQuests([]); return }
    
    if (selDungeon.id === 'world-boss-dungeon') {
      const bossQuest: QuestWithTask = {
        id: 'world-boss-quest',
        dungeon_id: 'world-boss-dungeon',
        name: 'World Boss',
        description: 'Defeat the ultimate boss!',
        difficulty: 5,
        enemies: 20,
        created_at: '',
        updated_at: ''
      }
      setQuests([bossQuest])
      setIsWorldBoss(true)
      return
    }

    setQuestsLoading(true)
    fetchQuests(selDungeon.worldId, selDungeon.biome.id, selDungeon.id)
      .then(qs => {
        setIsWorldBoss(false)
        const infiniteQuest: QuestWithTask = {
          id: `infinite-${selDungeon.id}`,
          dungeon_id: selDungeon.id,
          name: '∞ Infinite Mode',
          description: 'Test your endurance with endless random tasks from this dungeon. How long can you survive?',
          difficulty: 5,
          enemies: 999, // Special value for UI
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
        setQuests([infiniteQuest, ...qs.map(q => ({ ...q, task: undefined, taskLoading: false }))])
      })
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

  const handleOpenTheory = useCallback(async () => {
    if (!world) return
    setShowTheory(true)
    setTheoryLoading(true)
    try {
      const data = await fetchTheories(world.id)
      setTheories(data)
    } catch (e) {
      console.error(e)
    } finally {
      setTheoryLoading(false)
    }
  }, [world])

  if (!hasToken) {
    return (
      <AuthPage 
        onAuthSuccess={() => {
          setHasToken(true)
          setUsername(sessionStorage.getItem('vk_username') || 'Adventurer')
        }} 
      />
    )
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
    <div className="shell" style={{ flexDirection: 'column' }}>


      {/* Topbar spans full width now */}
      <header className="topbar">
        <div className="topbar__left">
          <span className="topbar__logo">⚔ MINDFORGE</span>
          <div className="topbar__sep" />
          {world && activeTab === 'map' && (
            <div className="topbar__world-info">
              <span className="topbar__world-name">{world.name}</span>
            </div>
          )}
          {activeTab === 'stats' && (
            <span className="topbar__world-name" style={{ color: 'var(--gold)', marginRight: '16px' }}>
              Statistics
            </span>
          )}

          <div className="theme-switcher">
            <button 
              className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => setTheme('dark')}
              title="Dark Theme"
            >🌑</button>
            <button 
              className={`theme-btn ${theme === 'terminal' ? 'active' : ''}`}
              onClick={() => setTheme('terminal')}
              title="Terminal Theme"
            >📟</button>
            <button 
              className={`theme-btn ${theme === 'cyberpunk' ? 'active' : ''}`}
              onClick={() => setTheme('cyberpunk')}
              title="Cyberpunk Theme"
            >🌌</button>
          </div>
        </div>

        <div className="topbar__right">

          <button 
            className={`topbar__stats-btn${activeTab === 'stats' ? ' active' : ''}`}
            onClick={() => setActiveTab(activeTab === 'stats' ? 'map' : 'stats')}
            title="Statistics"
          >
            <span className="stats-smiley">📈</span>
          </button>
          <div className="user-profile">
            <div className="user-profile__info">
              <span className="user-profile__name">{username}</span>
              {world && activeTab === 'map' && (
                <span className="user-profile__level">LVL {level} <span style={{ opacity: 0.7, fontSize: '10px' }}>({currentLevelXp} / {nextLevelXp} XP)</span></span>
              )}
            </div>
            <div className="user-profile__avatar" onClick={() => setShowAvatarPicker(true)}>
              <img 
                src={`/avatars/${avatar}`} 
                alt="Avatar" 
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
            <button 
              className="topbar__logout-btn" 
              onClick={() => {
                sessionStorage.removeItem('vk_token');
                sessionStorage.removeItem('vk_username');
                setHasToken(false);
              }}
              title="Logout"
            >
              🚪
            </button>
          </div>
        </div>
      </header>

      {/* Main body contains sidebar and content side-by-side */}
      <div className="main-body" style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        
        {/* ── Discord-style world sidebar ──────────────────────────────────── */}
        <WorldSidebar
          worlds={worlds}
          current={world}
          onSelect={loadWorld}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onOpenBrowser={() => setShowWorldBrowser(true)}
        />

        {/* ── Main column ─────────────────────────────────────────────────── */}
        <div className="main-col">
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
                  onOpenTheory={handleOpenTheory}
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
                worlds={worlds}
                selectedWorldId={world?.id || 'global'}
                onReset={() => {
                  resetStats()
                  setStats({ totalAnswered: 0, totalCorrect: 0, totalWrong: 0, xpEarned: 0, hpLost: 0, questsCompleted: 0, history: [], perWorld: {} })
                }}
              />
            )}
          </main>
        </div>
      </div>

      {error && <div className="error-banner">⚠ {error}</div>}

      {/* ── Fight overlay ─────────────────────────────────────────────────── */}
      {fightQuest && selDungeon && world && (
        <FightPage
          dungeon={selDungeon}
          quest={fightQuest}
          worldId={world.id}
          avatar={avatar}
          isWorldBoss={isWorldBoss}
          onClose={() => {
            setFightQuest(null)
            setIsWorldBoss(false)
            // Re-fetch world to get updated stats from server
            fetchWorlds().then(ws => {
              const updated = ws.find(w => w.id === world.id)
              if (updated) setWorld(updated)
            }).catch(() => {})
          }}
          onStatUpdate={(xp) => {
            setWorld(prev => prev ? { ...prev, character_xp: xp } : prev)
          }}
          onRoundResult={(correct: boolean, question: string) => {
            if (selDungeon && fightQuest) {
              // We don't have xp/hp delta here directly — track via state update
              recordRound(correct, fightQuest, selDungeon, correct ? 100 : 0, correct ? 0 : 10, question)
            }
          }}
          onVictory={recordQuestComplete}
        />
      )}

      {/* ── Theory Overlay (Scroll Style) ────────────────────────────────────── */}
      {showTheory && (
        <div className="theory-overlay" onClick={() => setShowTheory(false)}>
          <div className="theory-scroll" onClick={e => e.stopPropagation()}>
            <div className="scroll-roller scroll-roller--top" />
            
            <div className="scroll-paper">
              <button className="scroll-close" onClick={() => setShowTheory(false)}>✕</button>
              
              <header className="scroll-header">
                <h2 className="scroll-title">Ancient Knowledge</h2>
                <div className="scroll-divider" />
              </header>

              <div className="scroll-body">
                {theoryLoading ? (
                  <div className="scroll-loading">Unrolling scrolls...</div>
                ) : theories.length === 0 ? (
                  <div className="scroll-empty">This world's secrets are yet to be discovered.</div>
                ) : (
                  <div className="scroll-list">
                    {theories.map(t => (
                      <article key={t.id} className="scroll-item">
                        <h3 className="scroll-item__title">{t.name}</h3>
                        <div className="scroll-item__text">{t.theory}</div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="scroll-roller scroll-roller--bottom" />
          </div>
        </div>
      )}

      {/* ── Level Up Overlay ──────────────────────────────────────────────── */}
      {showLevelUp && (
        <div className="level-up-overlay">
          <div className="level-up-banner">
            <h2 className="level-up-title">LEVEL UP!</h2>
            <p className="level-up-desc">You have reached Level {level}</p>
          </div>
        </div>
      )}
      {/* ── Avatar Picker ─────────────────────────────────────────────────── */}
      {showAvatarPicker && (
        <div className="theory-overlay" style={{ zIndex: 35000 }} onClick={() => setShowAvatarPicker(false)}>
          <div className="theory-scroll" style={{ maxWidth: '500px', height: '60vh' }} onClick={e => e.stopPropagation()}>
            <div className="scroll-roller scroll-roller--top" />
            <div className="scroll-paper">
              <button className="scroll-close" onClick={() => setShowAvatarPicker(false)}>✕</button>
              <header className="scroll-header">
                <h2 className="scroll-title">Select Avatar</h2>
                <div className="scroll-divider" />
              </header>
              <div className="avatar-grid">
                {Array.from({ length: 48 }, (_, i) => `Icon${i + 1}.png`).map(a => (
                  <div 
                    key={a}
                    className={`avatar-item${avatar === a ? ' active' : ''}`}
                    onClick={() => {
                      setAvatar(a)
                      localStorage.setItem(AVATAR_KEY, a)
                      setShowAvatarPicker(false)
                    }}
                  >
                    <img src={`/avatars/${a}`} alt={a} />
                  </div>
                ))}
              </div>
            </div>
            <div className="scroll-roller scroll-roller--bottom" />
          </div>
        </div>
      )}
      {/* ── World Browser Overlay ────────────────────────────────────────── */}
      {showWorldBrowser && (
        <div className="fight-accessory-modal-overlay" style={{ zIndex: 2000 }}>
          <div className="fight-accessory-modal" style={{ width: '800px', maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 className="fight-accessory-modal__title" style={{ margin: 0 }}>Discover Worlds</h2>
              <button className="fight-btn fight-btn--ember" onClick={() => setShowWorldBrowser(false)}>Close</button>
            </div>
            
            <div className="discover-list">
              {discoveredWorlds.filter(dw => !worlds.some(w => w.id === dw.id)).map((dw, i) => (
                <div key={dw.id} className="discover-row">
                  <div className="discover-row__left">
                    <div 
                      className="discover-row__icon" 
                      style={{ background: WORLD_COLORS[i % WORLD_COLORS.length] }}
                    >
                      {dw.name[0]}
                    </div>
                    <div className="discover-row__info">
                      <div className="discover-row__name">{dw.name}</div>
                      <div className="discover-row__desc">{dw.description}</div>
                    </div>
                  </div>
                  <button 
                    className="fight-btn fight-btn--gold" 
                    style={{ padding: '8px 24px' }}
                    onClick={() => joinWorld(dw)}
                  >
                    Join
                  </button>
                </div>
              ))}
              
              {discoveredWorlds.every(dw => worlds.some(w => w.id === dw.id)) && (
                <div style={{ textAlign: 'center', padding: '40px' }}>
                  <p style={{ color: 'var(--text-muted)', fontSize: '18px' }}>You have joined all available worlds!</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
