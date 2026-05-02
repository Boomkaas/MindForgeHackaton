// src/api.ts — Typed API client matching README.md contracts

const BASE = '/api'

export interface World {
  id: string
  user_id: string
  name: string
  description: string
  tags: string[]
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
  created_at: string
  updated_at: string
}

// Auto-login with the demo user seeded by fakedata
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

async function apiFetch<T>(path: string): Promise<T> {
  const token = await getToken()
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`GET ${path} → ${res.status}`)
  return res.json()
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
