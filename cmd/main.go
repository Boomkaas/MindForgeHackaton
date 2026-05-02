package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/joho/godotenv"

	"github.com/Codecon-2026/vibekodery/internal/config"
	"github.com/Codecon-2026/vibekodery/internal/db"
	"github.com/Codecon-2026/vibekodery/internal/handler"
	"github.com/Codecon-2026/vibekodery/internal/repository"
	"github.com/Codecon-2026/vibekodery/internal/router"
)

func main() {
	// Load .env (best-effort; Docker passes env vars directly)
	_ = godotenv.Load()

	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("config: %v", err)
	}

	ctx := context.Background()
	pool, err := db.NewPool(ctx, cfg.DSN())
	if err != nil {
		log.Fatalf("db: %v", err)
	}
	defer pool.Close()

	// ── Repositories ──────────────────────────────────────────────────────────
	userRepo    := repository.NewUserRepository(pool)
	worldRepo   := repository.NewWorldRepository(pool)
	theoryRepo  := repository.NewTheoryRepository(pool)
	biomeRepo   := repository.NewBiomeRepository(pool)
	dungeonRepo := repository.NewDungeonRepository(pool)
	questRepo   := repository.NewQuestRepository(pool)
	taskRepo    := repository.NewTaskRepository(pool)

	// ── Handlers ──────────────────────────────────────────────────────────────
	authH    := handler.NewAuthHandler(userRepo, cfg.JWTSecret, cfg.JWTExpirationHours)
	userH    := handler.NewUserHandler(userRepo)
	worldH   := handler.NewWorldHandler(worldRepo, userRepo)
	theoryH  := handler.NewTheoryHandler(theoryRepo)
	biomeH   := handler.NewBiomeHandler(biomeRepo)
	dungeonH := handler.NewDungeonHandler(dungeonRepo)
	questH   := handler.NewQuestHandler(questRepo)
	taskH    := handler.NewTaskHandler(taskRepo, worldRepo)

	// ── Router ────────────────────────────────────────────────────────────────
	r := router.New(authH, userH, worldH, theoryH, biomeH, dungeonH, questH, taskH, cfg.JWTSecret)

	// ── Server ────────────────────────────────────────────────────────────────
	addr := fmt.Sprintf("%s:%s", cfg.ServerHost, cfg.ServerPort)
	srv := &http.Server{
		Addr:         addr,
		Handler:      r,
		ReadTimeout:  time.Duration(cfg.ReadTimeout) * time.Second,
		WriteTimeout: time.Duration(cfg.WriteTimeout) * time.Second,
		IdleTimeout:  time.Duration(cfg.IdleTimeout) * time.Second,
	}

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)

	go func() {
		log.Printf("server listening on %s", addr)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server: %v", err)
		}
	}()

	<-quit
	log.Println("shutting down...")

	shutdownCtx, cancel := context.WithTimeout(ctx, time.Duration(cfg.ShutdownTimeout)*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("shutdown: %v", err)
	}
	log.Println("server stopped")
}
