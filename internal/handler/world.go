package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/Codecon-2026/vibekodery/internal/middleware"
	"github.com/Codecon-2026/vibekodery/internal/models"
	"github.com/Codecon-2026/vibekodery/internal/repository"
)

type WorldHandler struct {
	worlds *repository.WorldRepository
	users  *repository.UserRepository
}

func NewWorldHandler(worlds *repository.WorldRepository, users *repository.UserRepository) *WorldHandler {
	return &WorldHandler{worlds: worlds, users: users}
}

// Subscribe handles POST /api/{worldID}/subscribe
func (h *WorldHandler) Subscribe(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	worldID := chi.URLParam(r, "worldID")

	if err := h.users.Subscribe(r.Context(), userID, worldID); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to subscribe to world")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// List handles GET /api/worlds — returns all worlds for the authenticated user
func (h *WorldHandler) List(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)
	worlds, err := h.worlds.ListByUser(r.Context(), userID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch worlds")
		return
	}
	writeJSON(w, http.StatusOK, worlds)
}

// Create handles POST /api/worlds
func (h *WorldHandler) Create(w http.ResponseWriter, r *http.Request) {
	userID := middleware.GetUserID(r)

	var req models.CreateWorldRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Name == "" || req.Description == "" {
		writeError(w, http.StatusBadRequest, "name and description are required")
		return
	}

	world, err := h.worlds.Create(r.Context(), userID, &req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create world")
		return
	}

	// Auto-subscribe the creator
	_ = h.users.Subscribe(r.Context(), userID, world.ID)

	writeJSON(w, http.StatusCreated, world)
}

// Get handles GET /api/{worldID}
func (h *WorldHandler) Get(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")
	world, err := h.worlds.GetByID(r.Context(), worldID)
	if err != nil {
		writeError(w, http.StatusNotFound, "world not found")
		return
	}
	writeJSON(w, http.StatusOK, world)
}

// Update handles POST /api/{worldID}
func (h *WorldHandler) Update(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")

	var req models.UpdateWorldRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	world, err := h.worlds.Update(r.Context(), worldID, &req)
	if err != nil {
		writeError(w, http.StatusNotFound, "world not found or nothing to update")
		return
	}
	writeJSON(w, http.StatusOK, world)
}
