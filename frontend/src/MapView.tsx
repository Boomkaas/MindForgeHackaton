// src/MapView.tsx — Parchment-style dungeon map

import type { Biome } from './api'
import type { DungeonWithContext } from './App'

// Dungeon icons based on name keywords
function dungeonIcon(name: string): string {
  const n = name.toLowerCase()
  if (n.includes('root') || n.includes('labyrinth')) return '🌿'
  if (n.includes('glade') || n.includes('moon'))     return '🌙'
  if (n.includes('ember') || n.includes('fire') || n.includes('catacombs')) return '🔥'
  if (n.includes('server') || n.includes('farm'))    return '💾'
  if (n.includes('crypt') || n.includes('tomb'))     return '💀'
  if (n.includes('keep') || n.includes('fort'))      return '🏰'
  return '⚔️'
}

// Biome terrain definitions
const BIOME_TERRAIN: Record<string, {
  cls: string; x: number; y: number; w: number; h: number; label: string; lx: number; ly: number
}> = {
  'The Whispering Woods': {
    cls: 'terrain-forest',  x: 8,  y: 20, w: 45, h: 60, label: 'The Whispering Woods', lx: 10, ly: 22,
  },
  'Scorched Badlands': {
    cls: 'terrain-badlands', x: 40, y: 48, w: 40, h: 45, label: 'Scorched Badlands',    lx: 42, ly: 50,
  },
  'District Zero': {
    cls: 'terrain-cyber',   x: 58, y: 8,  w: 38, h: 45, label: 'District Zero',         lx: 60, ly: 10,
  },
}

interface Props {
  dungeons: DungeonWithContext[]
  biomes: Biome[]
  selectedDungeon: DungeonWithContext | null
  onSelectDungeon: (d: DungeonWithContext | null) => void
}

export default function MapView({ dungeons, biomes, selectedDungeon, onSelectDungeon }: Props) {
  return (
    <div className="map-area">
      <div className="map-canvas">
        {/* ── Terrain zones ──────────────────────────────────────────────── */}
        {biomes.map(b => {
          const t = BIOME_TERRAIN[b.name]
          if (!t) return null
          return (
            <div key={b.id}>
              <div
                className={`terrain-zone ${t.cls}`}
                style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${t.w}%`, height: `${t.h}%` }}
              />
              <div
                className="terrain-label"
                style={{ left: `${t.lx}%`, top: `${t.ly}%` }}
              >
                {t.label}
              </div>
            </div>
          )
        })}

        {/* ── Dungeon pins ───────────────────────────────────────────────── */}
        {dungeons.map(d => (
          <div
            key={d.id}
            className={`dungeon-pin${selectedDungeon?.id === d.id ? ' active' : ''}`}
            style={{ left: `${d.mapX}%`, top: `${d.mapY}%` }}
            onClick={() => onSelectDungeon(selectedDungeon?.id === d.id ? null : d)}
            title={d.name}
          >
            <div className="dungeon-pin__label">{d.name}</div>
            <div className="dungeon-pin__icon">{dungeonIcon(d.name)}</div>
            <div className="dungeon-pin__biome">{d.biome.name}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
