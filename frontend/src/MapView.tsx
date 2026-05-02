
import type { Biome } from './api'
import type { DungeonWithContext, GridMap } from './App'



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
      <div className="map-canvas" style={{ position: 'relative', width: '100%', height: '100%' }}>
        {/* The actual scanned map image as background */}
        <div style={{ position: 'absolute', top: '10%', bottom: '15%', left: '10%', right: '10%' }}>
          <img 
            src="/map.png" 
            alt="World Map" 
            style={{ width: '100%', height: '100%', objectFit: 'fill', imageRendering: 'pixelated' }} 
          />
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
                  width: '7%', 
                  height: '7%',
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
