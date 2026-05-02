// src/MapView.tsx — Parchment-style dungeon map

import type { Biome } from './api'
import type { DungeonWithContext, BiomeLayout } from './App'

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

interface Props {
  dungeons: DungeonWithContext[]
  biomes: Biome[]
  biomeLayouts: Record<string, BiomeLayout>
  selectedDungeon: DungeonWithContext | null
  onSelectDungeon: (d: DungeonWithContext | null) => void
}

export default function MapView({ dungeons, biomes, biomeLayouts, selectedDungeon, onSelectDungeon }: Props) {
  return (
    <div className="map-area">
      <div className="map-canvas">
        {/* ── Terrain zones ──────────────────────────────────────────────── */}
        {biomes.map((b, i) => {
          const t = biomeLayouts[b.id]
          if (!t) return null
          
          const classes = ['terrain-forest', 'terrain-badlands', 'terrain-cyber']
          const cls = classes[i % classes.length]

          return (
            <div key={b.id}>
              <div
                className={`terrain-zone ${cls}`}
                style={{ left: `${t.x}%`, top: `${t.y}%`, width: `${t.w}%`, height: `${t.h}%`, borderRadius: '16px', border: '2px dashed rgba(255,255,255,0.1)' }}
              />
              <div
                className="terrain-label"
                style={{ left: `${t.x + 2}%`, top: `${t.y + 2}%`, transform: 'none', background: 'rgba(0,0,0,0.6)', padding: '2px 8px', borderRadius: '4px' }}
              >
                {b.name}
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
