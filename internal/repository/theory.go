package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Codecon-2026/vibekodery/internal/models"
)

type TheoryRepository struct {
	pool *pgxpool.Pool
}

func NewTheoryRepository(pool *pgxpool.Pool) *TheoryRepository {
	return &TheoryRepository{pool: pool}
}

func (r *TheoryRepository) ListByWorld(ctx context.Context, worldID string) ([]models.Theory, error) {
	const q = `
		SELECT id, world_id, name, description, content, created_at, updated_at
		FROM theories WHERE world_id = $1
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, q, worldID)
	if err != nil {
		return nil, fmt.Errorf("TheoryRepository.ListByWorld: %w", err)
	}
	defer rows.Close()

	var result []models.Theory
	for rows.Next() {
		var t models.Theory
		if err := rows.Scan(&t.ID, &t.WorldID, &t.Name, &t.Description, &t.Content, &t.CreatedAt, &t.UpdatedAt); err != nil {
			return nil, fmt.Errorf("TheoryRepository.ListByWorld scan: %w", err)
		}
		result = append(result, t)
	}
	if result == nil {
		result = []models.Theory{}
	}
	return result, rows.Err()
}

func (r *TheoryRepository) Create(ctx context.Context, worldID string, req *models.CreateTheoryRequest) (*models.Theory, error) {
	const q = `
		INSERT INTO theories (world_id, name, description, content)
		VALUES ($1, $2, $3, $4)
		RETURNING id, world_id, name, description, content, created_at, updated_at`

	t := &models.Theory{}
	err := r.pool.QueryRow(ctx, q, worldID, req.Name, req.Description, req.Content).
		Scan(&t.ID, &t.WorldID, &t.Name, &t.Description, &t.Content, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("TheoryRepository.Create: %w", err)
	}
	return t, nil
}
