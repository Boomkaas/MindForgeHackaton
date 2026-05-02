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
  const color = pct >= 70 ? 'var(--neon-green)' : pct >= 40 ? 'var(--neon-yellow)' : 'var(--neon-red)'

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
          <div className="stats-top-row">
            <div className="stats-ring-card">
              <AccuracyRing correct={currentStats.totalCorrect} total={currentStats.totalAnswered} />
            </div>

            <div className="stats-cards-grid">
              <StatCard icon="📝" label="Total answered" value={currentStats.totalAnswered} accent="gold" />
              <StatCard icon="✅" label="Correct" value={currentStats.totalCorrect} accent="green"
                sub={`${currentStats.totalAnswered > 0 ? Math.round(currentStats.totalCorrect / currentStats.totalAnswered * 100) : 0}%`} />
              <StatCard icon="❌" label="Wrong" value={currentStats.totalWrong} accent="red"
                sub={`${currentStats.totalAnswered > 0 ? Math.round(currentStats.totalWrong / currentStats.totalAnswered * 100) : 0}%`} />
              <StatCard icon="🏆" label="Quests done" value={currentStats.questsCompleted} accent="blue" />
            </div>
          </div>

          {/* ── XP / HP row ── */}
          <div className="stats-xp-row">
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

          {/* ── Mini bar chart: correct vs wrong ── */}
          {currentStats.totalAnswered > 0 && (
            <div className="stats-bar-section">
              <div className="stats-bar-label">
                <span style={{ color: '#50c878' }}>■ Correct</span>
                <span style={{ color: '#ff5a1f' }}>■ Wrong</span>
              </div>
              <div className="stats-bar-track">
                <div
                  className="stats-bar-fill stats-bar-fill--correct"
                  style={{ width: `${(currentStats.totalCorrect / currentStats.totalAnswered) * 100}%` }}
                />
                <div
                  className="stats-bar-fill stats-bar-fill--wrong"
                  style={{ width: `${(currentStats.totalWrong / currentStats.totalAnswered) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* ── Recent history ── */}
          {currentStats.history.length > 0 && (
            <div className="stats-history-section">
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
