import type { Biome } from './api'
import type { DungeonWithContext, GridMap } from './App'

const BIOME_COLORS = [
  '#2e5c3a', // 0: Forest (deep green)
  '#d1a654', // 1: Desert (sand)
  '#e0f0f5', // 2: Ice (white/blue)
  '#2b2b2b', // 3: Volcano (dark basalt)
  '#193b21', // 4: Jungle (very dark green)
  '#452859', // 5: Magic (purple)
];

const DECOR_SYMBOLS = [
  ['#tree', '#tree', '#mountain'],       // 0: Forest
  ['#dune', '#dune', '#dune'],           // 1: Desert
  ['#mountain', '#mountain', '#mountain'],// 2: Ice
  ['#mountain', '#mountain', '#dune'],   // 3: Volcano
  ['#tree', '#tree', '#tree'],           // 4: Jungle
  ['#tree', '#mountain', '#dune']        // 5: Magic
];

function getDungeonImageUrl(name: string, regionIdx: number): string {
  // Map region index (0-5) to texture sets
  const styles = ['Brown_ruins', 'Sand_ruins', 'Snow_ruins', 'Brown-gray_ruins', 'Blue-gray_ruins', 'White_ruins'];
  const style = styles[regionIdx % styles.length] || 'White_ruins';
  
  // Pick random variant 1-5 based on name hash
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const variant = (Math.abs(hash) % 5) + 1;
  return `/dungeons/${style}${variant}.png`;
}

interface Props {
  dungeons: DungeonWithContext[]
  biomes: Biome[]
  gridMap: GridMap | null
  selectedDungeon: DungeonWithContext | null
  onSelectDungeon: (d: DungeonWithContext | null) => void
}

export default function MapView({ dungeons, gridMap, selectedDungeon, onSelectDungeon }: Props) {
  if (!gridMap) return null;

  return (
    <div className="map-area" style={{ backgroundColor: '#1d2b53' }}> {/* Ocean color */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <defs>
          {/* Pixel Art Decor Symbols (10x10) */}
          <symbol id="tree" viewBox="0 0 10 10">
            <path d="M4,1 h2 v2 h2 v2 h2 v3 h-10 v-3 h2 v-2 h2 z" fill="#152b1a" />
            <rect x="4" y="8" width="2" height="2" fill="#3a2512" />
            {/* Highlights */}
            <path d="M5,2 h1 v2 h1 v2 h1 v1 h-3 z" fill="#3e8948" opacity="0.6" />
          </symbol>
          
          <symbol id="mountain" viewBox="0 0 10 10">
            <path d="M4,1 h2 v2 h2 v2 h2 v5 h-10 v-5 h2 v-2 h2 z" fill="#555" />
            {/* Snow cap */}
            <path d="M4,1 h2 v2 h2 v2 h-1 v-1 h-1 v1 h-2 v-1 h-1 v1 h-1 v-2 h2 z" fill="#fff" />
            <path d="M5,1 h1 v2 h1 v2 h-1 v1 h-2 v-1 h-1 v-1 h2 z" fill="#ddd" />
          </symbol>
          
          <symbol id="dune" viewBox="0 0 10 10">
            <path d="M1,6 h8 v2 h-8 z M3,7 h4 v1 h-4 z" fill="#000" opacity="0.2" />
          </symbol>
        </defs>
      </svg>

      <div className="map-canvas">
        {/* Pixel Art Tile Grid Layer */}
        <div style={{ position: 'absolute', top: '10%', bottom: '15%', left: '10%', right: '10%', imageRendering: 'pixelated' }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
            {gridMap.tiles.map((row, y) =>
              row.map((t, x) => {
                if (t.biomeIdx === -1) return null;
                const fill = BIOME_COLORS[t.biomeIdx % BIOME_COLORS.length];
                
                return (
                  <g key={`${x}-${y}`}>
                    {/* Ground Tile */}
                    <rect x={x * 2} y={y * 2} width={2.1} height={2.1} fill={fill} />
                    
                    {/* Decoration Overlay */}
                    {t.decor > 0 && (
                      <use 
                        href={DECOR_SYMBOLS[t.biomeIdx % DECOR_SYMBOLS.length][t.decor - 1]} 
                        x={x * 2} 
                        y={y * 2} 
                        width={2.2} 
                        height={2.2} 
                      />
                    )}
                  </g>
                );
              })
            )}
          </svg>
        </div>

        {/* Overlay layer for Pins */}
        <div style={{ position: 'absolute', top: '10%', bottom: '15%', left: '10%', right: '10%', pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }}>
            {dungeons.map(d => (
              <div
                key={d.id}
                className={`dungeon-pin${selectedDungeon?.id === d.id ? ' active' : ''}`}
                style={{ 
                  left: `${d.mapX}%`, 
                  top: `${d.mapY}%`,
                  width: '3.5%', // Slightly larger for retro pixels
                  height: '3.5%',
                  transform: 'translate(-50%, -50%)',
                  background: 'none',
                  boxShadow: 'none'
                }}
                onClick={() => onSelectDungeon(selectedDungeon?.id === d.id ? null : d)}
                title={d.name}
              >
                <img 
                  src={getDungeonImageUrl(d.name, d.regionIdx)} 
                  alt={d.name}
                  style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 2px 0px rgba(0,0,0,1))' }} 
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
