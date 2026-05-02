package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Codecon-2026/vibekodery/internal/models"
)

type BiomeRepository struct {
	pool *pgxpool.Pool
}

func NewBiomeRepository(pool *pgxpool.Pool) *BiomeRepository {
	return &BiomeRepository{pool: pool}
}

func (r *BiomeRepository) ListByWorld(ctx context.Context, worldID string) ([]models.Biome, error) {
	const q = `
		SELECT id, world_id, name, description, created_at, updated_at
		FROM biomes WHERE world_id = $1
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, q, worldID)
	if err != nil {
		return nil, fmt.Errorf("BiomeRepository.ListByWorld: %w", err)
	}
	defer rows.Close()

	var result []models.Biome
	for rows.Next() {
		var b models.Biome
		if err := rows.Scan(&b.ID, &b.WorldID, &b.Name, &b.Description, &b.CreatedAt, &b.UpdatedAt); err != nil {
			return nil, fmt.Errorf("BiomeRepository.ListByWorld scan: %w", err)
		}
		result = append(result, b)
	}
	if result == nil {
		result = []models.Biome{}
	}
	return result, rows.Err()
}

func (r *BiomeRepository) GetByID(ctx context.Context, biomeID string) (*models.Biome, error) {
	const q = `
		SELECT id, world_id, name, description, created_at, updated_at
		FROM biomes WHERE id = $1`

	b := &models.Biome{}
	err := r.pool.QueryRow(ctx, q, biomeID).
		Scan(&b.ID, &b.WorldID, &b.Name, &b.Description, &b.CreatedAt, &b.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("BiomeRepository.GetByID: %w", err)
	}
	return b, nil
}

func (r *BiomeRepository) Create(ctx context.Context, worldID string, req *models.CreateBiomeRequest) (*models.Biome, error) {
	const q = `
		INSERT INTO biomes (world_id, name, description)
		VALUES ($1, $2, $3)
		RETURNING id, world_id, name, description, created_at, updated_at`

	b := &models.Biome{}
	err := r.pool.QueryRow(ctx, q, worldID, req.Name, req.Description).
		Scan(&b.ID, &b.WorldID, &b.Name, &b.Description, &b.CreatedAt, &b.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("BiomeRepository.Create: %w", err)
	}
	return b, nil
}
