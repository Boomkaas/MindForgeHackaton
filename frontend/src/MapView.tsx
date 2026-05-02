// src/MapView.tsx — Parchment-style dungeon map

import type { Biome } from './api'
import type { DungeonWithContext, BiomeLayout } from './App'

// Dungeon icons based on name hash to give variety
function dungeonIcon(name: string): string {
  const icons = ['🏰', '🏛️', '⛩️', '🏯', '🕍', '🕳️', '🕸️', '💀', '🏚️', '🛖', '⛺', '⛓️', '🚪']
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return icons[Math.abs(hash) % icons.length]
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
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <filter id="handdrawn" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" result="displaced" />
          <feDropShadow dx="0" dy="12" stdDeviation="10" floodColor="#000" floodOpacity="0.5" />
        </filter>
      </svg>

      <div className="map-canvas">
        {/* Base continent layer with distortion */}
        <div style={{ position: 'absolute', top: '10%', bottom: '15%', left: '10%', right: '10%', filter: 'url(#handdrawn)' }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
            <g stroke="rgba(0,0,0,0.8)" strokeWidth="0.8" strokeLinejoin="round">
              {biomes.map((b, i) => {
                const t = biomeLayouts[b.id]
                if (!t) return null
                const colors = ['#5c8b52', '#e0ac4a', '#b0c4de', '#8e4a3b', '#3b5f30', '#7b68ee']
                const fill = colors[i % colors.length]
                return (
                  <polygon key={b.id} points={t.poly} fill={fill} />
                )
              })}
            </g>
          </svg>
        </div>

        {/* Overlay layer for labels and pins (NOT distorted) */}
        <div style={{ position: 'absolute', top: '10%', bottom: '15%', left: '10%', right: '10%', pointerEvents: 'none' }}>
          {biomes.map((b) => {
            const t = biomeLayouts[b.id]
            if (!t) return null
            return (
              <div
                key={`label-${b.id}`}
                className="terrain-label"
                style={{ left: `${t.x + t.w/2}%`, top: `${t.y + t.h/2}%`, transform: 'translate(-50%, -50%)', color: 'rgba(255,255,255,0.9)', textShadow: '0 2px 4px rgba(0,0,0,0.8), 0 0 10px rgba(0,0,0,1)', fontSize: '18px', fontWeight: 'bold' }}
              >
                {b.name}
              </div>
            )
          })}

          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }}>
            {dungeons.map(d => (
              <div
                key={d.id}
                className={`dungeon-pin${selectedDungeon?.id === d.id ? ' active' : ''}`}
                style={{ left: `${d.mapX}%`, top: `${d.mapY}%` }}
                onClick={() => onSelectDungeon(selectedDungeon?.id === d.id ? null : d)}
                title={d.name}
              >
                <div className="dungeon-pin__icon">{dungeonIcon(d.name)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
