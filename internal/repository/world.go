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

// scanWorld scans all world columns (including character stats) into a World model.
func scanWorld(row interface{ Scan(...any) error }, w *models.World) error {
	return row.Scan(
		&w.ID, &w.UserID, &w.Name, &w.Description, &w.Tags,
		&w.CharacterXP, &w.CharacterMaxHealth, &w.CharacterCurrentHealth,
		&w.CreatedAt, &w.UpdatedAt,
	)
}

const worldColumns = `id, user_id, name, description, tags,
	character_xp, character_max_health, character_current_health,
	created_at, updated_at`

func (r *WorldRepository) ListByUser(ctx context.Context, userID string) ([]models.World, error) {
	q := `
		SELECT ` + worldColumns + `
		FROM worlds
		WHERE id IN (
			SELECT unnest(subscribed_worlds) FROM users WHERE id = $1
		)
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, q, userID)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.ListByUser: %w", err)
	}
	defer rows.Close()

	var result []models.World
	for rows.Next() {
		var w models.World
		if err := scanWorld(rows, &w); err != nil {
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
	q := `INSERT INTO worlds (user_id, name, description, tags)
		VALUES ($1, $2, $3, $4)
		RETURNING ` + worldColumns

	tags := req.Tags
	if tags == nil {
		tags = []string{}
	}
	w := &models.World{}
	err := scanWorld(r.pool.QueryRow(ctx, q, userID, req.Name, req.Description, tags), w)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.Create: %w", err)
	}
	return w, nil
}

func (r *WorldRepository) GetByID(ctx context.Context, worldID string) (*models.World, error) {
	q := `SELECT ` + worldColumns + ` FROM worlds WHERE id = $1`

	w := &models.World{}
	err := scanWorld(r.pool.QueryRow(ctx, q, worldID), w)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.GetByID: %w", err)
	}
	return w, nil
}

func (r *WorldRepository) Update(ctx context.Context, worldID string, req *models.UpdateWorldRequest) (*models.World, error) {
	q := `UPDATE worlds
		SET name = $1, description = $2, tags = $3
		WHERE id = $4
		RETURNING ` + worldColumns

	tags := req.Tags
	if tags == nil {
		tags = []string{}
	}
	w := &models.World{}
	err := scanWorld(r.pool.QueryRow(ctx, q, req.Name, req.Description, tags, worldID), w)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.Update: %w", err)
	}
	return w, nil
}

// AddXP increments character_xp by the given amount and returns the updated world.
func (r *WorldRepository) AddXP(ctx context.Context, worldID string, xp int) (*models.World, error) {
	q := `UPDATE worlds
		SET character_xp = character_xp + $1
		WHERE id = $2
		RETURNING ` + worldColumns

	w := &models.World{}
	err := scanWorld(r.pool.QueryRow(ctx, q, xp, worldID), w)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.AddXP: %w", err)
	}
	return w, nil
}

// TakeDamage decrements character_current_health (clamped to 0) and returns the updated world.
func (r *WorldRepository) TakeDamage(ctx context.Context, worldID string, damage int) (*models.World, error) {
	q := `UPDATE worlds
		SET character_current_health = GREATEST(0, character_current_health - $1)
		WHERE id = $2
		RETURNING ` + worldColumns

	w := &models.World{}
	err := scanWorld(r.pool.QueryRow(ctx, q, damage, worldID), w)
	if err != nil {
		return nil, fmt.Errorf("WorldRepository.TakeDamage: %w", err)
	}
	return w, nil
}
