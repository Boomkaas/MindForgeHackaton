# API Documentation

This document provides the JSON contracts for all API endpoints.
Auth endpoints use `POST` (not `GET`). All protected routes require a `Bearer` JWT token in the `Authorization` header.

---

## Authentication

### `POST /api/auth/register`
Registers a new user.

**Request Body:**
```json
{
  "username": "testuser",
  "email": "testuser@example.com",
  "password": "securepassword"
}
```

**Response (201 Created):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "username": "testuser",
  "email": "testuser@example.com",
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:00:00Z"
}
```

---

### `POST /api/auth/login`
Authenticates a user and returns a JWT token.

**Request Body:**
```json
{
  "username": "testuser",
  "password": "securepassword"
}
```

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## Users

> All routes below require `Authorization: Bearer <token>` header.

### `GET /api/user`
Retrieves the currently authenticated user's profile.

**Response (200 OK):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "username": "testuser",
  "email": "testuser@example.com",
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:00:00Z"
}
```

---

## Worlds

### `GET /api/worlds`
Returns all worlds owned by the authenticated user.

**Response (200 OK):**
```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "user_id": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Fantasy Realm",
    "description": "A world full of magic and dragons.",
    "tags": ["fantasy", "magic"],
    "character_xp": 0,
    "character_max_health": 100,
    "character_current_health": 100,
    "created_at": "2026-05-02T12:00:00Z",
    "updated_at": "2026-05-02T12:00:00Z"
  }
]
```

---

### `POST /api/worlds`
Creates a new world for the authenticated user.

**Request Body:**
```json
{
  "name": "Fantasy Realm",
  "description": "A world full of magic and dragons.",
  "tags": ["fantasy", "magic"]
}
```

**Response (201 Created):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "user_id": "123e4567-e89b-12d3-a456-426614174000",
  "name": "Fantasy Realm",
  "description": "A world full of magic and dragons.",
  "tags": ["fantasy", "magic"],
  "character_xp": 0,
  "character_max_health": 100,
  "character_current_health": 100,
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:00:00Z"
}
```

---

### `GET /api/{worldID}`
Retrieves a specific world by ID.

**Response (200 OK):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "user_id": "123e4567-e89b-12d3-a456-426614174000",
  "name": "Fantasy Realm",
  "description": "A world full of magic and dragons.",
  "tags": ["fantasy", "magic"],
  "character_xp": 300,
  "character_max_health": 100,
  "character_current_health": 80,
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:00:00Z"
}
```

---

### `POST /api/{worldID}`
Updates an existing world.

**Request Body:**
```json
{
  "name": "Fantasy Realm Updated",
  "description": "A world full of magic and dragons, updated.",
  "tags": ["fantasy", "magic", "dragons"]
}
```

**Response (200 OK):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "user_id": "123e4567-e89b-12d3-a456-426614174000",
  "name": "Fantasy Realm Updated",
  "description": "A world full of magic and dragons, updated.",
  "tags": ["fantasy", "magic", "dragons"],
  "character_xp": 300,
  "character_max_health": 100,
  "character_current_health": 80,
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:05:00Z"
}
```

---

## Theory

### `GET /api/{worldID}/theory`
Retrieves all theories for a world.

**Response (200 OK):**
```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174001",
    "world_id": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Magic System",
    "description": "Rules of magic",
    "theory": "Magic requires mana, which regenerates over time...",
    "created_at": "2026-05-02T12:00:00Z",
    "updated_at": "2026-05-02T12:00:00Z"
  }
]
```

---

### `POST /api/{worldID}/theory`
Creates a new theory for a world.

**Request Body:**
```json
{
  "name": "Magic System",
  "description": "Rules of magic",
  "theory": "Magic requires mana, which regenerates over time..."
}
```

**Response (201 Created):** *(same shape as a single theory object above)*

---

## Biomes

### `GET /api/{worldID}/biomes`
Retrieves all biomes for a world.

**Response (200 OK):**
```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174002",
    "world_id": "123e4567-e89b-12d3-a456-426614174000",
    "name": "Dark Forest",
    "description": "A dense, spooky forest filled with dangerous creatures.",
    "created_at": "2026-05-02T12:00:00Z",
    "updated_at": "2026-05-02T12:00:00Z"
  }
]
```

---

### `POST /api/{worldID}/biomes`
Creates a new biome in a world.

**Request Body:**
```json
{
  "name": "Dark Forest",
  "description": "A dense, spooky forest filled with dangerous creatures."
}
```

**Response (201 Created):** *(same shape as a single biome object above)*

---

### `GET /api/{worldID}/{biomeID}`
Retrieves a specific biome by ID.

**Response (200 OK):** *(same shape as a single biome object above)*

---

## Dungeons

### `GET /api/{worldID}/{biomeID}/dungeons`
Retrieves all dungeons within a biome.

**Response (200 OK):**
```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174003",
    "biome_id": "123e4567-e89b-12d3-a456-426614174002",
    "name": "Goblin Cave",
    "description": "A dark cave infested with goblins.",
    "created_at": "2026-05-02T12:00:00Z",
    "updated_at": "2026-05-02T12:00:00Z"
  }
]
```

---

### `POST /api/{worldID}/{biomeID}/dungeons`
Creates a new dungeon within a biome.

**Request Body:**
```json
{
  "name": "Goblin Cave",
  "description": "A dark cave infested with goblins."
}
```

**Response (201 Created):** *(same shape as a single dungeon object above)*

---

### `GET /api/{worldID}/{biomeID}/{dungeonID}`
Retrieves a specific dungeon by ID.

**Response (200 OK):** *(same shape as a single dungeon object above)*

---

## Quests

### `GET /api/{worldID}/{biomeID}/{dungeonID}/quests`
Retrieves all quests for a dungeon.

**Response (200 OK):**
```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174004",
    "dungeon_id": "123e4567-e89b-12d3-a456-426614174003",
    "name": "Slay the Goblin King",
    "description": "Find and defeat the Goblin King.",
    "difficulty": 5,
    "enemies": 15,
    "created_at": "2026-05-02T12:00:00Z",
    "updated_at": "2026-05-02T12:00:00Z"
  }
]
```

---

### `POST /api/{worldID}/{biomeID}/{dungeonID}/quests`
Creates a new quest for a dungeon.

**Request Body:**
```json
{
  "name": "Slay the Goblin King",
  "description": "Find and defeat the Goblin King.",
  "difficulty": 5,
  "enemies": 15
}
```

**Response (201 Created):** *(same shape as a single quest object above)*

---

## Tasks

### `GET /api/{worldID}/{biomeID}/{dungeonID}/{questID}/random-task`
Returns a randomly selected task for the quest. The `answer` field is **never** included in the response.

**Response (200 OK):**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174005",
  "quest_id": "123e4567-e89b-12d3-a456-426614174004",
  "question": "What is the capital of France?",
  "options": ["London", "Berlin", "Paris", "Madrid"],
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:00:00Z"
}
```

---

### `POST /api/{worldID}/{biomeID}/{dungeonID}/{questID}/{taskID}/answer`
Submits an answer for a task. Comparison is case-insensitive and trims whitespace.

On a **correct** answer the world character gains **+100 XP**.  
On an **incorrect** answer the world character loses **-10 health** (clamped to 0).

**Request Body:**
```json
{
  "answer": "Paris"
}
```

**Response (200 OK) — correct:**
```json
{
  "correct": true,
  "message": "Correct! You may proceed.",
  "xp_gained": 100,
  "health_lost": 0,
  "character_xp": 400,
  "character_current_health": 80
}
```

**Response (200 OK) — incorrect:**
```json
{
  "correct": false,
  "message": "Incorrect. Try again.",
  "xp_gained": 0,
  "health_lost": 10,
  "character_xp": 300,
  "character_current_health": 70
}
```
