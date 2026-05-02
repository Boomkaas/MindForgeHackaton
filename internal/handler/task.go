package handler

import (
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"

	"github.com/Codecon-2026/vibekodery/internal/models"
	"github.com/Codecon-2026/vibekodery/internal/repository"
)

type TaskHandler struct {
	tasks *repository.TaskRepository
}

func NewTaskHandler(tasks *repository.TaskRepository) *TaskHandler {
	return &TaskHandler{tasks: tasks}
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
func (h *TaskHandler) Answer(w http.ResponseWriter, r *http.Request) {
	taskID := chi.URLParam(r, "taskID")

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
		resp.Message = "Correct! You may proceed."
	} else {
		resp.Message = "Incorrect. Try again."
	}

	writeJSON(w, http.StatusOK, resp)
}
