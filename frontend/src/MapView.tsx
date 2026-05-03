import React from 'react'
import type { Biome } from './api'
import type { DungeonWithContext, GridMap } from './types/index'

const RUIN_VARIANTS = [
  'Brown_ruins',
  'Sand_ruins',
  'Snow_ruins',
  'Brown-gray_ruins',
  'Blue-gray_ruins',
  'White_ruins'
]

const GLOW_COLORS: Record<number, string> = {
  0: 'rgba(34, 197, 94, 0.8)',  // Forest: Green
  1: 'rgba(234, 179, 8, 0.8)',   // Desert: Gold
  2: 'rgba(6, 182, 212, 0.8)',   // Ice: Cyan
  3: 'rgba(239, 68, 68, 0.8)',   // Volcano: Red
  4: 'rgba(132, 204, 22, 0.8)',  // Plains: Lime
  5: 'rgba(168, 85, 247, 0.8)'   // Islands: Purple
}

function getDungeonImageUrl(name: string, regionIdx: number): string {
  const style = RUIN_VARIANTS[regionIdx % RUIN_VARIANTS.length] || 'White_ruins'
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  const variant = (Math.abs(hash) % 5) + 1
  return `/dungeons/${style}${variant}.png`
}

interface Props {
  dungeons: DungeonWithContext[]
  biomes: Biome[]
  gridMap: GridMap | null
  selectedDungeon: DungeonWithContext | null
  onSelectDungeon: (d: DungeonWithContext | null) => void
  onOpenTheory: () => void
}

export default function MapView({ dungeons, gridMap, selectedDungeon, onSelectDungeon, onOpenTheory }: Props) {
  if (!gridMap) return null

  return (
    /*
     * .map-area  — static viewport, overflow:hidden so the panning world
     *              never spills into the sidebar or topbar.
     */
    <div className="map-area">
      <div className="map-canvas">
        {/*
         * .map-world — the single animated layer.
         * BOTH the map image AND the dungeon pins live here.
         * They travel as one unified camera, exactly like a real camera pan.
         * The CSS @keyframes cinematic-pan drives the transform: the element
         * is kept slightly oversized (base scale inside the keyframe) so the
         * frame border is never exposed at any point in the cycle.
         */}
        <div className="map-world">

          {/* Theory Citadel */}
          <div 
            className="dungeon-pin theory-citadel-pin"
            style={{
              position: 'absolute',
              left: '12%',
              top: '80%',
              width: '100px',
              transform: 'translate(-50%, -50%)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              cursor: 'pointer',
              zIndex: 30,
              pointerEvents: 'auto'
            }}
            onClick={(e) => {
              e.stopPropagation()
              onOpenTheory()
            }}
          >
            <div
              className="dungeon-pin__icon"
              style={{
                width: '80px',
                height: '80px',
                backgroundImage: `url(/dungeons/White_ruins5.png)`,
                backgroundSize: 'contain',
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center',
                filter: `drop-shadow(0 0 10px #fff) drop-shadow(0 0 25px rgba(255,255,255,0.8))`,
                transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
              }}
            />
            <div 
              className="dungeon-pin__label"
              style={{ 
                color: '#fff',
                borderColor: 'rgba(255,255,255,0.5)',
                whiteSpace: 'nowrap',
                marginTop: '4px'
              }}
            >
              CITADEL OF KNOWLEDGE
            </div>
          </div>

          {/* ── Map terrain image ─────────────────────────────────────────── */}
          <div style={{
            position: 'absolute',
            inset: 0,
            border: '4px double #c9a84c',
            borderRadius: '4px',
            overflow: 'hidden',
          }}>
            <img
              src="/map.png"
              alt="World Map"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'fill',
                imageRendering: 'pixelated',
                display: 'block',
              }}
            />
          </div>

          {/* ── Dungeon pins (same animated layer as the map) ─────────────── */}
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }}>
              {dungeons.map(d => {
                const isSelected = selectedDungeon?.id === d.id
                return (
                  <div
                    key={d.id}
                    className={`dungeon-pin${isSelected ? ' active' : ''}`}
                    style={{
                      left: `${d.mapX}%`,
                      top:  `${d.mapY}%`,
                      width: '64px',
                      transform: 'translate(-50%, -50%)',
                      zIndex: isSelected ? 10 : 1,
                    }}
                    onClick={() => onSelectDungeon(isSelected ? null : d)}
                    title={d.name}
                  >
                    <div
                      className="dungeon-pin__icon"
                      style={{
                        width: d.id === 'world-boss-dungeon' ? '80px' : '64px',
                        height: d.id === 'world-boss-dungeon' ? '80px' : '64px',
                        backgroundImage: d.id === 'world-boss-dungeon' 
                          ? `url(/bosses/world-boss.png)` 
                          : `url(${getDungeonImageUrl(d.name, d.regionIdx)})`,
                        backgroundSize: 'contain',
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'center',
                        filter: d.id === 'world-boss-dungeon'
                          ? `drop-shadow(0 0 15px var(--red)) drop-shadow(0 0 30px rgba(255,0,0,0.4))`
                          : `drop-shadow(0 0 10px ${GLOW_COLORS[d.regionIdx % 6] || 'white'})`,
                        transition: 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                        transform: isSelected ? 'scale(1.3) translateY(-10px)' : 'scale(1)',
                        imageRendering: 'pixelated'
                      }}
                    />
                    <div 
                      className="dungeon-pin__label"
                      style={{ 
                        color: GLOW_COLORS[d.regionIdx % 6] || 'var(--gold-bright)',
                        borderColor: GLOW_COLORS[d.regionIdx % 6] || 'var(--gold-dim)'
                      } as React.CSSProperties}
                    >
                      {d.name}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

        </div>{/* end .map-world */}
      </div>
    </div>
  )
}
