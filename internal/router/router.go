package router

import (
	"github.com/go-chi/chi/v5"
	chiMiddleware "github.com/go-chi/chi/v5/middleware"

	"github.com/Codecon-2026/vibekodery/internal/handler"
	"github.com/Codecon-2026/vibekodery/internal/middleware"
)

func New(
	authH *handler.AuthHandler,
	userH *handler.UserHandler,
	worldH *handler.WorldHandler,
	theoryH *handler.TheoryHandler,
	biomeH *handler.BiomeHandler,
	dungeonH *handler.DungeonHandler,
	questH *handler.QuestHandler,
	taskH *handler.TaskHandler,
	jwtSecret string,
) *chi.Mux {
	r := chi.NewRouter()

	// Global middleware
	r.Use(chiMiddleware.Logger)
	r.Use(chiMiddleware.Recoverer)
	r.Use(chiMiddleware.RealIP)
	r.Use(chiMiddleware.RequestID)

	// ── Public routes ──────────────────────────────────────────────────────────
	r.Route("/api/auth", func(r chi.Router) {
		r.Post("/login", authH.Login)
		r.Post("/register", authH.Register)
	})

	// ── Protected routes ───────────────────────────────────────────────────────
	r.Group(func(r chi.Router) {
		r.Use(middleware.Auth(jwtSecret))

		// User
		r.Get("/api/user", userH.GetMe)

		// Worlds – list and create
		r.Get("/api/worlds", worldH.List)
		r.Post("/api/worlds", worldH.Create)

		// World CRUD by ID
		r.Route("/api/{worldID}", func(r chi.Router) {
			r.Get("/", worldH.Get)
			r.Post("/", worldH.Update)
			r.Post("/subscribe", worldH.Subscribe)
			r.Get("/world-boss/tasks", taskH.GlobalTasks)

			// Theory
			r.Get("/theory", theoryH.List)
			r.Post("/theory", theoryH.Create)

			// Biomes
			r.Get("/biomes", biomeH.List)
			r.Post("/biomes", biomeH.Create)

			// Biome by ID + nested
			r.Route("/{biomeID}", func(r chi.Router) {
				r.Get("/", biomeH.Get)

				// Dungeons
				r.Get("/dungeons", dungeonH.List)
				r.Post("/dungeons", dungeonH.Create)

				// Dungeon by ID + nested
				r.Route("/{dungeonID}", func(r chi.Router) {
					r.Get("/", dungeonH.Get)

					// Quests
					r.Get("/quests", questH.List)
					r.Post("/quests", questH.Create)

					// Quest by ID + nested tasks
					r.Route("/{questID}", func(r chi.Router) {
						r.Get("/random-task", taskH.RandomTask)
						r.Post("/{taskID}/answer", taskH.Answer)
					})
				})
			})
		})
	})

	return r
}
