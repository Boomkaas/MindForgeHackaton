// src/api.ts — Typed API client matching README.md contracts

const BASE = '/api'

export interface World {
  id: string
  user_id: string
  name: string
  description: string
  tags: string[]
  character_xp: number
  created_at: string
  updated_at: string
}

export interface Theory {
  id: string
  world_id: string
  name: string
  description: string
  theory: string
  created_at: string
  updated_at: string
}

export interface Biome {
  id: string
  world_id: string
  name: string
  description: string
  created_at: string
  updated_at: string
}

export interface Dungeon {
  id: string
  biome_id: string
  name: string
  description: string
  created_at: string
  updated_at: string
}

export interface Quest {
  id: string
  dungeon_id: string
  name: string
  description: string
  difficulty: number
  enemies: number
  created_at: string
  updated_at: string
}

export interface Task {
  id: string
  quest_id: string
  question: string
  options: string[]
  correct_answer?: string
  created_at: string
  updated_at: string
}

// ── Public auth helpers (used by AuthPage) ────────────────────────────────

export async function loginUser(username: string, password: string): Promise<string> {
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (!res.ok) throw new Error('Invalid username or password.')
  const { token } = await res.json()
  return token
}

export async function registerUser(username: string, email: string, password: string): Promise<void> {
  const res = await fetch(`${BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, email, password }),
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.message ?? 'Registration failed.')
  }
}

// ── Internal token retrieval (falls back to sessionStorage) ───────────────
const DEMO_USER = { username: 'hero_alice', password: 'password123' }

async function getToken(): Promise<string> {
  const cached = sessionStorage.getItem('vk_token')
  if (cached) return cached
  const res = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(DEMO_USER),
  })
  if (!res.ok) throw new Error('Auto-login failed — run `make fakedata` first')
  const { token } = await res.json()
  sessionStorage.setItem('vk_token', token)
  return token
}

async function apiFetch<T>(path: string, retry = true): Promise<T> {
  const token = await getToken()
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  // Stale token (e.g. after make fakedata wipes the DB) → evict & retry once
  if (res.status === 401 && retry) {
    sessionStorage.removeItem('vk_token')
    return apiFetch<T>(path, false)
  }
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`)
  const data = await res.json()
  
  // Ghost token check: if DB was wiped by fakedata, our token is valid but we have 0 worlds.
  if (path === '/worlds' && Array.isArray(data) && data.length === 0 && retry) {
    sessionStorage.removeItem('vk_token')
    return apiFetch<T>(path, false)
  }
  
  return data
}

// GET /api/worlds — lists all worlds for the authed user
export async function fetchWorlds(): Promise<World[]> {
  return apiFetch<World[]>('/worlds')
}

export async function fetchBiomes(worldId: string): Promise<Biome[]> {
  return apiFetch<Biome[]>(`/${worldId}/biomes`)
}

export async function fetchDungeons(worldId: string, biomeId: string): Promise<Dungeon[]> {
  return apiFetch<Dungeon[]>(`/${worldId}/${biomeId}/dungeons`)
}

export async function fetchQuests(worldId: string, biomeId: string, dungeonId: string): Promise<Quest[]> {
  return apiFetch<Quest[]>(`/${worldId}/${biomeId}/${dungeonId}/quests`)
}

export async function fetchRandomTask(
  worldId: string, biomeId: string, dungeonId: string, questId: string
): Promise<Task> {
  return apiFetch<Task>(`/${worldId}/${biomeId}/${dungeonId}/${questId}/random-task`)
}

export async function fetchTheories(worldId: string): Promise<Theory[]> {
  return apiFetch<Theory[]>(`/${worldId}/theory`)
}

export interface AnswerResult {
  correct: boolean
  message: string
  xp_gained: number
  correct_answer?: string
  character_xp: number
}

export async function submitAnswer(
  worldId: string,
  biomeId: string,
  dungeonId: string,
  questId: string,
  taskId: string,
  answer: string,
): Promise<AnswerResult> {
  const token = await getToken()
  const res = await fetch(
    `${BASE}/${worldId}/${biomeId}/${dungeonId}/${questId}/${taskId}/answer`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ answer }),
    },
  )
  if (!res.ok) throw new Error(`POST answer → ${res.status}`)
  return res.json()
}
export async function fetchWorldBossTasks(worldId: string): Promise<Task[]> {
  return apiFetch<Task[]>(`/${worldId}/world-boss/tasks`)
}
