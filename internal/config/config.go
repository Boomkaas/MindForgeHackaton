package config

import (
	"fmt"
	"os"
	"strconv"
)

type Config struct {
	ServerHost        string
	ServerPort        string
	ReadTimeout       int
	WriteTimeout      int
	IdleTimeout       int
	ShutdownTimeout   int
	PostgresHost      string
	PostgresPort      string
	PostgresUser      string
	PostgresPassword  string
	PostgresDB        string
	JWTSecret         string
	JWTExpirationHours int
}

func Load() (*Config, error) {
	cfg := &Config{
		ServerHost:         getEnv("SERVER_HOST", "localhost"),
		ServerPort:         getEnv("SERVER_PORT", "8080"),
		PostgresHost:       getEnv("POSTGRES_HOST", "localhost"),
		PostgresPort:       getEnv("POSTGRES_PORT", "5432"),
		PostgresUser:       getEnv("POSTGRES_USER", ""),
		PostgresPassword:   getEnv("POSTGRES_PASSWORD", ""),
		PostgresDB:         getEnv("POSTGRES_DB", ""),
		JWTSecret:          getEnv("JWT_SECRET", ""),
	}

	var err error
	if cfg.ReadTimeout, err = getEnvInt("SERVER_READ_TIMEOUT", 15); err != nil {
		return nil, fmt.Errorf("SERVER_READ_TIMEOUT: %w", err)
	}
	if cfg.WriteTimeout, err = getEnvInt("SERVER_WRITE_TIMEOUT", 15); err != nil {
		return nil, fmt.Errorf("SERVER_WRITE_TIMEOUT: %w", err)
	}
	if cfg.IdleTimeout, err = getEnvInt("SERVER_IDLE_TIMEOUT", 15); err != nil {
		return nil, fmt.Errorf("SERVER_IDLE_TIMEOUT: %w", err)
	}
	if cfg.ShutdownTimeout, err = getEnvInt("SERVER_SHUTDOWN_TIMEOUT", 15); err != nil {
		return nil, fmt.Errorf("SERVER_SHUTDOWN_TIMEOUT: %w", err)
	}
	if cfg.JWTExpirationHours, err = getEnvInt("JWT_EXPIRATION_HOURS", 24); err != nil {
		return nil, fmt.Errorf("JWT_EXPIRATION_HOURS: %w", err)
	}
	return cfg, nil
}

func (c *Config) DSN() string {
	return fmt.Sprintf(
		"postgres://%s:%s@%s:%s/%s?sslmode=disable",
		c.PostgresUser, c.PostgresPassword,
		c.PostgresHost, c.PostgresPort, c.PostgresDB,
	)
}

func getEnv(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok {
		return v
	}
	return fallback
}

func getEnvInt(key string, fallback int) (int, error) {
	v, ok := os.LookupEnv(key)
	if !ok {
		return fallback, nil
	}
	return strconv.Atoi(v)
}
