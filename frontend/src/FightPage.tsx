// src/FightPage.tsx — RPG combat screen

import { useState, useEffect, useCallback, useRef } from 'react'
import { fetchRandomTask, submitAnswer, fetchWorldBossTasks, type Task } from './api'
import type { DungeonWithContext, QuestWithTask } from './types/index'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

// ─── Inventory system ────────────────────────────────────────────────────────
type PotionType = 'speed' | 'regen' | 'clarity'

interface InventoryState {
  speed: number
  regen: number
  clarity: number
}

const INVENTORY_KEY = 'vk_inventory'

const POTION_INFO: Record<PotionType, { name: string; img: string; desc: string; color: string }> = {
  speed:   { name: 'Speed Potion',     img: '/potions/speed.png',   desc: 'Slows time by 0.5x for 15s', color: '#4fc3f7' },
  regen:   { name: 'Regeneration Potion', img: '/potions/regen.png',   desc: 'Restores +30 HP', color: '#66bb6a' },
  clarity: { name: 'Clarity Potion',   img: '/potions/clarity.png', desc: 'Reveals one wrong answer', color: '#ce93d8' },
}

function loadInventory(): InventoryState {
  try {
    const raw = localStorage.getItem(INVENTORY_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as InventoryState
      return {
        speed: parsed.speed ?? 0,
        regen: parsed.regen ?? 0,
        clarity: parsed.clarity ?? 0,
      }
    }
  } catch { /* ignore */ }
  return { speed: 0, regen: 0, clarity: 0 }
}

function saveInventory(inv: InventoryState) {
  try { localStorage.setItem(INVENTORY_KEY, JSON.stringify(inv)) } catch { /* ignore */ }
}

// ─── Accessory system ────────────────────────────────────────────────────────
type AccessoryEffectType = 'maxHp' | 'regen' | 'scavenger' | 'resistance';

interface Accessory {
  id: string;
  name: string;
  img: string;
  effectType: AccessoryEffectType;
  effectValue: number;
}

const ACCESSORY_KEY = 'vk_accessory'

function loadAccessory(): Accessory | null {
  try {
    const raw = localStorage.getItem(ACCESSORY_KEY)
    if (raw) return JSON.parse(raw) as Accessory
  } catch { /* ignore */ }
  return null
}

function saveAccessory(acc: Accessory | null) {
  try {
    if (acc) localStorage.setItem(ACCESSORY_KEY, JSON.stringify(acc))
    else localStorage.removeItem(ACCESSORY_KEY)
  } catch { /* ignore */ }
}

const ACCESSORY_NAMES = {
  maxHp: ['Amulet of Vitality', 'Heart of the Mountain', 'Titan Shield'],
  regen: ['Aegis of Rebirth', 'Tear of the Goddess', 'Mending Charm'],
  scavenger: ['Bandit Mask', 'Coin of Fortune', 'Scavenger Shield'],
  resistance: ['Void Aegis', 'Shield of the Ages', 'Ironhide Amulet']
}

function generateRandomAccessory(): Accessory {
  const iconIdx = Math.floor(Math.random() * 48) + 1;
  const effects: AccessoryEffectType[] = ['maxHp', 'regen', 'scavenger', 'resistance'];
  const effectType = effects[Math.floor(Math.random() * effects.length)];
  const nameOpts = ACCESSORY_NAMES[effectType];
  const name = nameOpts[Math.floor(Math.random() * nameOpts.length)];
  
  let effectValue = 0;
  if (effectType === 'maxHp') effectValue = 20;
  if (effectType === 'regen') effectValue = 2;
  if (effectType === 'scavenger') effectValue = 10;
  if (effectType === 'resistance') effectValue = 15;

  return {
    id: `acc_${Date.now()}`,
    name,
    img: `/accessories/Icon${iconIdx}.png`,
    effectType,
    effectValue
  }
}

// ─── Mineral system ──────────────────────────────────────────────────────────
type MineralEffectType = 'critDamage' | 'xpBonus' | 'timeBonus' | 'lifesteal';

interface Mineral {
  id: string;
  name: string;
  img: string;
  effectType: MineralEffectType;
  effectValue: number;
}

const MINERAL_KEY = 'vk_mineral'

function loadMineral(): Mineral | null {
  try {
    const raw = localStorage.getItem(MINERAL_KEY)
    if (raw) return JSON.parse(raw) as Mineral
  } catch { /* ignore */ }
  return null
}

function saveMineral(min: Mineral | null) {
  try {
    if (min) localStorage.setItem(MINERAL_KEY, JSON.stringify(min))
    else localStorage.removeItem(MINERAL_KEY)
  } catch { /* ignore */ }
}

const MINERAL_NAMES: Record<MineralEffectType, string[]> = {
  critDamage: ['Obsidian Core', 'Ruby of Power', 'Bloodstone'],
  xpBonus: ['Emerald Insight', 'Knowledge Crystal', 'Sage Jade'],
  timeBonus: ['Quartz of Haste', 'Amber Sands', 'Chrono Diamond'],
  lifesteal: ['Vampiric Garnet', 'Leech Opal', 'Souldrained Amethyst']
}

function generateRandomMineral(): Mineral {
  const iconIdx = Math.floor(Math.random() * 48) + 1;
  const effects: MineralEffectType[] = ['critDamage', 'xpBonus', 'timeBonus', 'lifesteal'];
  const effectType = effects[Math.floor(Math.random() * effects.length)];
  const nameOpts = MINERAL_NAMES[effectType];
  const name = nameOpts[Math.floor(Math.random() * nameOpts.length)];
  
  let effectValue = 0;
  if (effectType === 'critDamage') effectValue = 50; // +50% bonus damage
  if (effectType === 'xpBonus') effectValue = 20;    // +20% XP
  if (effectType === 'timeBonus') effectValue = 5;    // +5s
  if (effectType === 'lifesteal') effectValue = 5;    // +5 HP on hit

  return {
    id: `min_${Date.now()}`,
    name,
    img: `/minerals/Icon${iconIdx}.png`,
    effectType,
    effectValue
  }
}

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
  onRoundResult?: (correct: boolean, question: string) => void
  onVictory?:    () => void
  avatar:       string
  isWorldBoss?:  boolean
}

type Phase = 'loading' | 'question' | 'correct' | 'wrong' | 'victory' | 'defeat'

export default function FightPage({
  dungeon, quest, worldId,
  onClose, onStatUpdate, onRoundResult, onVictory, avatar,
  isWorldBoss = false,
}: FightPageProps) {
  const isInfinite = quest.id.startsWith('infinite-')
  const totalEnemies = isWorldBoss ? 20 : (isInfinite ? 0 : Math.max(1, quest.enemies))

  // ── state ──────────────────────────────────────────────────────────────────
  const [phase, setPhase]           = useState<Phase>('loading')
  const [task, setTask]             = useState<Task | null>(null)
  const [selected, setSelected]     = useState<string | null>(null)
  const [numericInput, setNumericInput] = useState<string>('')
  const [hpLost, setHpLost]         = useState(0)
  const [enemiesLeft, setEnemiesLeft] = useState(totalEnemies)
  const [playerHp, setPlayerHp]     = useState(100)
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
  const [showFleeConfirm, setShowFleeConfirm] = useState(false)
  
  const bossTasksRef = useRef<Task[]>([])
  const bossTaskIndexRef = useRef(0)
  const [isRoulette, setIsRoulette] = useState(false)
  const [rouletteTask, setRouletteTask] = useState<Task | null>(null)

  // Timer state
  const [timeLeft, setTimeLeft] = useState(0)
  const [maxTime, setMaxTime] = useState(0)
  const [isDecaying, setIsDecaying] = useState(false)
  const [bossMaxHp] = useState(2000)
  const [bossHp, setBossHp] = useState(2000)
  const [damageNumbers, setDamageNumbers] = useState<{ id: number; val: number; x: number; y: number }[]>([])
  const [bossShake, setBossShake] = useState(false)
  const [flashEffect, setFlashEffect] = useState(false)

  // ── Inventory state ────────────────────────────────────────────────────────
  const [inventory, setInventory] = useState<InventoryState>(loadInventory)
  const [speedPotionActive, setSpeedPotionActive] = useState(false)
  const [speedPotionTimer, setSpeedPotionTimer] = useState(0)
  const [lootDrop, setLootDrop] = useState<{ type: PotionType; visible: boolean } | null>(null)
  const [regenFlash, setRegenFlash] = useState(false)
  const [revealedWrongOptions, setRevealedWrongOptions] = useState<string[]>([])

  // ── Accessory state ────────────────────────────────────────────────────────
  const [equippedAccessory, setEquippedAccessory] = useState<Accessory | null>(loadAccessory)
  const [pendingAccessory, setPendingAccessory] = useState<Accessory | null>(null)

  // ── Mineral state ──────────────────────────────────────────────────────────
  const [equippedMineral, setEquippedMineral] = useState<Mineral | null>(loadMineral)
  const [pendingMineral, setPendingMineral] = useState<Mineral | null>(null)

  const playerMaxHp = 100 + (equippedAccessory?.effectType === 'maxHp' ? equippedAccessory.effectValue : 0);

  // Clamp HP when max HP changes
  useEffect(() => {
    if (playerHp > playerMaxHp) {
      setPlayerHp(playerMaxHp);
    }
  }, [playerMaxHp, playerHp])

  // Persist accessory
  useEffect(() => {
    saveAccessory(equippedAccessory)
  }, [equippedAccessory])

  // Accessory: Passive Regen
  useEffect(() => {
    if (phase !== 'question' || timeLeft <= 0 || pendingAccessory) return;
    if (equippedAccessory?.effectType === 'regen') {
      const regenTimer = setInterval(() => {
        setPlayerHp(prev => Math.min(playerMaxHp, prev + equippedAccessory.effectValue));
        setRegenFlash(true);
        setTimeout(() => setRegenFlash(false), 500);
      }, 5000);
      return () => clearInterval(regenTimer);
    }
  }, [phase, timeLeft, pendingAccessory, equippedAccessory, playerMaxHp]);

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

  const mountedRef = useRef(true)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const musicGainRef = useRef<GainNode | null>(null)

  // Get or create AudioContext
  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
      if (AudioContextClass) {
        audioCtxRef.current = new AudioContextClass();
      }
    }
    return audioCtxRef.current;
  }, []);

  // SFX helper (Procedural synthesis)
  const playSfx = useCallback((type: 'hit' | 'success' | 'failure' | 'victory' | 'defeat') => {
    const ctx = getAudioCtx();
    if (!ctx) return;
    
    // Ensure context is running (it might be suspended by the browser)
    if (ctx.state === 'suspended') ctx.resume();
    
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
  }, [getAudioCtx]);

  useEffect(() => {
    const audio = new Audio('/fight-music.mp3')
    audio.loop = true
    audio.crossOrigin = "anonymous";
    audioRef.current = audio
    
    const ctx = getAudioCtx();
    if (ctx) {
      const source = ctx.createMediaElementSource(audio);
      const gainNode = ctx.createGain();
      gainNode.gain.value = 0.5; // Music volume (increased)
      musicGainRef.current = gainNode;
      source.connect(gainNode);
      gainNode.connect(ctx.destination);
    } else {
      audio.volume = 0.5;
    }
    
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
      if (audioCtxRef.current) {
        // We don't close the context here as it might be used by other pages
        // but we can suspend it
        audioCtxRef.current.suspend();
      }
    }
  }, [getAudioCtx])

  // Initial monster
  useEffect(() => {
    setMonsterIdx(Math.floor(Math.random() * 100) + 1)
  }, [])

  // ── load a task ────────────────────────────────────────────────────────────
  const loadTask = useCallback(async () => {
    if (!mountedRef.current) return
    setPhase('loading')
    setSelected(null)
    setNumericInput('')
    setCorrectAnswer(null)
    setRouletteTask(null)
    
    try {
      let t: Task;
      if (isWorldBoss) {
        if (bossTasksRef.current.length === 0) {
          const tasks = await fetchWorldBossTasks(worldId)
          if (!mountedRef.current) return
          bossTasksRef.current = tasks
        }
        
        // Roulette effect
        setIsRoulette(true)
        const rouletteInterval = setInterval(() => {
          const pool = bossTasksRef.current
          if (pool.length > 0) {
            const randomTask = pool[Math.floor(Math.random() * pool.length)]
            setRouletteTask(randomTask)
          }
        }, 100)
        
        // Wait for 2 seconds
        await new Promise(resolve => setTimeout(resolve, 2000))
        clearInterval(rouletteInterval)
        setIsRoulette(false)
        
        if (!mountedRef.current) return
        
        t = bossTasksRef.current[bossTaskIndexRef.current % bossTasksRef.current.length]
        bossTaskIndexRef.current += 1
      } else {
        t = await fetchRandomTask(worldId, dungeon.biome.id, dungeon.id, quest.id)
      }

      if (!mountedRef.current) return
      setTask(t)
      if (t.correct_answer) setCorrectAnswer(t.correct_answer)
      setPhase('question')

      const timeBase = getRandomTime(quest.difficulty)
      const timeBonus = equippedMineral?.effectType === 'timeBonus' ? equippedMineral.effectValue : 0;
      const time = timeBase + timeBonus;
      setTimeLeft(time)
      setMaxTime(time)
      setIsDecaying(false)
    } catch (err) {
      console.error("Failed to load task:", err)
      if (!mountedRef.current) return
      setPhase('question')
    }
  }, [worldId, dungeon, quest, getRandomTime, equippedMineral, isWorldBoss])

  useEffect(() => { loadTask() }, [loadTask])

  // ── Persist inventory ──────────────────────────────────────────────────────
  useEffect(() => {
    saveInventory(inventory)
  }, [inventory])

  useEffect(() => {
    saveAccessory(equippedAccessory)
  }, [equippedAccessory])

  useEffect(() => {
    saveMineral(equippedMineral)
  }, [equippedMineral])

  // ── Speed potion countdown ─────────────────────────────────────────────────
  useEffect(() => {
    if (!speedPotionActive || speedPotionTimer <= 0) return
    const timer = setInterval(() => {
      setSpeedPotionTimer(prev => {
        if (prev <= 1) {
          setSpeedPotionActive(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [speedPotionActive, speedPotionTimer])

  // ── Countdown effect (modified for speed potion) ───────────────────────────
  useEffect(() => {
    if (phase !== 'question' || timeLeft <= 0) return
    const interval = speedPotionActive ? 2000 : 1000
    const timer = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1))
    }, interval)
    return () => clearInterval(timer)
  }, [phase, timeLeft, speedPotionActive])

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
        setHpLost(0)
        setCorrectRounds(r => r + 1)
        onRoundResult?.(true, task.question)
        setEnemyShake(true)
        setArenaShake(true)
        setEnemyExplosion(true)
        setPlayerAttacking(true)

        // ── World Boss Damage Logic ──────────────────────────────────
        if (isWorldBoss) {
          const baseDamage = 100
          const critMod = equippedMineral?.effectType === 'critDamage' ? (1 + equippedMineral.effectValue / 100) : 1
          const totalDamage = Math.floor(baseDamage * critMod)
          
          setBossHp(prev => {
            const next = Math.max(0, prev - totalDamage)
            if (next <= 0) {
              onVictory?.()
              setTimeout(() => { if (mountedRef.current) setPhase('victory') }, 1400)
            }
            return next
          })
          
          setBossShake(true)
          setFlashEffect(true)
          
          const newPopup = { id: Date.now(), val: totalDamage, x: Math.random() * 40 - 20, y: Math.random() * 40 - 20 }
          setDamageNumbers(prev => [...prev, newPopup])
          setTimeout(() => {
            if (mountedRef.current) setDamageNumbers(p => p.filter(x => x.id !== newPopup.id))
          }, 1000)

          setTimeout(() => {
            if (mountedRef.current) {
              setBossShake(false)
              setFlashEffect(false)
            }
          }, 600)
        }

        // ── Apply Mineral Effects (Correct Answer) ───────────────────
        if (equippedMineral?.effectType === 'lifesteal') {
          setPlayerHp(prev => Math.min(playerMaxHp, prev + equippedMineral.effectValue));
          setRegenFlash(true);
          setTimeout(() => { if (mountedRef.current) setRegenFlash(false) }, 500);
        }

        setTimeout(() => {
          if (mountedRef.current) {
            setEnemyShake(false)
            setArenaShake(false)
            setEnemyExplosion(false)
            setPlayerAttacking(false)
          }
        }, 600)

        // ── Potion drop chance ──────────────────────────────────────
        const potionChance = equippedAccessory?.effectType === 'scavenger' ? 0.2 : 0.1;
        if (Math.random() < potionChance) {
          const types: PotionType[] = ['speed', 'regen', 'clarity']
          const type = types[Math.floor(Math.random() * types.length)]
          const next = { ...inventory, [type]: inventory[type] + 1 }
          setInventory(next)
          setLootDrop({ type, visible: true })
          setTimeout(() => {
            if (mountedRef.current) setLootDrop(null)
          }, 2500)
        }

        const newEnemies = enemiesLeft - 1
        setEnemiesLeft(newEnemies)
        setPhase('correct')

        // ── Mineral drop chance (10%) ────────────────────────────────────
        if (Math.random() < 0.10) {
          setPendingMineral(generateRandomMineral())
        } else if (Math.random() < 0.15) {
          // Accessory drop chance (15%) - only if mineral didn't drop
          setPendingAccessory(generateRandomAccessory())
        } else {
          if (!isInfinite && newEnemies <= 0) {
            onVictory?.()
            setTimeout(() => { if (mountedRef.current) setPhase('victory') }, 1400)
          } else {
            // Pick next monster for the next enemy
            setMonsterIdx(Math.floor(Math.random() * 100) + 1)
            setTimeout(() => { if (mountedRef.current) loadTask() }, 1600)
          }
        }
      } else {
        playSfx('failure')
        playSfx('hit') // Player hit
        let damage = Math.floor(Math.random() * (35 - 25 + 1)) + 25
        if (equippedAccessory?.effectType === 'resistance') {
          damage = Math.floor(damage * 0.85) // 15% damage reduction
        }
        const newHp = Math.max(0, playerHp - damage)
        setPlayerHp(newHp)
        setHpLost(damage)
        setCorrectAnswer(res.correct_answer || null)
        onRoundResult?.(false, task.question)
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

  function handleAccessoryChoice(equip: boolean) {
    if (equip && pendingAccessory) {
      setEquippedAccessory(pendingAccessory)
    }
    setPendingAccessory(null)
    
    // Resume combat progression
    if (!isInfinite && enemiesLeft <= 0) {
      onVictory?.()
      setTimeout(() => { if (mountedRef.current) setPhase('victory') }, 1400)
    } else {
      setMonsterIdx(Math.floor(Math.random() * 100) + 1)
      setTimeout(() => { if (mountedRef.current) loadTask() }, 1600)
    }
  }

  function handleMineralChoice(equip: boolean) {
    if (equip && pendingMineral) {
      setEquippedMineral(pendingMineral)
    }
    setPendingMineral(null)
    
    // Resume combat progression
    if (!isInfinite && enemiesLeft <= 0) {
      onVictory?.()
      setTimeout(() => { if (mountedRef.current) setPhase('victory') }, 1400)
    } else {
      setMonsterIdx(Math.floor(Math.random() * 100) + 1)
      setTimeout(() => { if (mountedRef.current) loadTask() }, 1600)
    }
  }

  // ── Potion usage handlers ──────────────────────────────────────────────────
  function useSpeedPotion() {
    if (inventory.speed <= 0 || speedPotionActive || phase !== 'question') return
    const next = { ...inventory, speed: inventory.speed - 1 }
    setInventory(next)
    setSpeedPotionActive(true)
    setSpeedPotionTimer(15)
    playSfx('success')
  }

  function useRegenPotion() {
    if (inventory.regen <= 0 || playerHp >= playerMaxHp || phase !== 'question') return
    const next = { ...inventory, regen: inventory.regen - 1 }
    setInventory(next)
    setPlayerHp(prev => Math.min(playerMaxHp, prev + 30))
    setRegenFlash(true)
    playSfx('success')
    setTimeout(() => {
      if (mountedRef.current) setRegenFlash(false)
    }, 800)
  }

  function useClarityPotion() {
    if (inventory.clarity <= 0 || phase !== 'question' || !task || !task.options || task.options.length < 2) return
    if (!correctAnswer) return

    const incorrectOptions = task.options.filter(opt => opt !== correctAnswer && !revealedWrongOptions.includes(opt))
    if (incorrectOptions.length === 0) return

    const next = { ...inventory, clarity: inventory.clarity - 1 }
    setInventory(next)

    const randomWrong = incorrectOptions[Math.floor(Math.random() * incorrectOptions.length)]
    setRevealedWrongOptions(prev => [...prev, randomWrong])
    playSfx('success')
  }
  
  const handleRetry = () => {
    setPlayerHp(playerMaxHp)
    setEnemiesLeft(totalEnemies)
    setTotalRounds(0)
    setCorrectRounds(0)
    setPlayerXp(0)
    setMonsterIdx(Math.floor(Math.random() * 100) + 1)
    setPhase('loading')
    setRevealedWrongOptions([])
    loadTask()
  }

  // ── derived ────────────────────────────────────────────────────────────────
  const spriteUrl  = isWorldBoss ? '/bosses/world-boss.png' : getMonsterUrl(monsterIdx)
  const progressPct  = isInfinite ? 100 : (isWorldBoss ? (bossHp / bossMaxHp) * 100 : ((totalEnemies - enemiesLeft) / totalEnemies) * 100)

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
        <div className="fight-result fight-result--defeat">
          <div className="fight-result__avatar-container">
             <img src={`/avatars/${avatar}`} className="fight-result__avatar" alt="Dead Avatar" />
             <div className="fight-result__avatar-skull">💀</div>
          </div>
          <h2 className="fight-result__title">YOU DIED</h2>
          <p className="fight-result__sub">Your journey ends here... for now.</p>
          
          <div className="fight-result__stats-grid">
             <div className="fight-result__stat-card">
                <span className="fight-result__stat-value">{correctRounds}</span>
                <span className="fight-result__stat-label">Correct</span>
             </div>
             <div className="fight-result__stat-card">
                <span className="fight-result__stat-value">{totalRounds}</span>
                <span className="fight-result__stat-label">Rounds</span>
             </div>
             <div className="fight-result__stat-card">
                <span className="fight-result__stat-value">{playerXp}</span>
                <span className="fight-result__stat-label">XP</span>
             </div>
          </div>

          <div className="fight-result__actions">
            <button className="fight-btn fight-btn--gold" onClick={handleRetry} id="fight-retry-btn">
              Try Again
            </button>
            <button className="fight-btn fight-btn--ember" onClick={onClose} id="fight-close-defeat">
              Map
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── main fight UI ──────────────────────────────────────────────────────────
  return (
    <div className="fight-page fight-page--with-inventory">
      <div className="fight-main-column">
        {/* ── Header ── */}
        <div className="fight-header">
          <button className="fight-back" onClick={() => setShowFleeConfirm(true)} id="fight-back-btn" title="Flee combat">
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
          {/* Player side */}
          <div className={`fight-combatant fight-combatant--player${playerAttacking ? ' fight-sprite--player-attack' : ''}`}>
            <div className={`fight-sprite fight-sprite--player${playerShake || isDecaying ? ' shake' : ''}${playerExplosion ? ' fight-sprite--flash' : ''}${isDecaying ? ' fight-sprite--decay' : ''}${speedPotionActive ? ' fight-sprite--speed-aura' : ''}${regenFlash ? ' fight-sprite--regen-flash' : ''}`}>
              <div className="fight-sprite__bg fight-sprite__bg--player" />
              <div className="fight-sprite__avatar">
                <img 
                  src={`/avatars/${avatar}`} 
                  alt="Player Avatar" 
                />
              </div>
              {playerExplosion && <div className="fight-explosion" />}
              {phase === 'wrong' && (
                <>
                  <div className="fight-hit-fx fight-hit-fx--player">💢</div>
                  <div className="fight-damage-popup fight-damage-popup--player">-{hpLost}</div>
                </>
              )}
              {speedPotionActive && <div className="fight-speed-aura-fx" />}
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

          {/* Enemy side */}
          <div className={`fight-combatant fight-combatant--enemy${monsterAttacking ? ' fight-sprite--monster-attack' : ''}${isWorldBoss ? ' fight-combatant--boss' : ''}`}>
            <div className={`fight-sprite fight-sprite--enemy${enemyShake || (isWorldBoss && bossShake) ? ' shake' : ''}${enemyExplosion || (isWorldBoss && flashEffect) ? ' fight-sprite--flash' : ''}${isWorldBoss ? ' fight-sprite--boss' : ''}`}>
              <div className={`fight-sprite__bg${isWorldBoss ? ' fight-sprite__bg--boss' : ''}`} />
              <div className="fight-sprite__image-wrap">
                <img src={spriteUrl} alt="Monster" className={`fight-monster-img${isWorldBoss ? ' fight-monster-img--boss' : ''}`} />
              </div>
              {enemyExplosion && <div className="fight-explosion" />}
              {phase === 'correct' && !isWorldBoss && (
                <>
                  <div className="fight-hit-fx fight-hit-fx--enemy">⚡</div>
                  <div className="fight-damage-popup fight-damage-popup--enemy">HIT!</div>
                </>
              )}
              {isWorldBoss && damageNumbers.map(p => (
                <div key={p.id} className="boss-damage-number" style={{ left: `calc(50% + ${p.x}px)`, top: `calc(50% + ${p.y}px)` }}>
                  -{p.val}
                </div>
              ))}
            </div>
            
            {isWorldBoss ? (
              <div className="boss-ui">
                <div className="boss-hp-bar">
                   <HealthBar
                      current={bossHp}
                      max={bossMaxHp}
                      label="WORLD BOSS"
                      colorVar="--ember"
                   />
                </div>
                <div className="boss-status-effects">
                   <span className="boss-status-tag">IMMUTABLE</span>
                   <span className="boss-status-tag">CORE-CORRUPTED</span>
                </div>
              </div>
            ) : (
              <>
                <div className="fight-enemy-count-label">
                  {isInfinite ? (
                    <>Slay Count: <span className="gold-text">{totalRounds - (phase === 'wrong' ? 1 : 0)}</span></>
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
              </>
            )}
          </div>
        </div>

        {/* ── Loot drop popup ── */}
        {lootDrop && lootDrop.visible && (
          <div className="fight-loot-popup" id="loot-popup">
            <div className="fight-loot-popup__glow" />
            <div className="fight-loot-popup__content">
              <span className="fight-loot-popup__icon">
              <img src={POTION_INFO[lootDrop.type].img} alt="" />
            </span>
              <div className="fight-loot-popup__info">
                <span className="fight-loot-popup__title">Loot!</span>
                <span className="fight-loot-popup__name" style={{ color: POTION_INFO[lootDrop.type].color }}>
                  {POTION_INFO[lootDrop.type].name}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* (Feedback banner moved to end to prevent layout shifts) */}

        {/* ── Question area ── */}
        <div className="fight-question-area">
          {(phase === 'loading' || isRoulette) && (
            <div className="fight-loading">
              <div className="fight-loading__rune">⚔️</div>
              <div className="fight-loading__text">{isRoulette ? 'CHOOSING CHALLENGE...' : 'Summoning challenge…'}</div>
              {isRoulette && rouletteTask && (
                <div className="fight-roulette-preview">
                   {rouletteTask.question.substring(0, 50)}...
                </div>
              )}
            </div>
          )}

          {!isRoulette && (phase === 'question' || phase === 'correct' || phase === 'wrong') && task && (
            <>
              <div className="fight-question">
                <span className="fight-question__num">
                  {isInfinite ? (
                    <>∞ Infinite Wave {totalRounds + 1}</>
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
                    const isRevealedWrong = revealedWrongOptions.includes(opt)
                    if (isRevealedWrong) cls += ' fight-option--revealed-wrong'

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
                        disabled={!!selected || isRevealedWrong}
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

      {/* ── Accessory Loot Modal ── */}
      {pendingAccessory && (
        <div className="fight-accessory-modal-overlay">
          <div className="fight-accessory-modal">
            <h2 className="fight-accessory-modal__title">Loot Discovered!</h2>
            <div className="fight-accessory-modal__content">
              <div className="fight-accessory-compare">
                {/* New Accessory */}
                <div className="fight-accessory-item fight-accessory-item--new">
                  <span className="fight-accessory-item__label">New</span>
                  <div className="fight-accessory-item__icon">
                    <img src={pendingAccessory.img} alt="" />
                  </div>
                  <div className="fight-accessory-item__name">{pendingAccessory.name}</div>
                  <div className="fight-accessory-item__effect">
                    {pendingAccessory.effectType === 'maxHp' && `+${pendingAccessory.effectValue} Max HP`}
                    {pendingAccessory.effectType === 'regen' && `+${pendingAccessory.effectValue} HP / 5s`}
                    {pendingAccessory.effectType === 'scavenger' && `+${pendingAccessory.effectValue}% Potion Drop`}
                    {pendingAccessory.effectType === 'resistance' && `-${pendingAccessory.effectValue}% Damage Taken`}
                  </div>
                </div>

                {/* Arrow or VS */}
                <div className="fight-accessory-vs">VS</div>

                {/* Current Accessory */}
                <div className={`fight-accessory-item ${!equippedAccessory ? 'fight-accessory-item--empty' : ''}`}>
                  <span className="fight-accessory-item__label">Current</span>
                  <div className="fight-accessory-item__icon">
                    {equippedAccessory ? <img src={equippedAccessory.img} alt="" /> : <span>Empty</span>}
                  </div>
                  <div className="fight-accessory-item__name">{equippedAccessory ? equippedAccessory.name : 'None'}</div>
                  <div className="fight-accessory-item__effect">
                    {equippedAccessory && equippedAccessory.effectType === 'maxHp' && `+${equippedAccessory.effectValue} Max HP`}
                    {equippedAccessory && equippedAccessory.effectType === 'regen' && `+${equippedAccessory.effectValue} HP / 5s`}
                    {equippedAccessory && equippedAccessory.effectType === 'scavenger' && `+${equippedAccessory.effectValue}% Potion Drop`}
                    {equippedAccessory && equippedAccessory.effectType === 'resistance' && `-${equippedAccessory.effectValue}% Damage Taken`}
                    {!equippedAccessory && 'No bonus'}
                  </div>
                </div>
              </div>
            </div>
            <div className="fight-accessory-modal__actions">
              <button className="fight-btn" onClick={() => handleAccessoryChoice(false)}>Discard</button>
              <button className="fight-btn fight-btn--gold" onClick={() => handleAccessoryChoice(true)}>Equip</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Mineral Loot Modal ── */}
      {pendingMineral && (
        <div className="fight-accessory-modal-overlay">
          <div className="fight-accessory-modal">
            <h2 className="fight-accessory-modal__title">Mineral Discovered!</h2>
            <div className="fight-accessory-modal__content">
              <div className="fight-accessory-compare">
                {/* New Mineral */}
                <div className="fight-accessory-item fight-accessory-item--new">
                  <span className="fight-accessory-item__label">New</span>
                  <div className="fight-accessory-item__icon">
                    <img src={pendingMineral.img} alt="" />
                  </div>
                  <div className="fight-accessory-item__name">{pendingMineral.name}</div>
                  <div className="fight-accessory-item__effect">
                    {pendingMineral.effectType === 'critDamage' && `+${pendingMineral.effectValue}% Critical Intensity`}
                    {pendingMineral.effectType === 'xpBonus' && `+${pendingMineral.effectValue}% XP Gains`}
                    {pendingMineral.effectType === 'timeBonus' && `+${pendingMineral.effectValue}s Thinking Time`}
                    {pendingMineral.effectType === 'lifesteal' && `+${pendingMineral.effectValue} HP on Correct Answer`}
                  </div>
                </div>

                {/* Arrow or VS */}
                <div className="fight-accessory-vs">VS</div>

                {/* Current Mineral */}
                <div className={`fight-accessory-item ${!equippedMineral ? 'fight-accessory-item--empty' : ''}`}>
                  <span className="fight-accessory-item__label">Current</span>
                  <div className="fight-accessory-item__icon">
                    {equippedMineral ? <img src={equippedMineral.img} alt="" /> : <span>Empty</span>}
                  </div>
                  <div className="fight-accessory-item__name">{equippedMineral ? equippedMineral.name : 'None'}</div>
                  <div className="fight-accessory-item__effect">
                    {equippedMineral && equippedMineral.effectType === 'critDamage' && `+${equippedMineral.effectValue}% Critical Intensity`}
                    {equippedMineral && equippedMineral.effectType === 'xpBonus' && `+${equippedMineral.effectValue}% XP Gains`}
                    {equippedMineral && equippedMineral.effectType === 'timeBonus' && `+${equippedMineral.effectValue}s Thinking Time`}
                    {equippedMineral && equippedMineral.effectType === 'lifesteal' && `+${equippedMineral.effectValue} HP on Correct Answer`}
                    {!equippedMineral && 'No bonus'}
                  </div>
                </div>
              </div>
            </div>
            <div className="fight-accessory-modal__actions">
              <button className="fight-btn" onClick={() => handleMineralChoice(false)}>Discard</button>
              <button className="fight-btn fight-btn--gold" onClick={() => handleMineralChoice(true)}>Equip</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Inventory Sidebar ── */}
      <aside className="fight-inv-sidebar" id="fight-inventory-panel">
        <div className="fight-inv-sidebar__header">
          <span className="fight-inv-sidebar__title">🎒 Inventory</span>
        </div>

        <div className="fight-inv-sidebar__list">
          {/* Equipped Accessory */}
          <div className="fight-inv-sidebar__section-title">Equipped Accessory</div>
          <div className={`fight-inv-card ${!equippedAccessory ? 'fight-inv-card--empty' : 'fight-inv-card--accessory'}`}>
            <div className="fight-inv-card__icon-wrap">
              {equippedAccessory ? (
                <img src={equippedAccessory.img} className="fight-inv-card__img" alt="" />
              ) : (
                <span className="fight-inv-card__icon" style={{ opacity: 0.2 }}>🛡️</span>
              )}
            </div>
            <div className="fight-inv-card__info">
              <span className="fight-inv-card__name" style={{ color: equippedAccessory ? '#e5c185' : 'inherit' }}>
                {equippedAccessory ? equippedAccessory.name : 'Empty Slot'}
              </span>
              <span className="fight-inv-card__desc">
                {equippedAccessory ? (
                  <>
                    {equippedAccessory.effectType === 'maxHp' && `+${equippedAccessory.effectValue} Max HP`}
                    {equippedAccessory.effectType === 'regen' && `+${equippedAccessory.effectValue} HP/5s`}
                    {equippedAccessory.effectType === 'scavenger' && `+${equippedAccessory.effectValue}% Potion Drop`}
                    {equippedAccessory.effectType === 'resistance' && `-${equippedAccessory.effectValue}% Damage`}
                  </>
                ) : 'Defeat monsters for loot'}
              </span>
            </div>
          </div>

          {/* Equipped Mineral */}
          <div className="fight-inv-sidebar__section-title" style={{ marginTop: '8px' }}>Equipped Mineral</div>
          <div className={`fight-inv-card ${!equippedMineral ? 'fight-inv-card--empty' : 'fight-inv-card--mineral'}`}>
            <div className="fight-inv-card__icon-wrap">
              {equippedMineral ? (
                <img src={equippedMineral.img} className="fight-inv-card__img" alt="" />
              ) : (
                <span className="fight-inv-card__icon" style={{ opacity: 0.2 }}>💎</span>
              )}
            </div>
            <div className="fight-inv-card__info">
              <span className="fight-inv-card__name" style={{ color: equippedMineral ? '#00f2ff' : 'inherit' }}>
                {equippedMineral ? equippedMineral.name : 'Empty Slot'}
              </span>
              <span className="fight-inv-card__desc">
                {equippedMineral ? (
                  <>
                    {equippedMineral.effectType === 'critDamage' && `+${equippedMineral.effectValue}% Crit Intensity`}
                    {equippedMineral.effectType === 'xpBonus' && `+${equippedMineral.effectValue}% XP Gains`}
                    {equippedMineral.effectType === 'timeBonus' && `+${equippedMineral.effectValue}s Thinking Time`}
                    {equippedMineral.effectType === 'lifesteal' && `+${equippedMineral.effectValue} HP on Hit`}
                  </>
                ) : 'Crystals of ancient power'}
              </span>
            </div>
          </div>
          
          <div className="fight-inv-sidebar__section-title" style={{ marginTop: '8px' }}>Potions</div>
          {/* Speed Potion Card */}
          <div className={`fight-inv-card${speedPotionActive ? ' fight-inv-card--active-speed' : ''}${inventory.speed <= 0 ? ' fight-inv-card--empty' : ''}`}>
            <div className="fight-inv-card__icon-wrap" style={{ borderColor: POTION_INFO.speed.color }}>
              <img src={POTION_INFO.speed.img} className="fight-inv-card__img" alt="" />
            </div>
            <div className="fight-inv-card__info">
              <span className="fight-inv-card__name" style={{ color: POTION_INFO.speed.color }}>
                {POTION_INFO.speed.name}
              </span>
              <span className="fight-inv-card__desc">{POTION_INFO.speed.desc}</span>
              <span className="fight-inv-card__count">× {inventory.speed}</span>
            </div>
            <button
              className={`fight-inv-card__cast${speedPotionActive ? ' fight-inv-card__cast--active' : ''}`}
              onClick={useSpeedPotion}
              disabled={inventory.speed <= 0 || speedPotionActive || phase !== 'question'}
              id="potion-speed-btn"
            >
              {speedPotionActive ? `${speedPotionTimer}s` : 'Cast'}
            </button>
          </div>

          {/* Regen Potion Card */}
          <div className={`fight-inv-card${inventory.regen <= 0 ? ' fight-inv-card--empty' : ''}${regenFlash ? ' fight-inv-card--flash-regen' : ''}`}>
            <div className="fight-inv-card__icon-wrap" style={{ borderColor: POTION_INFO.regen.color }}>
              <img src={POTION_INFO.regen.img} className="fight-inv-card__img" alt="" />
            </div>
            <div className="fight-inv-card__info">
              <span className="fight-inv-card__name" style={{ color: POTION_INFO.regen.color }}>
                {POTION_INFO.regen.name}
              </span>
              <span className="fight-inv-card__desc">{POTION_INFO.regen.desc}</span>
              <span className="fight-inv-card__count">× {inventory.regen}</span>
            </div>
            <button
              className="fight-inv-card__cast"
              onClick={useRegenPotion}
              disabled={inventory.regen <= 0 || playerHp >= playerMaxHp || phase !== 'question'}
              id="potion-regen-btn"
            >
              {playerHp >= playerMaxHp ? 'MAX' : 'Cast'}
            </button>
          </div>

          {/* Clarity Potion Card */}
          <div className={`fight-inv-card${inventory.clarity <= 0 ? ' fight-inv-card--empty' : ''}`}>
            <div className="fight-inv-card__icon-wrap" style={{ borderColor: POTION_INFO.clarity.color }}>
              <img src={POTION_INFO.clarity.img} className="fight-inv-card__img" alt="" />
            </div>
            <div className="fight-inv-card__info">
              <span className="fight-inv-card__name" style={{ color: POTION_INFO.clarity.color }}>
                {POTION_INFO.clarity.name}
              </span>
              <span className="fight-inv-card__desc">{POTION_INFO.clarity.desc}</span>
              <span className="fight-inv-card__count">× {inventory.clarity}</span>
            </div>
            <button
              className="fight-inv-card__cast"
              onClick={useClarityPotion}
              disabled={inventory.clarity <= 0 || phase !== 'question' || !task || !task.options || task.options.length < 2 || (task.options.filter(o => o !== correctAnswer && !revealedWrongOptions.includes(o)).length === 0)}
              id="potion-clarity-btn"
            >
              Cast
            </button>
          </div>
        </div>

        {/* Active effects */}
        {speedPotionActive && (
          <div className="fight-inv-sidebar__active">
            <div className="fight-inv-active-effect">
              <img src={POTION_INFO.speed.img} className="fight-inv-active-effect__img" alt="" />
              <span className="fight-inv-active-effect__name">Speed</span>
              <span className="fight-inv-active-effect__timer">{speedPotionTimer}s</span>
              <div className="fight-inv-active-effect__bar">
                <div
                  className="fight-inv-active-effect__bar-fill"
                  style={{ width: `${(speedPotionTimer / 15) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </aside>
      
      {/* ── Flee Confirmation Modal ────────────────────────────────────── */}
      {showFleeConfirm && (
        <div className="fight-accessory-modal-overlay">
          <div className="fight-accessory-modal" style={{ width: '400px', textAlign: 'center' }}>
            <h3 className="fight-accessory-modal__title">Retreat?</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
              Are you sure you want to flee? You will lose all current progress in this quest.
            </p>
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
              <button 
                className="fight-btn fight-btn--ember" 
                onClick={onClose}
                style={{ padding: '12px 24px', flex: 1 }}
              >
                Flee
              </button>
              <button 
                className="fight-btn fight-btn--gold" 
                onClick={() => setShowFleeConfirm(false)}
                style={{ padding: '12px 24px', flex: 1 }}
              >
                Stay
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
