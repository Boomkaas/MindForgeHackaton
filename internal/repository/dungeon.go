package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Codecon-2026/vibekodery/internal/models"
)

type DungeonRepository struct {
	pool *pgxpool.Pool
}

func NewDungeonRepository(pool *pgxpool.Pool) *DungeonRepository {
	return &DungeonRepository{pool: pool}
}

func (r *DungeonRepository) ListByBiome(ctx context.Context, biomeID string) ([]models.Dungeon, error) {
	const q = `
		SELECT id, biome_id, name, description, created_at, updated_at
		FROM dungeons WHERE biome_id = $1
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, q, biomeID)
	if err != nil {
		return nil, fmt.Errorf("DungeonRepository.ListByBiome: %w", err)
	}
	defer rows.Close()

	var result []models.Dungeon
	for rows.Next() {
		var d models.Dungeon
		if err := rows.Scan(&d.ID, &d.BiomeID, &d.Name, &d.Description, &d.CreatedAt, &d.UpdatedAt); err != nil {
			return nil, fmt.Errorf("DungeonRepository.ListByBiome scan: %w", err)
		}
		result = append(result, d)
	}
	if result == nil {
		result = []models.Dungeon{}
	}
	return result, rows.Err()
}

func (r *DungeonRepository) GetByID(ctx context.Context, dungeonID string) (*models.Dungeon, error) {
	const q = `
		SELECT id, biome_id, name, description, created_at, updated_at
		FROM dungeons WHERE id = $1`

	d := &models.Dungeon{}
	err := r.pool.QueryRow(ctx, q, dungeonID).
		Scan(&d.ID, &d.BiomeID, &d.Name, &d.Description, &d.CreatedAt, &d.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("DungeonRepository.GetByID: %w", err)
	}
	return d, nil
}

func (r *DungeonRepository) Create(ctx context.Context, biomeID string, req *models.CreateDungeonRequest) (*models.Dungeon, error) {
	const q = `
		INSERT INTO dungeons (biome_id, name, description)
		VALUES ($1, $2, $3)
		RETURNING id, biome_id, name, description, created_at, updated_at`

	d := &models.Dungeon{}
	err := r.pool.QueryRow(ctx, q, biomeID, req.Name, req.Description).
		Scan(&d.ID, &d.BiomeID, &d.Name, &d.Description, &d.CreatedAt, &d.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("DungeonRepository.Create: %w", err)
	}
	return d, nil
}
