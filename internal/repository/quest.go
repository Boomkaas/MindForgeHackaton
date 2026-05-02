package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Codecon-2026/vibekodery/internal/models"
)

type QuestRepository struct {
	pool *pgxpool.Pool
}

func NewQuestRepository(pool *pgxpool.Pool) *QuestRepository {
	return &QuestRepository{pool: pool}
}

func (r *QuestRepository) ListByDungeon(ctx context.Context, dungeonID string) ([]models.Quest, error) {
	const q = `
		SELECT id, dungeon_id, name, description, difficulty, enemies, created_at, updated_at
		FROM quests WHERE dungeon_id = $1
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, q, dungeonID)
	if err != nil {
		return nil, fmt.Errorf("QuestRepository.ListByDungeon: %w", err)
	}
	defer rows.Close()

	var result []models.Quest
	for rows.Next() {
		var qu models.Quest
		if err := rows.Scan(&qu.ID, &qu.DungeonID, &qu.Name, &qu.Description, &qu.Difficulty, &qu.Enemies, &qu.CreatedAt, &qu.UpdatedAt); err != nil {
			return nil, fmt.Errorf("QuestRepository.ListByDungeon scan: %w", err)
		}
		result = append(result, qu)
	}
	if result == nil {
		result = []models.Quest{}
	}
	return result, rows.Err()
}

func (r *QuestRepository) Create(ctx context.Context, dungeonID string, req *models.CreateQuestRequest) (*models.Quest, error) {
	const q = `
		INSERT INTO quests (dungeon_id, name, description, difficulty, enemies)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, dungeon_id, name, description, difficulty, enemies, created_at, updated_at`

	qu := &models.Quest{}
	err := r.pool.QueryRow(ctx, q, dungeonID, req.Name, req.Description, req.Difficulty, req.Enemies).
		Scan(&qu.ID, &qu.DungeonID, &qu.Name, &qu.Description, &qu.Difficulty, &qu.Enemies, &qu.CreatedAt, &qu.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("QuestRepository.Create: %w", err)
	}
	return qu, nil
}
