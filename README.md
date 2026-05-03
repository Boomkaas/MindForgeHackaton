## Operations Guide

### Deployment
To initialize the environment and start the services, execute the following sequence:

1. **Environment Setup:**
   ```bash
   cp .env.example .env
   ```
2. **Service Initialization:**
   ```bash
   make up
   ```
3. **Database Migration:**
   ```bash
   make migrate-up
   ```
4. **Data Seeding (Optional):**
   ```bash
   make fakedata
   ```

### Command Reference
| Command | Action |
| :--- | :--- |
| `make up` | Build and start all services in detached mode |
| `make down` | Stop and remove all service containers |
| `make migrate-up` | Apply pending database migrations |
| `make migrate-down` | Roll back the most recent migration |
| `make migrate-create name=<name>` | Generate a new SQL migration file |
| `make fakedata` | Populate the database with sample content |
| `make postgres-up` | Start the PostgreSQL container only |
| `make backend-up` | Build and start the Go backend |
| `make frontend-up` | Build and start the React frontend |

---

## API Reference

All protected endpoints require an `Authorization: Bearer <token>` header.

### Authentication
| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/auth/register` | `POST` | Register a new user account |
| `/api/auth/login` | `POST` | Authenticate and retrieve a JWT |
| `/api/user` | `GET` | Retrieve the current user's profile |

### World & Character Management
| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/worlds` | `GET` | List worlds associated with the user |
| `/api/worlds` | `POST` | Create a new world |
| `/api/{worldID}` | `GET` | Get detailed world information |
| `/api/{worldID}` | `POST` | Update world metadata |
| `/api/{worldID}/subscribe` | `POST` | Subscribe user to a world |
| `/api/{worldID}/world-boss/tasks` | `GET` | Get 20 tasks for World Boss combat |

### Content Discovery
| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/{worldID}/theory` | `GET` | List theoretical materials |
| `/api/{worldID}/theory` | `POST` | Add a theory entry |
| `/api/{worldID}/biomes` | `GET` | List biomes in a world |
| `/api/{worldID}/biomes` | `POST` | Create a biome |
| `/api/{worldID}/{biomeID}/dungeons` | `GET` | List dungeons in a biome |
| `/api/{worldID}/{biomeID}/dungeons` | `POST` | Create a dungeon |
| `/api/{worldID}/{biomeID}/{dungeonID}/quests` | `GET` | List quests in a dungeon |
| `/api/{worldID}/{biomeID}/{dungeonID}/quests` | `POST` | Create a quest |

### Combat & Task Mechanics
| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/{worldID}/{biomeID}/{dungeonID}/{questID}/random-task` | `GET` | Fetch a random task for a quest |
| `/api/{worldID}/{biomeID}/{dungeonID}/{questID}/{taskID}/answer` | `POST` | Submit an answer for verification |

#### Task Notes
- **Infinite Mode:** Prefix `questID` with `infinite-` to retrieve tasks from the entire dungeon scope.
- **Scoring:** Correct answers grant **+100 XP** to the character associated with the world.
- **Validation:** Answers are compared case-insensitively with whitespace trimming.

---

## Technical Architecture
- **Backend:** Go (chi router, sqlx)
- **Frontend:** React, Vite, Vanilla CSS
- **Database:** PostgreSQL 18.1
- **Orchestration:** Docker, GNU Make
