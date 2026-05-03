// src/StatsPage.tsx — Statistics tab

import { useState } from 'react'
import type { SessionStats, HistoryEntry } from './App'
import type { World } from './api'

interface Props {
  stats: SessionStats
  worlds: World[]
  onReset: () => void
}

function StatCard({ icon, label, value, sub, accent }: {
  icon: string
  label: string
  value: string | number
  sub?: string
  accent?: 'gold' | 'green' | 'red' | 'blue'
}) {
  const accentClass = accent ? `stats-card--${accent}` : ''
  return (
    <div className={`stats-card ${accentClass}`}>
      <div className="stats-card__icon">{icon}</div>
      <div className="stats-card__val">{value}</div>
      <div className="stats-card__label">{label}</div>
      {sub && <div className="stats-card__sub">{sub}</div>}
    </div>
  )
}

function AccuracyRing({ correct, total }: { correct: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((correct / total) * 100)
  const color = pct >= 70 ? 'var(--magic-blue)' : pct >= 40 ? 'var(--neon-yellow)' : 'var(--neon-red)'

  return (
    <div className="stats-ring-wrap">
      <div className="stats-ring-label">
        <span className="stats-ring-pct" style={{ color }}>{pct}%</span>
        <span className="stats-ring-sub">ACCURACY</span>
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

  // Calculate current streak (from most recent)
  let streak = 0
  for (const h of history) {
    if (h.correct) streak++
    else break
  }

  // Best streak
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
  const chartHeight = 180 // Increased height
  const barWidth = 70 // Increased width
  const gap = 35

  return (
    <div className="stats-section stats-section--ornamental animate-slide-up animate-delay-1">
      <div className="stats-section-header">
        <h3 className="stats-section-title">SUBJECT PERFORMANCE</h3>
        <p className="stats-section-subtitle">CORRECT VS WRONG PER WORLD</p>
      </div>
      <div className="stats-chart-scroll">
        <svg width={data.length * (barWidth + gap) + 40} height={chartHeight + 100} viewBox={`0 0 ${data.length * (barWidth + gap) + 40} ${chartHeight + 100}`}>
          <defs>
            <linearGradient id="correctGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2ecc71" />
              <stop offset="100%" stopColor="#27ae60" />
            </linearGradient>
            <linearGradient id="wrongGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#e74c3c" />
              <stop offset="100%" stopColor="#c0392b" />
            </linearGradient>
          </defs>
          
          {/* Grid lines - shifted lower to 60 */}
          {[0, 0.25, 0.5, 0.75, 1].map(p => (
            <line key={p} x1="0" y1={chartHeight * (1 - p) + 60} x2="100%" y2={chartHeight * (1 - p) + 60} stroke="rgba(255,255,255,0.05)" strokeDasharray="4" />
          ))}

          {data.map((d, i) => {
            const correctH = (d.correct / maxVal) * chartHeight
            const wrongH = (d.wrong / maxVal) * chartHeight
            const x = i * (barWidth + gap) + 20
            return (
              <g key={i} transform={`translate(${x}, 60)`}>
                {/* Wrong part */}
                <rect x="0" y={chartHeight - correctH - wrongH} width={barWidth} height={wrongH} fill="url(#wrongGrad)" rx="2" />
                {/* Correct part */}
                <rect x="0" y={chartHeight - correctH} width={barWidth} height={correctH} fill="url(#correctGrad)" rx="2" />
                
                {/* Value label */}
                <text x={barWidth / 2} y={chartHeight - correctH - wrongH - 12} textAnchor="middle" fontSize="12" fill="var(--text-muted)" fontWeight="bold">{d.total}</text>
                {/* Name label */}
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

  const COLORS = ['#e5c185', '#3498db', '#e74c3c', '#2ecc71', '#9b59b6', '#f1c40f']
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
          {data.map((d, i) => {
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
          })}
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

  // Calculate cumulative XP
  const xpData = [...history].reverse().slice(-10).reduce((acc: number[], h) => {
    const prev = acc.length > 0 ? acc[acc.length - 1] : 0
    acc.push(prev + (h.correct ? 50 : 0))
    return acc
  }, [])

  // Calculate rolling accuracy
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
  const xpPoints = xpData.map((d, i) => `${(i / (xpData.length - 1)) * width},${height - (d / maxXP) * height}`).join(' ')
  const accPoints = accuracyData.map((d, i) => `${(i / (accuracyData.length - 1)) * width},${height - (d / 100) * height}`).join(' ')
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
          
          {/* Y-axis labels */}
          {[0, 0.5, 1].map(p => (
            <g key={p}>
              <line x1="0" y1={height * (1 - p) + 20} x2={width} y2={height * (1 - p) + 20} stroke="rgba(255,255,255,0.05)" />
              <text x="-10" y={height * (1 - p) + 24} textAnchor="end" fontSize="9" fill="var(--text-dim)">{Math.round(p * maxXP)}</text>
              <text x={width + 10} y={height * (1 - p) + 24} textAnchor="start" fontSize="9" fill="var(--magic-blue)">{Math.round(p * 100)}%</text>
            </g>
          ))}

          <g transform="translate(0, 20)">
            {/* XP Area */}
            <polygon points={areaPoints} fill="url(#xpAreaGrad)" />
            
            {/* XP Line (Gold) */}
            <polyline fill="none" stroke="var(--gold)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={xpPoints} />
            
            {/* Accuracy Line (Blue) */}
            <polyline fill="none" stroke="var(--magic-blue)" strokeWidth="2" strokeDasharray="4" strokeLinecap="round" strokeLinejoin="round" points={accPoints} />

            {xpData.map((d, i) => (
              <circle key={i} cx={(i / (xpData.length - 1)) * width} cy={height - (d / maxXP) * height} r="3" fill="var(--gold)" />
            ))}
          </g>

          {/* X-axis labels */}
          {xpData.map((_, i) => (
            <text key={i} x={(i / (xpData.length - 1)) * width} y={height + 45} textAnchor="middle" fontSize="9" fill="var(--text-dim)">#{i + 1}</text>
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

export default function StatsPage({ stats, worlds, onReset }: Props) {
  const [selectedWorldId, setSelectedWorldId] = useState<string>('global')

  const currentStats = selectedWorldId === 'global' ? stats : (stats.perWorld?.[selectedWorldId] || { totalAnswered: 0, totalCorrect: 0, totalWrong: 0, xpEarned: 0, hpLost: 0, questsCompleted: 0, history: [] })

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
      <div className="stats-tabs" style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button 
          className={`stats-tab ${selectedWorldId === 'global' ? 'active' : ''}`}
          onClick={() => setSelectedWorldId('global')}
          style={{ padding: '8px 16px', background: selectedWorldId === 'global' ? 'var(--gold)' : 'var(--bg-panel)', color: selectedWorldId === 'global' ? '#000' : 'var(--gold)', border: '1px solid var(--gold)', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Global
        </button>
        {worlds.map(w => (
          <button
            key={w.id}
            className={`stats-tab ${selectedWorldId === w.id ? 'active' : ''}`}
            onClick={() => setSelectedWorldId(w.id)}
            style={{ padding: '8px 16px', background: selectedWorldId === w.id ? 'var(--gold)' : 'var(--bg-panel)', color: selectedWorldId === w.id ? '#000' : 'var(--gold)', border: '1px solid var(--gold)', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            {w.name}
          </button>
        ))}
      </div>

      {isEmpty ? (
        <div className="stats-empty">
          <div className="stats-empty__icon">?</div>
          <div className="stats-empty__title">NO DATA FOUND</div>
          <div className="stats-empty__sub">INITIATE COMBAT TO GENERATE METRICS</div>
        </div>
      ) : (
        <>
          {/* ── Top row: accuracy ring + key stats ── */}
          <div className="stats-top-row animate-slide-up">
            <div className="stats-cards-grid">
              <StatCard icon="📝" label="Total answered" value={currentStats.totalAnswered} accent="gold" />
              <StatCard icon="✅" label="Correct" value={currentStats.totalCorrect} accent="green" />
              <StatCard icon="❌" label="Wrong" value={currentStats.totalWrong} accent="red" />
              <StatCard icon="🏆" label="Quests done" value={currentStats.questsCompleted} accent="blue" />
            </div>
          </div>

          {/* ── Visual Charts ── */}
          <div className="stats-charts-grid">
            <WorldPerformanceChart stats={stats} worlds={worlds} />
            <PieChart stats={stats} worlds={worlds} />
            <ProgressLineChart history={currentStats.history} />
            
            <div className="stats-accuracy-box animate-slide-up animate-delay-1">
              <div className="stats-section-header">
                <h3 className="stats-section-title">MASTERY</h3>
                <p className="stats-section-subtitle">ACCURACY</p>
              </div>
              <AccuracyRing correct={currentStats.totalCorrect} total={currentStats.totalAnswered} />
            </div>
          </div>

          {/* ── XP / HP row ── */}
          <div className="stats-xp-row animate-slide-up animate-delay-2">
            <div className="stats-xp-item">
              <span className="stats-xp-icon">⚔</span>
              <div>
                <div className="stats-xp-val">{currentStats.xpEarned.toLocaleString()} XP</div>
                <div className="stats-xp-label">Total XP earned</div>
              </div>
            </div>
            <div className="stats-xp-sep" />
            <div className="stats-xp-item">
              <span className="stats-xp-icon" style={{ color: '#ff7755' }}>❤</span>
              <div>
                <div className="stats-xp-val" style={{ color: '#ff7755' }}>{currentStats.hpLost} HP</div>
                <div className="stats-xp-label">Total HP lost</div>
              </div>
            </div>
            <div className="stats-xp-sep" />
            <StreakBar history={currentStats.history} />
          </div>

          {/* ── Recent history ── */}
          {currentStats.history.length > 0 && (
            <div className="stats-history-section animate-slide-up animate-delay-3">
              <div className="stats-history-title">Recent answers</div>
              <div className="stats-history-list">
                {currentStats.history.slice(0, 20).map((h, i) => (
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
