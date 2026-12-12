// Comando servicio-catalogo: arma el núcleo con sus adaptadores y expone la API HTTP.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/memoria"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/postgres"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/application"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/ports"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/transport"
)

func main() {
	log := slog.New(slog.NewJSONHandler(os.Stdout, nil)).With("service", "servicio-catalogo")
	slog.SetDefault(log)
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := ejecutar(ctx, os.Getenv, log); err != nil {
		log.Error("servidor detenido", "error", err.Error())
		os.Exit(1)
	}
}

// ejecutar arma el servicio según el entorno y atiende hasta que ctx se cancele.
func ejecutar(ctx context.Context, env func(string) string, log *slog.Logger) error {
	port := env("PORT")
	if port == "" {
		port = "8080"
	}
	repo, listo, cerrar, err := armarRepositorio(ctx, env, log)
	if err != nil {
		return err
	}
	defer cerrar()
	handler := transport.NewHandler(transport.Config{
		Catalogo:   application.NuevoCatalogo(repo, application.PlazoNucleo),
		Listo:      listo,
		CORSOrigen: env("CORS_ORIGEN"),
		Log:        log,
	})
	server := &http.Server{Addr: ":" + port, Handler: handler, ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout: 10 * time.Second, WriteTimeout: 10 * time.Second, IdleTimeout: 60 * time.Second}
	errs := make(chan error, 1)
	go func() { errs <- server.ListenAndServe() }()
	log.Info("servidor iniciado", "port", port)
	select {
	case err := <-errs:
		return err
	case <-ctx.Done():
	}
	apagar, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(apagar); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

// armarRepositorio usa PostgreSQL si hay PGHOST; si no, memoria (solo desarrollo).
func armarRepositorio(ctx context.Context, env func(string) string, log *slog.Logger) (ports.RepositorioProductos, func(context.Context) error, func(), error) {
	if env("PGHOST") == "" {
		log.Warn("PGHOST vacío: se usa el repositorio en memoria (solo desarrollo)")
		return memoria.Nuevo(memoria.DatosIniciales()), nil, func() {}, nil
	}
	esquema := env("CATALOGO_ESQUEMA")
	if esquema == "" {
		esquema = "catalogo"
	}
	repo, err := postgres.Conectar(ctx, esquema)
	if err != nil {
		return nil, nil, nil, err
	}
	if env("MIGRAR_AL_INICIAR") == "true" {
		mctx, cancel := context.WithTimeout(ctx, 30*time.Second)
		aplicadas, err := repo.Migrar(mctx)
		cancel()
		if err != nil {
			repo.Cerrar()
			return nil, nil, nil, err
		}
		log.Info("migraciones aplicadas", "esquema", esquema, "nuevas", aplicadas)
	}
	log.Info("repositorio PostgreSQL", "host", env("PGHOST"), "esquema", esquema, "sslmode", env("PGSSLMODE"))
	return repo, repo.Listo, repo.Cerrar, nil
}
