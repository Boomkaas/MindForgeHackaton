// src/FightPage.tsx — RPG combat screen

import { useState, useEffect, useCallback, useRef } from 'react'
import { fetchRandomTask, submitAnswer, type Task } from './api'
import type { DungeonWithContext, QuestWithTask } from './App'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

// ─── Enemy sprites by name keyword ───────────────────────────────────────────
function getMonsterUrl(idx: number): string {
  return `/monsters/Icon${idx}.png`
}


// ─── Stars component ──────────────────────────────────────────────────────────
function Stars({ n }: { n: number }) {
  return (
    <span className="fight-stars">
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={i < n ? 'lit' : 'dim'}>{i < n ? '★' : '☆'}</span>
      ))}
    </span>
  )
}

// ─── Health bar ───────────────────────────────────────────────────────────────
function HealthBar({ current, max, label, colorVar }: { current: number; max: number; label: string; colorVar: string }) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100))
  return (
    <div className="hpbar">
      <div className="hpbar__labels">
        <span className="hpbar__name">{label}</span>
        <span className="hpbar__val">{current.toFixed(1)} / {max}</span>
      </div>
      <div className="hpbar__track">
        <div
          className="hpbar__fill"
          style={{ width: `${pct}%`, background: `var(${colorVar})` }}
        />
      </div>
    </div>
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────
interface FightPageProps {
  dungeon:       DungeonWithContext
  quest:         QuestWithTask
  worldId:       string
  onClose:       () => void
  onStatUpdate:  (xp: number) => void
  onRoundResult?: (correct: boolean) => void
  onVictory?:    () => void
}

type Phase = 'loading' | 'question' | 'correct' | 'wrong' | 'victory' | 'defeat'

export default function FightPage({
  dungeon, quest, worldId,
  onClose, onStatUpdate, onRoundResult, onVictory,
}: FightPageProps) {
  const isInfinite = quest.id.startsWith('infinite-')
  const totalEnemies = isInfinite ? 0 : Math.max(1, quest.enemies)

  // ── state ──────────────────────────────────────────────────────────────────
  const [phase, setPhase]           = useState<Phase>('loading')
  const [task, setTask]             = useState<Task | null>(null)
  const [selected, setSelected]     = useState<string | null>(null)
  const [numericInput, setNumericInput] = useState<string>('')
  const [feedback, setFeedback]     = useState<string>('')
  const [xpGained, setXpGained]     = useState(0)
  const [hpLost, setHpLost]         = useState(0)
  const [enemiesLeft, setEnemiesLeft] = useState(totalEnemies)
  const [playerHp, setPlayerHp]     = useState(100)
  const [playerMaxHp]               = useState(100)
  const [playerXp, setPlayerXp]     = useState(0) // Internal XP tracking for the session
  const [playerShake, setPlayerShake] = useState(false)
  const [enemyShake, setEnemyShake] = useState(false)
  const [arenaShake, setArenaShake] = useState(false)
  const [enemyExplosion, setEnemyExplosion] = useState(false)
  const [playerExplosion, setPlayerExplosion] = useState(false)
  const [totalRounds, setTotalRounds] = useState(0)
  const [correctRounds, setCorrectRounds] = useState(0)
  const [monsterIdx, setMonsterIdx] = useState(1)
  const [playerAttacking, setPlayerAttacking] = useState(false)
  const [monsterAttacking, setMonsterAttacking] = useState(false)
  const [correctAnswer, setCorrectAnswer] = useState<string | null>(null)

  // Timer state
  const [timeLeft, setTimeLeft] = useState(0)
  const [maxTime, setMaxTime] = useState(0)
  const [isDecaying, setIsDecaying] = useState(false)

  // Timer generation helper
  const getRandomTime = useCallback((difficulty: number) => {
    const ranges = [
      [10, 20], // Diff 1
      [15, 30], // Diff 2
      [25, 40], // Diff 3
      [30, 50], // Diff 4
      [40, 60], // Diff 5
    ]
    const [min, max] = ranges[Math.min(Math.max(0, difficulty - 1), 4)]
    const raw = Math.floor(Math.random() * (max - min + 1)) + min
    return Math.round(raw / 5) * 5
  }, [])

  // SFX helper (Procedural synthesis for better reliability and retro feel)
  const playSfx = useCallback((type: 'hit' | 'success' | 'failure' | 'victory' | 'defeat') => {
    try {
      const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
      if (!AudioContextClass) return;
      
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;
      
      if (type === 'hit') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'success') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
      } else if (type === 'failure') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.3);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'victory') {
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.connect(g);
          g.connect(ctx.destination);
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, now + i * 0.1);
          g.gain.setValueAtTime(0.15, now + i * 0.1);
          g.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.3);
          o.start(now + i * 0.1);
          o.stop(now + i * 0.1 + 0.3);
        });
      } else if (type === 'defeat') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.8);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
        osc.start(now);
        osc.stop(now + 0.8);
      }
    } catch (e) {
      console.warn("Audio Context failed:", e);
    }
  }, [])

  const mountedRef = useRef(true)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const audio = new Audio('/fight-music.mp3')
    audio.loop = true
    audio.volume = 0.2
    audioRef.current = audio
    
    const playAudio = () => {
      audio.play().catch(err => {
        console.warn("Autoplay blocked, waiting for interaction:", err)
      })
    }

    playAudio()

    return () => {
      audio.pause()
      audioRef.current = null
      mountedRef.current = false
    }
  }, [])

  // Initial monster
  useEffect(() => {
    setMonsterIdx(Math.floor(Math.random() * 50) + 1)
  }, [])

  // ── load a task ────────────────────────────────────────────────────────────
  const loadTask = useCallback(async () => {
    if (!mountedRef.current) return
    setPhase('loading')
    setSelected(null)
    setNumericInput('')
    setFeedback('')
    setCorrectAnswer(null)
    try {
      const t = await fetchRandomTask(worldId, dungeon.biome.id, dungeon.id, quest.id)
      if (!mountedRef.current) return
      setTask(t)
      setPhase('question')

      // Reset timer
      const time = getRandomTime(quest.difficulty)
      setTimeLeft(time)
      setMaxTime(time)
      setIsDecaying(false)
    } catch {
      if (!mountedRef.current) return
      setPhase('question')
    }
  }, [worldId, dungeon, quest, getRandomTime])

  useEffect(() => { loadTask() }, [loadTask])

  // ── Countdown effect ────────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'question' || timeLeft <= 0) return
    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [phase, timeLeft])

  // ── Health Decay effect ─────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'question' || timeLeft > 0) {
      if (isDecaying) setIsDecaying(false)
      return
    }

    setIsDecaying(true)
    
    // Periodically play hit sound during decay
    const sfxInterval = setInterval(() => {
      playSfx('hit')
    }, 1000)

    const decayTimer = setInterval(() => {
      setPlayerHp(prev => Math.max(0, prev - 0.3)) // 3 HP/sec
    }, 100)

    return () => {
      clearInterval(sfxInterval)
      clearInterval(decayTimer)
    }
  }, [phase, timeLeft, isDecaying, playSfx])

  // Handle death from decay
  useEffect(() => {
    if (playerHp <= 0 && phase === 'question') {
      playSfx('defeat')
      setPhase('defeat')
    }
  }, [playerHp, phase, playSfx])

  // ── submit answer ──────────────────────────────────────────────────────────
  async function handleAnswer(option: string) {
    if (!task || selected || phase !== 'question') return
    setSelected(option)

    try {
      const res = await submitAnswer(worldId, dungeon.biome.id, dungeon.id, quest.id, task.id, option)
      if (!mountedRef.current) return

      const newXp = res.character_xp
      setPlayerXp(newXp)
      onStatUpdate(newXp)
      setTotalRounds(r => r + 1)

      if (res.correct) {
        playSfx('success')
        playSfx('hit') // Enemy hit
        setXpGained(res.xp_gained)
        setHpLost(0)
        setFeedback(res.message)
        setCorrectRounds(r => r + 1)
        onRoundResult?.(true)
        setEnemyShake(true)
        setArenaShake(true)
        setEnemyExplosion(true)
        setPlayerAttacking(true)
        setTimeout(() => {
          if (mountedRef.current) {
            setEnemyShake(false)
            setArenaShake(false)
            setEnemyExplosion(false)
            setPlayerAttacking(false)
          }
        }, 600)

        const newEnemies = enemiesLeft - 1
        setEnemiesLeft(newEnemies)
        setPhase('correct')

        if (!isInfinite && newEnemies <= 0) {
          onVictory?.()
          setTimeout(() => { if (mountedRef.current) setPhase('victory') }, 1400)
        } else {
          // Pick next monster for the next enemy
          setMonsterIdx(Math.floor(Math.random() * 50) + 1)
          setTimeout(() => { if (mountedRef.current) loadTask() }, 1600)
        }
      } else {
        playSfx('failure')
        playSfx('hit') // Player hit
        setXpGained(0)
        const damage = Math.floor(Math.random() * (35 - 25 + 1)) + 25
        const newHp = Math.max(0, playerHp - damage)
        setPlayerHp(newHp)
        setHpLost(damage)
        setFeedback(res.message)
        setCorrectAnswer(res.correct_answer || null)
        onRoundResult?.(false)
        setPlayerShake(true)
        setArenaShake(true)
        setPlayerExplosion(true)
        setMonsterAttacking(true)
        setTimeout(() => {
          if (mountedRef.current) {
            setPlayerShake(false)
            setArenaShake(false)
            setPlayerExplosion(false)
            setMonsterAttacking(false)
          }
        }, 600)
        setPhase('wrong')

        if (newHp <= 0) {
          playSfx('defeat')
          setTimeout(() => { if (mountedRef.current) setPhase('defeat') }, 1400)
        } else {
          setTimeout(() => { if (mountedRef.current) loadTask() }, 1800)
        }
      }
    } catch {
      if (!mountedRef.current) return
      setPhase('question')
      setSelected(null)
    }
  }

  // ── numeric input handler — only digits, minus, dot ───────────────────────
  function handleNumericChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    // Allow: digits, one leading minus, one dot
    const cleaned = raw.replace(/[^0-9.\-]/g, '')
    setNumericInput(cleaned)
  }

  function handleNumericKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && numericInput.trim() && !selected) {
      handleAnswer(numericInput.trim())
    }
  }

  // ── derived ────────────────────────────────────────────────────────────────
  const spriteUrl  = getMonsterUrl(monsterIdx)
  const progressPct  = isInfinite ? 100 : ((totalEnemies - enemiesLeft) / totalEnemies) * 100

  // ── overlay screens ────────────────────────────────────────────────────────
  if (phase === 'victory') {
    return (
      <div className="fight-overlay fight-overlay--victory">
        <div className="fight-result">
          <div className="fight-result__emoji">🏆</div>
          <h2 className="fight-result__title">Victory!</h2>
          <p className="fight-result__sub">Quest complete — all enemies defeated</p>
          <div className="fight-result__stats">
            <div className="fight-result__stat">
              <span className="fight-result__stat-label">Rounds won</span>
              <span className="fight-result__stat-val fight-result__stat-val--gold">{correctRounds}/{totalRounds}</span>
            </div>
            <div className="fight-result__stat">
              <span className="fight-result__stat-label">XP gained</span>
              <span className="fight-result__stat-val fight-result__stat-val--gold">Done</span>
            </div>
            <div className="fight-result__stat">
              <span className="fight-result__stat-label">HP remaining</span>
              <span className="fight-result__stat-val fight-result__stat-val--hp">{playerHp}/{playerMaxHp}</span>
            </div>
          </div>
          <button className="fight-btn fight-btn--gold" onClick={onClose} id="fight-close-victory">
            Return to Map
          </button>
        </div>
      </div>
    )
  }

  if (phase === 'defeat') {
    return (
      <div className="fight-overlay fight-overlay--defeat">
        <div className="fight-result">
          <div className="fight-result__emoji">💀</div>
          <h2 className="fight-result__title">Defeated</h2>
          <p className="fight-result__sub">Your health has been depleted</p>
          <div className="fight-result__stats">
            <div className="fight-result__stat">
              <span className="fight-result__stat-label">Enemies slain</span>
              <span className="fight-result__stat-val fight-result__stat-val--gold">{totalEnemies - enemiesLeft}/{totalEnemies}</span>
            </div>
            <div className="fight-result__stat">
              <span className="fight-result__stat-label">XP gained</span>
              <span className="fight-result__stat-val fight-result__stat-val--gold">Retry needed</span>
            </div>
          </div>
          <button className="fight-btn fight-btn--ember" onClick={onClose} id="fight-close-defeat">
            Retreat to Map
          </button>
        </div>
      </div>
    )
  }

  // ── main fight UI ──────────────────────────────────────────────────────────
  return (
    <div className="fight-page">

      {/* ── Header ── */}
      <div className="fight-header">
        <button className="fight-back" onClick={onClose} id="fight-back-btn" title="Flee combat">
          ← Flee
        </button>
        <div className="fight-header__center">
          <span className="fight-header__dungeon">{dungeon.name}</span>
          <span className="fight-header__quest">⚔ {quest.name}</span>
        </div>
        <div className="fight-header__difficulty">
          <Stars n={quest.difficulty} />
        </div>
      </div>

      {/* ── Arena ── */}
      <div className={`fight-arena${arenaShake ? ' fight-arena--shake' : ''}`}>

        {/* Enemy side */}
        <div className={`fight-combatant fight-combatant--enemy${monsterAttacking ? ' fight-sprite--monster-attack' : ''}`}>
          <div className={`fight-sprite fight-sprite--enemy${enemyShake ? ' shake' : ''}${enemyExplosion ? ' fight-sprite--flash' : ''}`}>
            <div className="fight-sprite__bg" />
            <div className="fight-sprite__image-wrap">
              <img src={spriteUrl} alt="Monster" className="fight-monster-img" />
            </div>
            {enemyExplosion && <div className="fight-explosion" />}
            {phase === 'correct' && (
              <div className="fight-hit-fx fight-hit-fx--enemy">⚡</div>
            )}
          </div>
          <div className="fight-enemy-count-label">
            {isInfinite ? (
              <>Enemies Slain: <span className="gold-text">{totalRounds - (phase === 'wrong' ? 1 : 0)}</span></>
            ) : (
              <>Enemies: <span className="gold-text">{enemiesLeft} / {totalEnemies}</span></>
            )}
          </div>
          {!isInfinite && (
            <div className="fight-enemy-count">
              {Array.from({ length: totalEnemies }, (_, i) => (
                <span key={i} className={`fight-skull${i < (totalEnemies - enemiesLeft) ? ' dead' : ''}`}>
                  {i < (totalEnemies - enemiesLeft) ? '💀' : '👾'}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* VS divider */}
        <div className="fight-vs">
          {timeLeft > 0 ? (
            <div className={`fight-timer ${timeLeft <= 5 ? 'fight-timer--critical' : timeLeft <= 15 ? 'fight-timer--warning' : ''}`}>
              <div className="fight-timer__label">TIME</div>
              <div className="fight-timer__val">{timeLeft}s</div>
              <div className="fight-timer__ring">
                <svg viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="18" className="fight-timer__ring-bg" />
                  <circle
                    cx="20" cy="20" r="18"
                    className="fight-timer__ring-fill"
                    style={{ strokeDashoffset: 113 - (113 * timeLeft / maxTime) }}
                  />
                </svg>
              </div>
            </div>
          ) : (
            <div className="fight-decay-warning">
              <div className="fight-decay-warning__icon">⚠️</div>
              <div className="fight-decay-warning__text">OVERTIME!</div>
            </div>
          )}
          <div className="fight-vs__circle">VS</div>
          <div className="fight-progress-bar">
            <div className="fight-progress-bar__fill" style={{ height: `${progressPct}%` }} />
          </div>
        </div>

        {/* Player side */}
        <div className={`fight-combatant fight-combatant--player${playerAttacking ? ' fight-sprite--player-attack' : ''}`}>
          <div className={`fight-sprite fight-sprite--player${playerShake || isDecaying ? ' shake' : ''}${playerExplosion ? ' fight-sprite--flash' : ''}${isDecaying ? ' fight-sprite--decay' : ''}`}>
            <div className="fight-sprite__bg fight-sprite__bg--player" />
            <div className="fight-sprite__emoji">🧙‍♂️</div>
            {playerExplosion && <div className="fight-explosion" />}
            {phase === 'wrong' && (
              <div className="fight-hit-fx fight-hit-fx--player">💢</div>
            )}
          </div>
          <div className="fight-combatant__name">Hero</div>
          <HealthBar
            current={playerHp}
            max={playerMaxHp}
            label="Your HP"
            colorVar="--gold"
          />
          <div className="fight-xp-badge">
            ⚔ {playerXp} XP
          </div>
        </div>
      </div>

      {/* ── Feedback banner ── */}
      {feedback && (phase === 'correct' || phase === 'wrong') && (
        <div className={`fight-feedback fight-feedback--${phase}`}>
          {phase === 'correct' && <span className="fight-feedback__icon">✅</span>}
          {phase === 'wrong'   && <span className="fight-feedback__icon">❌</span>}
          <span className="fight-feedback__msg">{feedback}</span>
          {phase === 'correct' && xpGained > 0 && (
            <span className="fight-feedback__xp">+{xpGained} XP</span>
          )}
          {phase === 'wrong' && hpLost > 0 && (
            <span className="fight-feedback__hp">−{hpLost} HP</span>
          )}
        </div>
      )}

      {/* ── Question area ── */}
      <div className="fight-question-area">
        {phase === 'loading' && (
          <div className="fight-loading">
            <div className="fight-loading__rune">⚔️</div>
            <div className="fight-loading__text">Summoning challenge…</div>
          </div>
        )}

        {(phase === 'question' || phase === 'correct' || phase === 'wrong') && task && (
          <>
            <div className="fight-question">
              <span className="fight-question__num">
                {isInfinite ? (
                  <>Endless Challenge — Wave {totalRounds + 1}</>
                ) : (
                  <>Enemy {totalEnemies - enemiesLeft + 1} of {totalEnemies}</>
                )}
              </span>
              <div className="fight-question__text">
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                  {task.question}
                </ReactMarkdown>
              </div>
            </div>

            <div className="fight-options">
              {(!task.options || task.options.length === 0) ? (
                /* ── Numeric-only input ── */
                <div className="fight-input-wrapper">
                  <div className="fight-input-hint">Enter a number</div>
                  <input
                    type="text"
                    inputMode="decimal"
                    pattern="-?[0-9]*\.?[0-9]*"
                    className={`fight-text-input${phase === 'wrong' ? ' fight-text-input--wrong' : ''}${phase === 'correct' ? ' fight-text-input--correct' : ''}`}
                    placeholder="0"
                    value={numericInput}
                    onChange={handleNumericChange}
                    onKeyDown={handleNumericKeyDown}
                    disabled={!!selected}
                    autoFocus
                  />
                  <button
                    className="fight-btn fight-btn--gold fight-input-strike"
                    onClick={() => handleAnswer(numericInput.trim())}
                    disabled={!numericInput.trim() || !!selected}
                  >
                    Strike
                  </button>
                  {phase === 'wrong' && correctAnswer && (
                    <div className="fight-input-correct-reveal">
                      Correct answer: <span className="gold-text">{correctAnswer}</span>
                    </div>
                  )}
                </div>
              ) : (
                task.options.map((opt, i) => {
                  let cls = 'fight-option'
                  if (selected) {
                    if (opt === selected && phase === 'correct') cls += ' fight-option--correct'
                    else if (opt === selected && phase === 'wrong') cls += ' fight-option--wrong'
                    else if (phase === 'wrong' && correctAnswer && opt === correctAnswer) cls += ' fight-option--highlight-correct'
                    else cls += ' fight-option--disabled'
                  }
                  return (
                    <button
                      key={i}
                      className={cls}
                      onClick={() => handleAnswer(opt)}
                      disabled={!!selected}
                      id={`fight-option-${i}`}
                    >
                      <span className="fight-option__letter">{String.fromCharCode(65 + i)}</span>
                      <span className="fight-option__text">
                        <ReactMarkdown
                          remarkPlugins={[remarkMath]}
                          rehypePlugins={[rehypeKatex]}
                          components={{ p: ({node: _node, ...props}) => <span {...props} /> }}
                        >
                          {opt}
                        </ReactMarkdown>
                      </span>
                    </button>
                  )
                })
              )}
            </div>
          </>
        )}
      </div>

    </div>
  )
}
