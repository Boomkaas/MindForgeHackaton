package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Codecon-2026/vibekodery/internal/models"
)

type WorldRepository struct {
	pool *pgxpool.Pool
}

func NewWorldRepository(pool *pgxpool.Pool) *WorldRepository {
	return &WorldRepository{pool: pool}
}

func (r *WorldRepository) ListByUser(ctx context.Context, userID string) ([]models.World, error) {
	const q = `
		SELECT id, user_id, name, description, tags, created_at, updated_at
		FROM worlds WHERE user_id = $1
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, q, userID)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.ListByUser: %w", err)
	}
	defer rows.Close()

	var result []models.World
	for rows.Next() {
		var w models.World
		if err := rows.Scan(&w.ID, &w.UserID, &w.Name, &w.Description, &w.Tags, &w.CreatedAt, &w.UpdatedAt); err != nil {
			return nil, fmt.Errorf("WorldRepository.ListByUser scan: %w", err)
		}
		result = append(result, w)
	}
	if result == nil {
		result = []models.World{}
	}
	return result, rows.Err()
}

func (r *WorldRepository) Create(ctx context.Context, userID string, req *models.CreateWorldRequest) (*models.World, error) {
	const q = `
		INSERT INTO worlds (user_id, name, description, tags)
		VALUES ($1, $2, $3, $4)
		RETURNING id, user_id, name, description, tags, created_at, updated_at`

	tags := req.Tags
	if tags == nil {
		tags = []string{}
	}
	w := &models.World{}
	err := r.pool.QueryRow(ctx, q, userID, req.Name, req.Description, tags).
		Scan(&w.ID, &w.UserID, &w.Name, &w.Description, &w.Tags, &w.CreatedAt, &w.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.Create: %w", err)
	}
	return w, nil
}

func (r *WorldRepository) GetByID(ctx context.Context, worldID string) (*models.World, error) {
	const q = `
		SELECT id, user_id, name, description, tags, created_at, updated_at
		FROM worlds WHERE id = $1`

	w := &models.World{}
	err := r.pool.QueryRow(ctx, q, worldID).
		Scan(&w.ID, &w.UserID, &w.Name, &w.Description, &w.Tags, &w.CreatedAt, &w.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.GetByID: %w", err)
	}
	return w, nil
}

func (r *WorldRepository) Update(ctx context.Context, worldID string, req *models.UpdateWorldRequest) (*models.World, error) {
	const q = `
		UPDATE worlds
		SET name = $1, description = $2, tags = $3
		WHERE id = $4
		RETURNING id, user_id, name, description, tags, created_at, updated_at`

	tags := req.Tags
	if tags == nil {
		tags = []string{}
	}
	w := &models.World{}
	err := r.pool.QueryRow(ctx, q, req.Name, req.Description, tags, worldID).
		Scan(&w.ID, &w.UserID, &w.Name, &w.Description, &w.Tags, &w.CreatedAt, &w.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.Update: %w", err)
	}
	return w, nil
}
