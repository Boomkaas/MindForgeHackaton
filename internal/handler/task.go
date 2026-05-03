package handler

import (
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"

	"github.com/Codecon-2026/vibekodery/internal/models"
	"github.com/Codecon-2026/vibekodery/internal/repository"
)

const (
	xpPerCorrectAnswer    = 100
)

type TaskHandler struct {
	tasks  *repository.TaskRepository
	worlds *repository.WorldRepository
}

func NewTaskHandler(tasks *repository.TaskRepository, worlds *repository.WorldRepository) *TaskHandler {
	return &TaskHandler{tasks: tasks, worlds: worlds}
}

// RandomTask handles GET /api/{worldID}/{biomeID}/{dungeonID}/{questID}/random-task
func (h *TaskHandler) RandomTask(w http.ResponseWriter, r *http.Request) {
	questID := chi.URLParam(r, "questID")
	var task *models.Task
	var err error

	if strings.HasPrefix(questID, "infinite-") {
		dungeonID := strings.TrimPrefix(questID, "infinite-")
		task, err = h.tasks.GetRandomFromDungeon(r.Context(), dungeonID)
	} else {
		task, err = h.tasks.GetRandom(r.Context(), questID)
	}

	if err != nil {
		writeError(w, http.StatusNotFound, "no tasks found")
		return
	}
	writeJSON(w, http.StatusOK, task)
}

// Answer handles POST /api/{worldID}/{biomeID}/{dungeonID}/{questID}/{taskID}/answer
// Correct answer: +100 XP to the world's character.
// Wrong answer:   -10 health from the world's character (clamped to 0).
func (h *TaskHandler) Answer(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")
	taskID  := chi.URLParam(r, "taskID")

	var req models.AnswerRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Answer == "" {
		writeError(w, http.StatusBadRequest, "answer is required")
		return
	}

	task, err := h.tasks.GetByID(r.Context(), taskID)
	if err != nil {
		writeError(w, http.StatusNotFound, "task not found")
		return
	}

	correct := strings.EqualFold(strings.TrimSpace(req.Answer), strings.TrimSpace(task.Answer))

	resp := models.AnswerResponse{Correct: correct}

	if correct {
		resp.Message  = "Correct! You may proceed."
		resp.XPGained = xpPerCorrectAnswer

		updated, err := h.worlds.AddXP(r.Context(), worldID, xpPerCorrectAnswer)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "failed to update character XP")
			return
		}
		resp.CharacterXP = updated.CharacterXP
	} else {
		resp.Message       = "Incorrect. Try again."
		resp.CorrectAnswer = task.Answer

		// We still need to fetch the world to get the current XP (or we could just return the old XP)
		world, err := h.worlds.GetByID(r.Context(), worldID)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "failed to fetch world info")
			return
		}
		resp.CharacterXP = world.CharacterXP
	}

	writeJSON(w, http.StatusOK, resp)
}
// GlobalTasks handles GET /api/{worldID}/world-boss/tasks
func (h *TaskHandler) GlobalTasks(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")
	tasks, err := h.tasks.GetRandomFromWorld(r.Context(), worldID, 20)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch world boss tasks")
		return
	}
	writeJSON(w, http.StatusOK, tasks)
}
