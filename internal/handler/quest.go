package handler

import (
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/Codecon-2026/vibekodery/internal/models"
	"github.com/Codecon-2026/vibekodery/internal/repository"
)

type QuestHandler struct {
	quests *repository.QuestRepository
}

func NewQuestHandler(quests *repository.QuestRepository) *QuestHandler {
	return &QuestHandler{quests: quests}
}

// List handles GET /api/{worldID}/{biomeID}/{dungeonID}/quests
func (h *QuestHandler) List(w http.ResponseWriter, r *http.Request) {
	dungeonID := chi.URLParam(r, "dungeonID")
	list, err := h.quests.ListByDungeon(r.Context(), dungeonID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to fetch quests")
		return
	}
	writeJSON(w, http.StatusOK, list)
}

// Create handles POST /api/{worldID}/{biomeID}/{dungeonID}/quests
func (h *QuestHandler) Create(w http.ResponseWriter, r *http.Request) {
	dungeonID := chi.URLParam(r, "dungeonID")

	var req models.CreateQuestRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Name == "" || req.Description == "" {
		writeError(w, http.StatusBadRequest, "name and description are required")
		return
	}

	quest, err := h.quests.Create(r.Context(), dungeonID, &req)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create quest")
		return
	}
	writeJSON(w, http.StatusCreated, quest)
}
