package models

import "time"

// ─── Domain Models ───────────────────────────────────────────────────────────

type User struct {
	ID        string    `json:"id"`
	Username  string    `json:"username"`
	Email            string    `json:"email"`
	SubscribedWorlds []string  `json:"subscribed_worlds"`
	CreatedAt        time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type World struct {
	ID                    string    `json:"id"`
	UserID                string    `json:"user_id"`
	Name                  string    `json:"name"`
	Description           string    `json:"description"`
	Tags                  []string  `json:"tags"`
	CharacterXP           int       `json:"character_xp"`
	CharacterMaxHealth    int       `json:"character_max_health"`
	CharacterCurrentHealth int      `json:"character_current_health"`
	CreatedAt             time.Time `json:"created_at"`
	UpdatedAt             time.Time `json:"updated_at"`
}

type Theory struct {
	ID          string    `json:"id"`
	WorldID     string    `json:"world_id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Content     string    `json:"theory"` // json key kept as "theory" per API contract
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Biome struct {
	ID          string    `json:"id"`
	WorldID     string    `json:"world_id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Dungeon struct {
	ID          string    `json:"id"`
	BiomeID     string    `json:"biome_id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Quest struct {
	ID          string    `json:"id"`
	DungeonID   string    `json:"dungeon_id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Difficulty  int       `json:"difficulty"`
	Enemies     int       `json:"enemies"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

type Task struct {
	ID        string    `json:"id"`
	QuestID   string    `json:"quest_id"`
	Question  string    `json:"question"`
	Answer    string    `json:"-"` // never serialised to client
	Options   []string  `json:"options"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// ─── Request / Response DTOs ─────────────────────────────────────────────────

type RegisterRequest struct {
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type TokenResponse struct {
	Token string `json:"token"`
}

type CreateWorldRequest struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Tags        []string `json:"tags"`
}

type UpdateWorldRequest struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Tags        []string `json:"tags"`
}

type CreateTheoryRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Content     string `json:"theory"`
}

type CreateBiomeRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

type CreateDungeonRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
}

type CreateQuestRequest struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Difficulty  int    `json:"difficulty"`
	Enemies     int    `json:"enemies"`
}

type AnswerRequest struct {
	Answer string `json:"answer"`
}

type AnswerResponse struct {
	Correct               bool   `json:"correct"`
	Message               string `json:"message"`
	XPGained              int    `json:"xp_gained"`
	HealthLost            int    `json:"health_lost"`
	CorrectAnswer         string `json:"correct_answer,omitempty"`
	CharacterXP           int    `json:"character_xp"`
	CharacterCurrentHealth int   `json:"character_current_health"`
}

type ErrorResponse struct {
	Error string `json:"error"`
}
