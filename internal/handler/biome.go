package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/Codecon-2026/vibekodery/internal/models"
	"github.com/Codecon-2026/vibekodery/internal/repository"
)

type BiomeHandler struct {
	biomes *repository.BiomeRepository
}

func NewBiomeHandler(biomes *repository.BiomeRepository) *BiomeHandler {
	return &BiomeHandler{biomes: biomes}
}

// List handles GET /api/{worldID}/biomes
func (h *BiomeHandler) List(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")
	list, err := h.biomes.ListByWorld(r.Context(), worldID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch biomes")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

// Create handles POST /api/{worldID}/biomes
func (h *BiomeHandler) Create(w http.ResponseWriter, r *http.Request) {
	worldID := chi.URLParam(r, "worldID")

	var req models.CreateBiomeRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Name == "" || req.Description == "" {
		writeError(w, http.StatusBadRequest, "name and description are required")
		return
	}

	biome, err := h.biomes.Create(r.Context(), worldID, &req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create biome")
		return
	}
	writeJSON(w, http.StatusCreated, biome)
}

// Get handles GET /api/{worldID}/{biomeID}
func (h *BiomeHandler) Get(w http.ResponseWriter, r *http.Request) {
	biomeID := chi.URLParam(r, "biomeID")
	biome, err := h.biomes.GetByID(r.Context(), biomeID)
	if err != nil {
		writeError(w, http.StatusNotFound, "biome not found")
		return
	}
	writeJSON(w, http.StatusOK, biome)
}
