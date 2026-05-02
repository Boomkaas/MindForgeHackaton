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
	healthPerWrongAnswer  = 10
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
	task, err := h.tasks.GetRandom(r.Context(), questID)
	if err != nil {
		writeError(w, http.StatusNotFound, "no tasks found for this quest")
		return
	}
	// answer field is excluded via json:"-" on the model — safe to return directly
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
		resp.CharacterXP            = updated.CharacterXP
		resp.CharacterCurrentHealth = updated.CharacterCurrentHealth
	} else {
		resp.Message    = "Incorrect. Try again."
		resp.HealthLost = healthPerWrongAnswer

		updated, err := h.worlds.TakeDamage(r.Context(), worldID, healthPerWrongAnswer)
		if err != nil {
			writeError(w, http.StatusInternalServerError, "failed to update character health")
			return
		}
		resp.CharacterXP            = updated.CharacterXP
		resp.CharacterCurrentHealth = updated.CharacterCurrentHealth
		resp.CorrectAnswer          = task.Answer
	}

	writeJSON(w, http.StatusOK, resp)
}
