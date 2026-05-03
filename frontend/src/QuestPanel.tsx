// src/QuestPanel.tsx — Right-side quest list with expandable task drawer

import React, { useState } from 'react'
import type { DungeonWithContext, QuestWithTask } from './types/index'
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

  const infiniteQuest = quests.find(q => q.enemies === 999)
  const normalQuests = quests.filter(q => q.enemies !== 999)

  return (
    <aside className="quest-panel">
      {/* Header */}
      <div 
        className="quest-panel__header"
        style={{ 
          '--biome-glow': `var(--biome-${dungeon.regionIdx % 6})`,
          '--biome-color': `var(--biome-${dungeon.regionIdx % 6})`,
          '--biome-bg': `rgba(var(--biome-${dungeon.regionIdx % 6}-rgb, 0, 0, 0), 0.15)`
        } as React.CSSProperties}
      >
        <div className="quest-panel__biome-badge" style={{ borderColor: `var(--biome-${dungeon.regionIdx % 6})`, color: `var(--biome-${dungeon.regionIdx % 6})` }}>
          {dungeon.biome.name}
        </div>
        
        <div className="quest-panel__title">{dungeon.name}</div>
        
        <div className="quest-panel__header-meta">
          <div className="quest-panel__sub">
            {normalQuests.length} quest{normalQuests.length !== 1 ? 's' : ''} available
          </div>
        </div>

        <div className="quest-panel__header-divider" />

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

        {!loading && infiniteQuest && (
          <div style={{ marginBottom: '16px' }}>
            <button 
              className="quest-infinite-btn"
              onClick={() => onFightQuest(infiniteQuest)}
              id={`fight-btn-${infiniteQuest.id}`}
            >
              <span className="quest-infinite-btn__icon">∞</span>
              <div className="quest-infinite-btn__content">
                <span className="quest-infinite-btn__title">Infinite Challenge</span>
                <span className="quest-infinite-btn__desc">Dreadful Descent</span>
              </div>
            </button>
          </div>
        )}

        {!loading && normalQuests.length === 0 && (
          <div className="quest-panel__empty" style={{ height: 'auto', padding: '40px 16px' }}>
            <div className="quest-panel__empty-icon">📜</div>
            <div className="quest-panel__empty-text">No quests found</div>
          </div>
        )}

        {!loading && normalQuests.map(q => {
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
                className={`quest-card${isExpanded ? ' selected' : ''}`}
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
