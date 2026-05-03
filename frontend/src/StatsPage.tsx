// src/StatsPage.tsx — Statistics tab

import { useState, useEffect } from 'react'
import type { SessionStats, HistoryEntry } from './types/index'
import { type World } from './api'
// katex css moved to index.css

interface Props {
  stats: SessionStats
  worlds: World[]
  selectedWorldId: string
  onReset: () => void
}

function StatCard({ icon, label, value, accent }: {
  icon: string
  label: string
  value: string | number
  accent?: 'gold' | 'green' | 'red' | 'blue'
}) {
  const accentClass = accent ? `stats-card--${accent}` : ''
  return (
    <div className={`stats-card ${accentClass}`}>
      <div className="stats-card__icon">{icon}</div>
      <div className="stats-card__val">{value}</div>
      <div className="stats-card__label">{label}</div>
    </div>
  )
}

function AccuracyRing({ correct, total }: { correct: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100)
  const color = pct >= 70 ? 'var(--gold)' : pct >= 40 ? '#3498db' : 'var(--ember)'
  
  const radius = 85 // Increased radius
  const circum = 2 * Math.PI * radius
  const offset = circum - (pct / 100) * circum

  return (
    <div className="stats-ring-wrap stats-ring-pulse" style={{ width: '220px', height: '220px', color }}>
      <svg width="220" height="220" viewBox="0 0 220 220" style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx="110" cy="110" r={radius}
          fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12"
        />
        <circle
          cx="110" cy="110" r={radius}
          fill="none" stroke="currentColor" strokeWidth="12"
          strokeDasharray={circum}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease-out' }}
        />
      </svg>
      <div className="stats-ring-label" style={{ position: 'absolute' }}>
        <span className="stats-ring-pct" style={{ color: '#fff', fontSize: '48px', fontWeight: 'bold', fontFamily: 'var(--font-retro)', textShadow: `0 0 30px ${color}` }}>{pct}%</span>
        <span className="stats-ring-sub" style={{ fontSize: '12px', color: 'var(--text-dim)', marginTop: '8px', letterSpacing: '4px' }}>ACCURACY</span>
      </div>
    </div>
  )
}

function HistoryRow({ entry, idx }: { entry: HistoryEntry; idx: number }) {
  const ago = formatAgo(entry.timestamp)
  return (
    <div className={`stats-history-row${entry.correct ? ' stats-history-row--correct' : ' stats-history-row--wrong'}`}>
      <span className="stats-history-idx">#{idx + 1}</span>
      <span className={`stats-history-icon`}>{entry.correct ? '✅' : '❌'}</span>
      <div className="stats-history-info">
        <span className="stats-history-quest">{entry.questName}</span>
        <span className="stats-history-dungeon">{entry.dungeonName}</span>
      </div>
      <span className="stats-history-ago">{ago}</span>
    </div>
  )
}

function formatAgo(ts: number): string {
  const diff = Date.now() - ts
  const s = Math.floor(diff / 1000)
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function StreakBar({ history }: { history: HistoryEntry[] }) {
  if (history.length === 0) return null

  let streak = 0
  for (const h of history) {
    if (h.correct) streak++
    else break
  }

  let best = 0
  let cur = 0
  for (const h of [...history].reverse()) {
    if (h.correct) { cur++; if (cur > best) best = cur }
    else cur = 0
  }

  return (
    <div className="stats-streak-row">
      <div className="stats-streak-item">
        <span className="stats-streak-icon">🔥</span>
        <span className="stats-streak-val">{streak}</span>
        <span className="stats-streak-label">Current streak</span>
      </div>
      <div className="stats-streak-sep" />
      <div className="stats-streak-item">
        <span className="stats-streak-icon">🏅</span>
        <span className="stats-streak-val">{best}</span>
        <span className="stats-streak-label">Best streak</span>
      </div>
    </div>
  )
}

function WorldPerformanceChart({ stats, worlds }: { stats: SessionStats; worlds: World[] }) {
  const data = worlds.map(w => {
    const ws = stats.perWorld?.[w.id] || { totalCorrect: 0, totalAnswered: 0, totalWrong: 0 }
    return {
      name: w.name,
      correct: ws.totalCorrect,
      wrong: ws.totalWrong || (ws.totalAnswered - ws.totalCorrect),
      total: ws.totalAnswered,
    }
  })

  const maxVal = Math.max(...data.map(d => d.total), 5)
  const chartHeight = 180 
  const barWidth = 70 
  const gap = 35

  return (
    <div className="stats-section stats-section--ornamental animate-slide-up animate-delay-1">
      <div className="stats-section-header">
        <h3 className="stats-section-title">SUBJECT PERFORMANCE</h3>
        <p className="stats-section-subtitle">CORRECT VS WRONG PER WORLD</p>
      </div>
      <div className="stats-chart-scroll">
        <svg width={Math.max(400, data.length * (barWidth + gap) + 40)} height={chartHeight + 100} viewBox={`0 0 ${Math.max(400, data.length * (barWidth + gap) + 40)} ${chartHeight + 100}`}>
          <defs>
            <linearGradient id="correctGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2ecc71" />
              <stop offset="100%" stopColor="#27ae60" />
            </linearGradient>
            <linearGradient id="wrongGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ff5a36" />
              <stop offset="100%" stopColor="#e25822" />
            </linearGradient>
          </defs>
          
          {[0, 0.25, 0.5, 0.75, 1].map(p => (
            <line key={p} x1="0" y1={chartHeight * (1 - p) + 60} x2="100%" y2={chartHeight * (1 - p) + 60} stroke="rgba(255,255,255,0.05)" strokeDasharray="4" />
          ))}

          {data.map((d, i) => {
            const correctH = (d.correct / maxVal) * chartHeight
            const wrongH = (d.wrong / maxVal) * chartHeight
            const x = i * (barWidth + gap) + 20
            return (
              <g key={i} transform={`translate(${x}, 60)`}>
                <rect x="0" y={chartHeight - correctH - wrongH} width={barWidth} height={wrongH} fill="url(#wrongGrad)" rx="2" />
                <rect x="0" y={chartHeight - correctH} width={barWidth} height={correctH} fill="url(#correctGrad)" rx="2" />
                <text x={barWidth / 2} y={chartHeight - correctH - wrongH - 12} textAnchor="middle" fontSize="12" fill="var(--text-muted)" fontWeight="bold">{d.total}</text>
                <text x={barWidth / 2} y={chartHeight + 30} textAnchor="middle" fontSize="11" fill="var(--gold)" fontFamily="var(--font-heading)" fontWeight="bold">{d.name.toUpperCase()}</text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

function PieChart({ stats, worlds }: { stats: SessionStats; worlds: World[] }) {
  const data = worlds.map(w => {
    const ws = stats.perWorld?.[w.id] || { totalAnswered: 0 }
    return { name: w.name, value: ws.totalAnswered }
  }).filter(d => d.value > 0)

  const total = data.reduce((acc, d) => acc + d.value, 0)
  if (total === 0) return null

  const COLORS = ['#d4af37', '#3498db', '#ff5a36', '#2ecc71', '#9b59b6', '#f1c40f']
  let cumulativePercent = 0

  function getCoordinatesForPercent(percent: number) {
    const x = Math.cos(2 * Math.PI * percent)
    const y = Math.sin(2 * Math.PI * percent)
    return [x, y]
  }

  return (
    <div className="stats-section stats-section--ornamental animate-slide-up animate-delay-2">
      <div className="stats-section-header">
        <h3 className="stats-section-title">SUBJECT DISTRIBUTION</h3>
        <p className="stats-section-subtitle">QUEST VOLUME BY WORLD</p>
      </div>
      <div className="stats-pie-wrap">
        <svg viewBox="-1.2 -1.2 2.4 2.4" className="stats-pie-svg">
          <defs>
            <filter id="pieShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="0.05" floodOpacity="0.5" />
            </filter>
          </defs>
          {data.length === 1 ? (
            <circle cx="0" cy="0" r="1" fill={COLORS[0]} stroke="rgba(0,0,0,0.3)" strokeWidth="0.01" filter="url(#pieShadow)" />
          ) : (
            data.map((d, i) => {
              const [startX, startY] = getCoordinatesForPercent(cumulativePercent)
              const percent = d.value / total
              cumulativePercent += percent
              const [endX, endY] = getCoordinatesForPercent(cumulativePercent)
              const largeArcFlag = percent > 0.5 ? 1 : 0
              const pathData = [
                `M ${startX} ${startY}`,
                `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
                `L 0 0`,
              ].join(' ')
              return <path key={i} d={pathData} fill={COLORS[i % COLORS.length]} stroke="rgba(0,0,0,0.3)" strokeWidth="0.01" filter="url(#pieShadow)" className="stats-pie-slice" />
            })
          )}
        </svg>
        <div className="stats-pie-legend">
          {data.map((d, i) => (
            <div key={i} className="stats-legend-item">
              <span className="stats-legend-dot" style={{ background: COLORS[i % COLORS.length] }} />
              <div className="stats-legend-info">
                <span className="stats-legend-label">{d.name.toUpperCase()}</span>
                <span className="stats-legend-val">{Math.round((d.value / total) * 100)}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ProgressLineChart({ history }: { history: HistoryEntry[] }) {
  if (history.length < 2) return null

  const xpData = [...history].reverse().slice(-10).reduce((acc: number[], h) => {
    const prev = acc.length > 0 ? acc[acc.length - 1] : 0
    acc.push(prev + (h.correct ? 100 : 0)) 
    return acc
  }, [])

  const accuracyData: number[] = []
  let correctCount = 0
  const historyRev = [...history].reverse().slice(-10)
  historyRev.forEach((h, i) => {
    if (h.correct) correctCount++
    accuracyData.push((correctCount / (i + 1)) * 100)
  })

  const maxXP = Math.max(...xpData, 100)
  const width = 400
  const height = 180
  
  const getX = (i: number) => xpData.length > 1 ? (i / (xpData.length - 1)) * width : width / 2
  
  const xpPoints = xpData.map((d, i) => `${getX(i)},${height - (d / maxXP) * height}`).join(' ')
  const accPoints = accuracyData.map((d, i) => `${getX(i)},${height - (d / 100) * height}`).join(' ')
  const areaPoints = `${xpPoints} ${width},${height} 0,${height}`

  return (
    <div className="stats-section stats-section--ornamental animate-slide-up animate-delay-3">
      <div className="stats-section-header">
        <h3 className="stats-section-title">PROGRESS OVER TIME</h3>
        <p className="stats-section-subtitle">XP GROWTH & ACCURACY TREND</p>
      </div>
      <div className="stats-line-chart">
        <svg width="100%" height={height + 60} viewBox={`-40 0 ${width + 60} ${height + 60}`}>
          <defs>
            <linearGradient id="xpAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="var(--gold)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="var(--gold)" stopOpacity="0" />
            </linearGradient>
          </defs>
          
          {[0, 0.5, 1].map(p => (
            <g key={p}>
              <line x1="0" y1={height * (1 - p) + 20} x2={width} y2={height * (1 - p) + 20} stroke="rgba(255,255,255,0.05)" />
              <text x="-10" y={height * (1 - p) + 24} textAnchor="end" fontSize="9" fill="var(--text-dim)">{Math.round(p * maxXP)}</text>
              <text x={width + 10} y={height * (1 - p) + 24} textAnchor="start" fontSize="9" fill="#3498db">{Math.round(p * 100)}%</text>
            </g>
          ))}

          <g transform="translate(0, 20)">
            <polygon points={areaPoints} fill="url(#xpAreaGrad)" />
            <polyline fill="none" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={xpPoints} style={{ filter: 'drop-shadow(0 0 4px var(--gold))' }} />
            <polyline fill="none" stroke="#3498db" strokeWidth="2" strokeDasharray="4" strokeLinecap="round" strokeLinejoin="round" points={accPoints} />
            {xpData.map((d, i) => (
              <circle key={i} cx={getX(i)} cy={height - (d / maxXP) * height} r="3" fill="var(--gold)" />
            ))}
          </g>

          {xpData.map((_, i) => (
            <text key={i} x={getX(i)} y={height + 45} textAnchor="middle" fontSize="9" fill="var(--text-dim)">#{i + 1}</text>
          ))}
        </svg>
      </div>
      <div className="stats-chart-legend">
        <div className="legend-item"><span className="dot gold" /> Cumulative XP</div>
        <div className="legend-item"><span className="dot blue dashed" /> Accuracy %</div>
      </div>
    </div>
  )
}

export default function StatsPage({ stats, worlds, selectedWorldId: propSelectedWorldId, onReset }: Props) {
  const [internalSelectedWorldId, setInternalSelectedWorldId] = useState<string>(propSelectedWorldId)

  useEffect(() => {
    setInternalSelectedWorldId(propSelectedWorldId)
  }, [propSelectedWorldId])

  const currentStats = internalSelectedWorldId === 'global' ? stats : (stats.perWorld?.[internalSelectedWorldId] || { totalAnswered: 0, totalCorrect: 0, totalWrong: 0, xpEarned: 0, hpLost: 0, questsCompleted: 0, history: [] })

  const isEmpty = currentStats.totalAnswered === 0

  return (
    <div className="stats-page">

      {/* ── Header ── */}
      <div className="stats-header">
        <div className="stats-header__left">
          <h2 className="stats-title">SYSTEM STATUS</h2>
          <p className="stats-subtitle">SESSION METRICS AND HISTORICAL DATA</p>
        </div>
        <button className="stats-reset-btn" onClick={onReset}>
          WIPE DATA
        </button>
      </div>

      {/* ── World Tabs ── */}
      <div className="stats-tabs">
        <button 
          className={`stats-tab ${internalSelectedWorldId === 'global' ? 'active' : ''}`}
          onClick={() => setInternalSelectedWorldId('global')}
        >
          Global
        </button>
        {worlds.map(w => (
          <button
            key={w.id}
            className={`stats-tab ${internalSelectedWorldId === w.id ? 'active' : ''}`}
            onClick={() => setInternalSelectedWorldId(w.id)}
          >
            {w.name}
          </button>
        ))}
      </div>

      {isEmpty ? (
        <div className="stats-empty">
          <div className="stats-empty__icon">⚔</div>
          <div className="stats-empty__title">NO DATA FOUND</div>
          <div className="stats-empty__sub">INITIATE COMBAT TO GENERATE METRICS</div>
        </div>
      ) : (
        <>
          {/* ── Top row: Main metrics ── */}
          <div className="stats-top-row animate-slide-up">
            <div className="stats-cards-grid">
              <StatCard 
                icon="📝" 
                label="TOTAL ANSWERED" 
                value={currentStats.totalAnswered} 
                accent="blue" 
              />
              <StatCard 
                icon="✅" 
                label="CORRECT" 
                value={currentStats.totalCorrect} 
                accent="green" 
              />
              <StatCard 
                icon="❌" 
                label="WRONG" 
                value={currentStats.totalWrong} 
                accent="red" 
              />
              <StatCard 
                icon="🏆" 
                label="QUESTS DONE" 
                value={currentStats.questsCompleted} 
                accent="gold" 
              />
            </div>
          </div>

          {/* ── Visual Charts Grid ── */}
          <div className="stats-charts-grid">
            <WorldPerformanceChart stats={stats} worlds={worlds} />
            <PieChart stats={stats} worlds={worlds} />
            <ProgressLineChart history={currentStats.history} />
            
            <div className="stats-accuracy-box stats-section animate-slide-up animate-delay-1">
              <div className="stats-section-header" style={{ marginBottom: '20px' }}>
                <h3 className="stats-section-title">MASTERY</h3>
                <p className="stats-section-subtitle">ACCURACY</p>
              </div>
              <AccuracyRing correct={currentStats.totalCorrect} total={currentStats.totalAnswered} />
            </div>
          </div>

          {/* ── XP / HP row ── */}
          <div className="stats-xp-row animate-slide-up animate-delay-2" style={{ background: '#251a10', border: '1px solid #3d2b1a', borderRadius: '8px', padding: '16px' }}>
            <div className="stats-xp-item">
              <span className="stats-xp-icon" style={{ fontSize: '18px' }}>⚔</span>
              <div>
                <div className="stats-xp-val" style={{ fontSize: '14px' }}>{currentStats.xpEarned.toLocaleString()} XP</div>
                <div className="stats-xp-label">Total XP earned</div>
              </div>
            </div>
            <div className="stats-xp-sep" />
            <div className="stats-xp-item">
              <span className="stats-xp-icon" style={{ color: 'var(--neon-red)', fontSize: '18px' }}>❤</span>
              <div>
                <div className="stats-xp-val" style={{ color: 'var(--neon-red)', fontSize: '14px' }}>{currentStats.hpLost} HP</div>
                <div className="stats-xp-label">Total HP lost</div>
              </div>
            </div>
            <div className="stats-xp-sep" />
            <StreakBar history={currentStats.history} />
          </div>

          {/* ── Recent history ── */}
          {currentStats.history.length > 0 && (
            <div className="stats-history-section animate-slide-up animate-delay-3">
              <div className="stats-history-title">RECENT ANSWERS</div>
              <div className="stats-history-list">
                {currentStats.history.slice(0, 5).map((h, i) => (
                  <HistoryRow key={i} entry={h} idx={i} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
