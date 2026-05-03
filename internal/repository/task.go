package repository

import (
	"context"
	"fmt"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/Codecon-2026/vibekodery/internal/models"
)

type TaskRepository struct {
	pool *pgxpool.Pool
}

func NewTaskRepository(pool *pgxpool.Pool) *TaskRepository {
	return &TaskRepository{pool: pool}
}

// GetRandom picks a random task from the given quest, returning the answer for internal use only.
func (r *TaskRepository) GetRandom(ctx context.Context, questID string) (*models.Task, error) {
	const q = `
		SELECT id, quest_id, question, answer, options, created_at, updated_at
		FROM tasks
		WHERE quest_id = $1
		ORDER BY random()
		LIMIT 1`

	t := &models.Task{}
	err := r.pool.QueryRow(ctx, q, questID).
		Scan(&t.ID, &t.QuestID, &t.Question, &t.Answer, &t.Options, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("TaskRepository.GetRandom: %w", err)
	}
	return t, nil
}

// GetRandomFromDungeon picks a random task from any quest in the given dungeon.
func (r *TaskRepository) GetRandomFromDungeon(ctx context.Context, dungeonID string) (*models.Task, error) {
	const q = `
		SELECT t.id, t.quest_id, t.question, t.answer, t.options, t.created_at, t.updated_at
		FROM tasks t
		JOIN quests q ON t.quest_id = q.id
		WHERE q.dungeon_id = $1
		ORDER BY random()
		LIMIT 1`

	t := &models.Task{}
	err := r.pool.QueryRow(ctx, q, dungeonID).
		Scan(&t.ID, &t.QuestID, &t.Question, &t.Answer, &t.Options, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("TaskRepository.GetRandomFromDungeon: %w", err)
	}
	return t, nil
}

// GetByID fetches a task including its answer (for answer checking).
func (r *TaskRepository) GetByID(ctx context.Context, taskID string) (*models.Task, error) {
	const q = `
		SELECT id, quest_id, question, answer, options, created_at, updated_at
		FROM tasks WHERE id = $1`

	t := &models.Task{}
	err := r.pool.QueryRow(ctx, q, taskID).
		Scan(&t.ID, &t.QuestID, &t.Question, &t.Answer, &t.Options, &t.CreatedAt, &t.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("TaskRepository.GetByID: %w", err)
	}
	return t, nil
}

// GetRandomFromWorld picks a list of random tasks from a specific world.
func (r *TaskRepository) GetRandomFromWorld(ctx context.Context, worldID string, limit int) ([]models.Task, error) {
	const q = `
		SELECT t.id, t.quest_id, t.question, t.answer, t.options, t.created_at, t.updated_at
		FROM tasks t
		JOIN quests q ON t.quest_id = q.id
		JOIN dungeons d ON q.dungeon_id = d.id
		JOIN biomes b ON d.biome_id = b.id
		WHERE b.world_id = $1
		ORDER BY random()
		LIMIT $2`

	rows, err := r.pool.Query(ctx, q, worldID, limit)
	if err != nil {
		return nil, fmt.Errorf("TaskRepository.GetRandomFromWorld: %w", err)
	}
	defer rows.Close()

	var tasks []models.Task
	for rows.Next() {
		var t models.Task
		err := rows.Scan(&t.ID, &t.QuestID, &t.Question, &t.Answer, &t.Options, &t.CreatedAt, &t.UpdatedAt)
		if err != nil {
			return nil, fmt.Errorf("TaskRepository.GetRandomFromWorld.Scan: %w", err)
		}
		tasks = append(tasks, t)
	}
	return tasks, nil
}
