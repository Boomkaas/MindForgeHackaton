package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/Codecon-2026/vibekodery/internal/models"
	"github.com/Codecon-2026/vibekodery/internal/repository"
)

type DungeonHandler struct {
	dungeons *repository.DungeonRepository
}

func NewDungeonHandler(dungeons *repository.DungeonRepository) *DungeonHandler {
	return &DungeonHandler{dungeons: dungeons}
}

// List handles GET /api/{worldID}/{biomeID}/dungeons
func (h *DungeonHandler) List(w http.ResponseWriter, r *http.Request) {
	biomeID := chi.URLParam(r, "biomeID")
	list, err := h.dungeons.ListByBiome(r.Context(), biomeID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch dungeons")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

// Create handles POST /api/{worldID}/{biomeID}/dungeons
func (h *DungeonHandler) Create(w http.ResponseWriter, r *http.Request) {
	biomeID := chi.URLParam(r, "biomeID")

	var req models.CreateDungeonRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Name == "" || req.Description == "" {
		writeError(w, http.StatusBadRequest, "name and description are required")
		return
	}

	dungeon, err := h.dungeons.Create(r.Context(), biomeID, &req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create dungeon")
		return
	}
	writeJSON(w, http.StatusCreated, dungeon)
}

// Get handles GET /api/{worldID}/{biomeID}/{dungeonID}
func (h *DungeonHandler) Get(w http.ResponseWriter, r *http.Request) {
	dungeonID := chi.URLParam(r, "dungeonID")
	dungeon, err := h.dungeons.GetByID(r.Context(), dungeonID)
	if err != nil {
		writeError(w, http.StatusNotFound, "dungeon not found")
		return
	}
	writeJSON(w, http.StatusOK, dungeon)
}
