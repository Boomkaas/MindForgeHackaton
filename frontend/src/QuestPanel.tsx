// src/QuestPanel.tsx — Right-side quest list with expandable task drawer

import { useState } from 'react'
import type { DungeonWithContext, QuestWithTask } from './App'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

interface Props {
  dungeon: DungeonWithContext | null
  quests: QuestWithTask[]
  loading: boolean
  onQuestClick: (q: QuestWithTask) => void
  onFightQuest: (q: QuestWithTask) => void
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

export default function QuestPanel({ dungeon, quests, loading, onQuestClick, onFightQuest }: Props) {
  const [expandedQuestId, setExpandedQuestId] = useState<string | null>(null)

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
        {/* ── LaTeX-rendered dungeon description ── */}
        <div className="quest-panel__desc-md">
          <ReactMarkdown
            remarkPlugins={[remarkMath]}
            rehypePlugins={[rehypeKatex]}
            components={{
              p: ({ node: _node, ...props }) => <span className="quest-panel__desc-para" {...props} />,
            }}
          >
            {dungeon.description}
          </ReactMarkdown>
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
              onQuestClick(q)
            } else {
              setExpandedQuestId(null)
            }
          }

          return (
            <div key={q.id}>
              <div
                className={`quest-card${isExpanded ? ' selected' : ''}${q.enemies === 999 ? ' quest-card--infinite' : ''}`}
                onClick={toggle}
              >
                <div className="quest-card__name">{q.name}</div>

                {/* ── LaTeX-rendered quest description ── */}
                <div className="quest-card__desc quest-card__desc--md">
                  <ReactMarkdown
                    remarkPlugins={[remarkMath]}
                    rehypePlugins={[rehypeKatex]}
                    components={{
                      p: ({ node: _node, ...props }) => <span {...props} />,
                    }}
                  >
                    {q.description}
                  </ReactMarkdown>
                </div>

                <div className="quest-meta">
                  <Stars n={q.difficulty} />
                  {q.enemies === 999 && (
                    <span className="quest-badge quest-badge--infinite">
                      ∞ Infinite Mode
                    </span>
                  )}
                  {q.enemies > 0 && q.enemies !== 999 && (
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

                {/* Fight button */}
                <button
                  className="quest-fight-btn"
                  onClick={e => { e.stopPropagation(); onFightQuest(q) }}
                  id={`fight-btn-${q.id}`}
                  title="Enter combat for this quest"
                >
                  ⚔ Fight!
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </aside>
  )
}
