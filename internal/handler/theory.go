package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/Codecon-2026/vibekodery/internal/models"
	"github.com/Codecon-2026/vibekodery/internal/repository"
)

type TheoryHandler struct {
	theories *repository.TheoryRepository
}

func NewTheoryHandler(theories *repository.TheoryRepository) *TheoryHandler {
	return &TheoryHandler{theories: theories}
}

// List handles GET /api/{worldID}/theory
func (h *TheoryHandler) List(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")
	list, err := h.theories.ListByWorld(r.Context(), worldID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch theories")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

// Create handles POST /api/{worldID}/theory
func (h *TheoryHandler) Create(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")

	var req models.CreateTheoryRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Name == "" || req.Description == "" {
		writeError(w, http.StatusBadRequest, "name and description are required")
		return
	}

	theory, err := h.theories.Create(r.Context(), worldID, &req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create theory")
		return
	}
	writeJSON(w, http.StatusCreated, theory)
}
