// src/QuestPanel.tsx — Right-side quest list with expandable task drawer

import { useState } from 'react'
import type { DungeonWithContext, QuestWithTask } from './App'

interface Props {
  dungeon: DungeonWithContext | null
  quests: QuestWithTask[]
  loading: boolean
  onQuestClick: (q: QuestWithTask) => void
}

function Stars({ n }: { n: number }) {
  return (
    <span className="quest-stars">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < n ? '' : 'empty'}>
          {i < n ? '★' : '☆'}
        </span>
      ))}
    </span>
  )
}

export default function QuestPanel({ dungeon, quests, loading, onQuestClick }: Props) {
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null)

  // Reset expanded when dungeon changes
  if (!dungeon) {
    return (
      <aside className="quest-panel empty">
        <div className="quest-panel__empty">
          <div className="quest-panel__empty-icon">🗺️</div>
          <div className="quest-panel__empty-text">Select a dungeon<br />to view its quests</div>
        </div>
      </aside>
    )
  }

  return (
    <aside className="quest-panel">
      {/* Header */}
      <div className="quest-panel__header">
        <div className="quest-panel__title">{dungeon.name}</div>
        <div className="quest-panel__sub">
          {dungeon.biome.name} · {quests.length} quest{quests.length !== 1 ? 's' : ''}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.5 }}>
          {dungeon.description}
        </div>
      </div>

      {/* Body */}
      <div className="quest-panel__body">
        {loading && (
          <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-dim)', fontSize: 12 }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>⚔️</div>
            Loading quests…
          </div>
        )}

        {!loading && quests.length === 0 && (
          <div className="quest-panel__empty" style={{ height: 'auto', padding: '40px 16px' }}>
            <div className="quest-panel__empty-icon">📜</div>
            <div className="quest-panel__empty-text">No quests found</div>
          </div>
        )}

        {!loading && quests.map(q => {
          const isExpanded = expandedQuestId === q.id

          function toggle() {
            if (!isExpanded) {
              setExpandedQuestId(q.id)
              onQuestClick(q) // triggers task load
            } else {
              setExpandedQuestId(null)
            }
          }

          return (
            <div key={q.id}>
              <div
                className={`quest-card${isExpanded ? ' selected' : ''}`}
                onClick={toggle}
              >
                <div className="quest-card__name">{q.name}</div>
                <div className="quest-card__desc">{q.description}</div>
                <div className="quest-meta">
                  <Stars n={q.difficulty} />
                  {q.enemies > 0 && (
                    <span className="quest-badge">
                      💀 {q.enemies} {q.enemies === 1 ? 'enemy' : 'enemies'}
                    </span>
                  )}
                  {q.enemies === 0 && (
                    <span className="quest-badge" style={{ borderColor: 'rgba(80,200,120,.2)', color: '#60d080', background: 'rgba(80,200,120,.08)' }}>
                      🧠 No combat
                    </span>
                  )}
                </div>
              </div>

              {/* Inline task drawer */}
              <div className={`task-drawer${isExpanded ? ' open' : ''}`}>
                {q.taskLoading && (
                  <div style={{ color: 'var(--text-dim)', fontSize: 11 }}>Loading task…</div>
                )}
                {!q.taskLoading && q.task === null && (
                  <div style={{ color: 'var(--text-dim)', fontSize: 11 }}>No tasks available for this quest.</div>
                )}
                {!q.taskLoading && q.task && (
                  <>
                    <div className="task-drawer__label">⚡ Random Challenge</div>
                    <div className="task-drawer__question">{q.task.question}</div>
                    <div className="task-options">
                      {q.task.options.map((opt, i) => (
                        <div key={i} className="task-option">{opt}</div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </aside>
  )
}
