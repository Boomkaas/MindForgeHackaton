# Vibekodery - Gamified Coding Platform

Vibekodery is a gamified learning platform designed for practicing programming skills through interactive worlds, quests, and boss encounters.

---

## Deployment Guide

This project uses a `Makefile` to orchestrate Docker containers for development and deployment.

### 1. Prerequisites
Ensure the following tools are installed on your system:
- **Docker** and **Docker Compose**
- **GNU Make**

### 2. Configuration
Initialize the environment configuration by copying the example file:
```bash
cp .env.example .env
```
Edit the `.env` file to configure database credentials, ports, and the JWT secret.

### 3. Service Initialization
To build and start all services (PostgreSQL, Backend, Frontend) in detached mode, execute:
```bash
make up
```

### 4. Database Migrations
After the initial service startup, apply the database schema migrations:
```bash
make migrate-up
```

### 5. Initial Data Loading (Optional)
To populate the database with sample worlds, biomes, and quests for testing purposes, run:
```bash
make fakedata
```

### 6. Service Termination
To stop and remove all project containers, use:
```bash
make down
```

### Available Make Commands
- `make up` — Builds and starts all services.
- `make down` — Stops and removes all services.
- `make migrate-up` — Applies all pending migrations.
- `make migrate-down` — Rolls back the last migration.
- `make migrate-create name=<name>` — Generates a new migration file with the specified name.
- `make fakedata` — Executes the Python script to populate the database with dummy data.
- `make postgres-up` — Starts the PostgreSQL service.
- `make backend-up` — Builds and starts the Go backend service.
- `make frontend-up` — Builds and starts the React frontend service.

---

## API Documentation

All protected routes require an `Authorization` header with a `Bearer <token>`.

### Authentication

#### `POST /api/auth/register`
Registers a new user account.
- **Request Body:** `{ "username": "...", "email": "...", "password": "..." }`
- **Response (201):** User object.

#### `POST /api/auth/login`
Authenticates a user and returns a session token.
- **Request Body:** `{ "username": "...", "password": "..." }`
- **Response (200):** `{ "token": "..." }`

---

### User Profile

#### `GET /api/user`
Retrieves the profile information of the currently authenticated user.

---

### Worlds

#### `GET /api/worlds`
Lists all worlds the user is subscribed to or has created.

#### `POST /api/worlds`
Creates a new world.
- **Request Body:** `{ "name": "...", "description": "...", "tags": ["..."] }`

#### `GET /api/{worldID}`
Retrieves detailed information for a specific world.

#### `POST /api/{worldID}`
Updates an existing world's metadata.

#### `POST /api/{worldID}/subscribe`
Subscribes the authenticated user to a specific world.

#### `GET /api/{worldID}/world-boss/tasks`
Retrieves 20 random global tasks for the World Boss encounter.

---

### Theory

#### `GET /api/{worldID}/theory`
Lists all theoretical materials associated with a world.

#### `POST /api/{worldID}/theory`
Creates a new theoretical material entry.

---

### Biomes

#### `GET /api/{worldID}/biomes`
Lists all biomes within a world.

#### `POST /api/{worldID}/biomes`
Creates a new biome.

#### `GET /api/{worldID}/{biomeID}`
Retrieves details for a specific biome.

---

### Dungeons

#### `GET /api/{worldID}/{biomeID}/dungeons`
Lists all dungeons within a biome.

#### `POST /api/{worldID}/{biomeID}/dungeons`
Creates a new dungeon.

#### `GET /api/{worldID}/{biomeID}/{dungeonID}`
Retrieves details for a specific dungeon.

---

### Quests

#### `GET /api/{worldID}/{biomeID}/{dungeonID}/quests`
Lists all quests available in a dungeon.

#### `POST /api/{worldID}/{biomeID}/{dungeonID}/quests`
Creates a new quest.

---

### Tasks and Combat

#### `GET /api/{worldID}/{biomeID}/{dungeonID}/{questID}/random-task`
Retrieves a randomly selected task for a quest.
*Note: If `questID` begins with `infinite-`, a task is randomly selected from the entire dungeon.*

#### `POST /api/{worldID}/{biomeID}/{dungeonID}/{questID}/{taskID}/answer`
Submits an answer for verification.
- **Request Body:** `{ "answer": "..." }`
- **Response (200):**
  ```json
  {
    "correct": boolean,
    "message": "string",
    "xp_gained": integer,
    "character_xp": integer,
    "correct_answer": "string" // Returned only on incorrect submission
  }
  ```
  *Correct answers grant +100 XP to the world character.*

---

## Technical Stack
- **Backend:** Go (chi, sqlx, PostgreSQL)
- **Frontend:** React, Vite, Vanilla CSS
- **Database:** PostgreSQL 18
- **Infrastructure:** Docker, Docker Compose, GNU Make
