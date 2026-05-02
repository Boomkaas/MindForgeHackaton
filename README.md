# API Documentation

This document provides the JSON contracts for the API endpoints based on the `README.md` structure and the database schema in `migrations/000001_init.up.sql`.

## Authentication

### `GET /api/auth/login`
Authenticates a user and returns a token. Note: Typically, login is handled via `POST`, but documented as `GET` in the README.

**Request Body (if POST) or Query Params (if GET):**
```json
{
  "username": "testuser",
  "password": "securepassword"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

### `POST /api/auth/register`
*(Documented as GET in README, but conventionally a POST)*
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

## Users

### `GET /api/user`
Retrieves the currently authenticated user's profile.

**Response:**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "username": "testuser",
  "email": "testuser@example.com",
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:00:00Z"
}
```

## Worlds

### `GET /api/{world-id}`
Retrieves a specific world. 

**Response:**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "user_id": "123e4567-e89b-12d3-a456-426614174000",
  "name": "Fantasy Realm",
  "description": "A world full of magic and dragons.",
  "tags": ["fantasy", "magic", "dragons"],
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:00:00Z"
}
```

### `POST /api/{world-id}/`
Updates an existing world (or creates one, assuming standard REST semantics).

**Request Body:**
```json
{
  "name": "Fantasy Realm Updated",
  "description": "A world full of magic and dragons, updated.",
  "tags": ["fantasy", "magic", "dragons", "updated"]
}
```

**Response:**
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "user_id": "123e4567-e89b-12d3-a456-426614174000",
  "name": "Fantasy Realm Updated",
  "description": "A world full of magic and dragons, updated.",
  "tags": ["fantasy", "magic", "dragons", "updated"],
  "created_at": "2026-05-02T12:00:00Z",
  "updated_at": "2026-05-02T12:05:00Z"
}
```

## Theory

### `GET /api/{world-id}/theory`
Retrieves all theories associated with a specific world.

**Response:**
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

### `POST /api/{world-id}/theory/`
Creates a new theory for the specified world.

**Request Body:**
```json
{
  "name": "Magic System",
  "description": "Rules of magic",
  "theory": "Magic requires mana, which regenerates over time..."
}
```

**Response (201 Created):**
*(Returns the created theory object as in the GET response)*

## Biomes

### `GET /api/{world-id}/biomes`
Retrieves all biomes for a specific world.

**Response:**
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

### `POST /api/{world-id}/biomes/`
Creates a new biome in the specified world.

**Request Body:**
```json
{
  "name": "Dark Forest",
  "description": "A dense, spooky forest filled with dangerous creatures."
}
```

**Response (201 Created):**
*(Returns the created biome object)*

### `GET /api/{world-id}/{biome-id}`
Retrieves a specific biome by ID.

**Response:**
*(Returns the single biome object)*

## Dungeons

### `GET /api/{world-id}/{biome-id}/dungeons`
Retrieves all dungeons within a specific biome.

**Response:**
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

### `POST /api/{world-id}/{biome-id}/dungeons/`
Creates a new dungeon within a specific biome.

**Request Body:**
```json
{
  "name": "Goblin Cave",
  "description": "A dark cave infested with goblins."
}
```

**Response (201 Created):**
*(Returns the created dungeon object)*

### `GET /api/{world-id}/{biome-id}/{dungeon-id}`
Retrieves a specific dungeon by ID.

**Response:**
*(Returns the single dungeon object)*

## Quests

### `GET /api/{world-id}/{biome-id}/{dungeon-id}/quests`
Retrieves all quests for a specific dungeon.

**Response:**
```json
[
  {
    "id": "123e4567-e89b-12d3-a456-426614174004",
    "dungeon_id": "123e4567-e89b-12d3-a456-426614174003",
    "name": "Slay the Goblin King",
    "description": "Find and defeat the Goblin King at the end of the cave.",
    "difficulty": 5,
    "enemies": 15,
    "created_at": "2026-05-02T12:00:00Z",
    "updated_at": "2026-05-02T12:00:00Z"
  }
]
```

### `POST /api/{world-id}/{biome-id}/{dungeon-id}/quests/`
Creates a new quest for a specific dungeon.

**Request Body:**
```json
{
  "name": "Slay the Goblin King",
  "description": "Find and defeat the Goblin King at the end of the cave.",
  "difficulty": 5,
  "enemies": 15
}
```

**Response (201 Created):**
*(Returns the created quest object)*

## Tasks (Random Encounters / Puzzles)

### `GET /api/{world-id}/{biome-id}/{dungeon-id}/{quest-id}/random-task`
Retrieves a randomly selected task for the given quest.

**Response:**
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
*(Note: The `answer` field is excluded from the response to prevent cheating).*

### `POST /api/{world-id}/{biome-id}/{dungeon-id}/{quest-id}/{task-id}/answer`
Submits an answer to a specific task.

**Request Body:**
```json
{
  "answer": "Paris"
}
```

**Response:**
```json
{
  "correct": true,
  "message": "Correct! You may proceed."
}
```
*(If incorrect, `"correct": false`)*
