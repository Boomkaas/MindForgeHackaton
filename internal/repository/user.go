package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Codecon-2026/vibekodery/internal/models"
)

type UserRepository struct {
	pool *pgxpool.Pool
}

func NewUserRepository(pool *pgxpool.Pool) *UserRepository {
	return &UserRepository{pool: pool}
}

func (r *UserRepository) Create(ctx context.Context, username, email, hashedPassword string) (*models.User, error) {
	const q = `
		INSERT INTO users (username, email, password)
		VALUES ($1, $2, $3)
		RETURNING id, username, email, subscribed_worlds, created_at, updated_at`

	u := &models.User{}
	err := r.pool.QueryRow(ctx, q, username, email, hashedPassword).
		Scan(&u.ID, &u.Username, &u.Email, &u.SubscribedWorlds, &u.CreatedAt, &u.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("UserRepository.Create: %w", err)
	}
	return u, nil
}

func (r *UserRepository) GetByUsername(ctx context.Context, username string) (*models.User, string, error) {
	const q = `
		SELECT id, username, email, password, subscribed_worlds, created_at, updated_at
		FROM users WHERE username = $1`

	u := &models.User{}
	var hashed string
	err := r.pool.QueryRow(ctx, q, username).
		Scan(&u.ID, &u.Username, &u.Email, &hashed, &u.SubscribedWorlds, &u.CreatedAt, &u.UpdatedAt)
	if err != nil {
		return nil, "", fmt.Errorf("UserRepository.GetByUsername: %w", err)
	}
	return u, hashed, nil
}

func (r *UserRepository) GetByID(ctx context.Context, id string) (*models.User, error) {
	const q = `
		SELECT id, username, email, subscribed_worlds, created_at, updated_at
		FROM users WHERE id = $1`

	u := &models.User{}
	err := r.pool.QueryRow(ctx, q, id).
		Scan(&u.ID, &u.Username, &u.Email, &u.SubscribedWorlds, &u.CreatedAt, &u.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("UserRepository.GetByID: %w", err)
	}
	return u, nil
}
func (r *UserRepository) Subscribe(ctx context.Context, userID, worldID string) error {
	const q = `
		UPDATE users
		SET subscribed_worlds = ARRAY_APPEND(subscribed_worlds, $1)
		WHERE id = $2 AND NOT ($1 = ANY(subscribed_worlds))`

	_, err := r.pool.Exec(ctx, q, worldID, userID)
	if err != nil {
		return fmt.Errorf("UserRepository.Subscribe: %w", err)
	}
	return nil
}
