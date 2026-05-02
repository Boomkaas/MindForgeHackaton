// src/StatsPage.tsx — Statistics tab

import type { SessionStats, HistoryEntry } from './App'

interface Props {
  stats: SessionStats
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
  const r = 44
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ

  const color = pct >= 70 ? '#50c878' : pct >= 40 ? '#c9a84c' : '#ff5a1f'

  return (
    <div className="stats-ring-wrap">
      <svg width="110" height="110" viewBox="0 0 110 110">
        {/* Track */}
        <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="10" />
        {/* Fill */}
        <circle
          cx="55" cy="55" r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 55 55)"
          style={{ transition: 'stroke-dasharray 1s ease', filter: `drop-shadow(0 0 6px ${color})` }}
        />
      </svg>
      <div className="stats-ring-label">
        <span className="stats-ring-pct" style={{ color }}>{pct}%</span>
        <span className="stats-ring-sub">accuracy</span>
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

export default function StatsPage({ stats, onReset }: Props) {
  const isEmpty = stats.totalAnswered === 0

  return (
    <div className="stats-page">

      {/* ── Header ── */}
      <div className="stats-header">
        <div className="stats-header__left">
          <h2 className="stats-title">📊 Your Progress</h2>
          <p className="stats-subtitle">Track your learning journey across all quests</p>
        </div>
        <button className="stats-reset-btn" onClick={onReset} title="Reset all statistics">
          🗑 Reset
        </button>
      </div>

      {isEmpty ? (
        <div className="stats-empty">
          <div className="stats-empty__icon">⚔️</div>
          <div className="stats-empty__title">No battles yet</div>
          <div className="stats-empty__sub">Complete some quests to see your statistics here.</div>
        </div>
      ) : (
        <>
          {/* ── Top row: accuracy ring + key stats ── */}
          <div className="stats-top-row">
            <div className="stats-ring-card">
              <AccuracyRing correct={stats.totalCorrect} total={stats.totalAnswered} />
            </div>

            <div className="stats-cards-grid">
              <StatCard icon="📝" label="Total answered" value={stats.totalAnswered} accent="gold" />
              <StatCard icon="✅" label="Correct" value={stats.totalCorrect} accent="green"
                sub={`${stats.totalAnswered > 0 ? Math.round(stats.totalCorrect / stats.totalAnswered * 100) : 0}%`} />
              <StatCard icon="❌" label="Wrong" value={stats.totalWrong} accent="red"
                sub={`${stats.totalAnswered > 0 ? Math.round(stats.totalWrong / stats.totalAnswered * 100) : 0}%`} />
              <StatCard icon="🏆" label="Quests done" value={stats.questsCompleted} accent="blue" />
            </div>
          </div>

          {/* ── XP / HP row ── */}
          <div className="stats-xp-row">
            <div className="stats-xp-item">
              <span className="stats-xp-icon">⚔</span>
              <div>
                <div className="stats-xp-val">{stats.xpEarned.toLocaleString()} XP</div>
                <div className="stats-xp-label">Total XP earned</div>
              </div>
            </div>
            <div className="stats-xp-sep" />
            <div className="stats-xp-item">
              <span className="stats-xp-icon" style={{ color: '#ff7755' }}>❤</span>
              <div>
                <div className="stats-xp-val" style={{ color: '#ff7755' }}>{stats.hpLost} HP</div>
                <div className="stats-xp-label">Total HP lost</div>
              </div>
            </div>
            <div className="stats-xp-sep" />
            <StreakBar history={stats.history} />
          </div>

          {/* ── Mini bar chart: correct vs wrong ── */}
          {stats.totalAnswered > 0 && (
            <div className="stats-bar-section">
              <div className="stats-bar-label">
                <span style={{ color: '#50c878' }}>■ Correct</span>
                <span style={{ color: '#ff5a1f' }}>■ Wrong</span>
              </div>
              <div className="stats-bar-track">
                <div
                  className="stats-bar-fill stats-bar-fill--correct"
                  style={{ width: `${(stats.totalCorrect / stats.totalAnswered) * 100}%` }}
                />
                <div
                  className="stats-bar-fill stats-bar-fill--wrong"
                  style={{ width: `${(stats.totalWrong / stats.totalAnswered) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* ── Recent history ── */}
          {stats.history.length > 0 && (
            <div className="stats-history-section">
              <div className="stats-history-title">Recent answers</div>
              <div className="stats-history-list">
                {stats.history.slice(0, 20).map((h, i) => (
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
