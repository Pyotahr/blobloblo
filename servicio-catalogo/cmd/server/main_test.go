package main

import (
	"context"
	"io"
	"log/slog"
	"net"
	"net/http"
	"os"
	"strings"
	"testing"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/postgres"
)

func puertoLibre(t *testing.T) string {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer l.Close()
	_, p, _ := net.SplitHostPort(l.Addr().String())
	return p
}

func arrancar(t *testing.T, vars map[string]string) (string, context.CancelFunc, chan error) {
	t.Helper()
	port := puertoLibre(t)
	vars["PORT"] = port
	env := func(k string) string {
		if v, ok := vars[k]; ok {
			return v
		}
		return os.Getenv(k)
	}
	ctx, cancel := context.WithCancel(context.Background())
	fin := make(chan error, 1)
	go func() { fin <- ejecutar(ctx, env, slog.New(slog.NewTextHandler(io.Discard, nil))) }()
	base := "http://127.0.0.1:" + port
	for i := 0; i < 50; i++ {
		if res, err := http.Get(base + "/health"); err == nil {
			res.Body.Close()
			return base, cancel, fin
		}
		time.Sleep(50 * time.Millisecond)
	}
	cancel()
	t.Fatal("no arrancó")
	return "", nil, nil
}

func TestEjecutarEnMemoria(t *testing.T) {
	base, cancel, fin := arrancar(t, map[string]string{"PGHOST": ""})
	res, err := http.Get(base + "/api/v1/productos/p-001")
	if err != nil || res.StatusCode != 200 {
		t.Fatalf("%v %v", res, err)
	}
	res.Body.Close()
	cancel()
	if err := <-fin; err != nil {
		t.Fatal(err)
	}
}

func TestEjecutarConPostgres(t *testing.T) {
	if os.Getenv("CATALOGO_PG_PRUEBA") != "1" {
		t.Skip("sin CATALOGO_PG_PRUEBA=1")
	}
	esquema := "prueba_main"
	base, cancel, fin := arrancar(t, map[string]string{"CATALOGO_ESQUEMA": esquema, "MIGRAR_AL_INICIAR": "true"})
	for _, ruta := range []string{"/ready", "/api/v1/productos/p-002"} {
		res, err := http.Get(base + ruta)
		if err != nil || res.StatusCode != 200 {
			t.Fatalf("%s: %v %v", ruta, res, err)
		}
		res.Body.Close()
	}
	cancel()
	if err := <-fin; err != nil {
		t.Fatal(err)
	}
	r, err := postgres.Conectar(context.Background(), esquema)
	if err != nil {
		t.Fatal(err)
	}
	defer r.Cerrar()
	if err := r.EliminarEsquema(context.Background()); err != nil {
		t.Fatal(err)
	}
}

func TestEjecutarErrores(t *testing.T) {
	log := slog.New(slog.NewTextHandler(io.Discard, nil))
	vars := map[string]string{"PGHOST": "localhost", "CATALOGO_ESQUEMA": "Mal;Esquema"}
	if err := ejecutar(context.Background(), func(k string) string { return vars[k] }, log); err == nil {
		t.Fatal("esquema inválido debió fallar")
	}
	// pgx lee PG* del entorno del proceso, no de env: sin esto, con CATALOGO_PG_PRUEBA=1 la
	// prueba conectaría a la base real, migraría y quedaría escuchando en :8080.
	t.Setenv("PGHOST", "127.0.0.1")
	t.Setenv("PGPORT", "1")
	vars = map[string]string{"PGHOST": "127.0.0.1", "PGPORT": "1", "MIGRAR_AL_INICIAR": "true"}
	if err := ejecutar(context.Background(), func(k string) string { return vars[k] }, log); err == nil {
		t.Fatal("migración sin base debió fallar")
	}
	vars = map[string]string{"PORT": "-1"}
	if err := ejecutar(context.Background(), func(k string) string { return vars[k] }, log); err == nil {
		t.Fatal("puerto inválido debió fallar")
	}
}

func TestLatenciaExtraYSalud(t *testing.T) {
	base, cancel, fin := arrancar(t, map[string]string{"PGHOST": "", "CATALOGO_LATENCIA_EXTRA": "2500ms"})
	inicio := time.Now()
	res, err := http.Get(base + "/api/v1/productos/p-001")
	if err != nil || res.StatusCode != 503 || time.Since(inicio) > 2900*time.Millisecond {
		t.Fatalf("%v %v %v", res, err, time.Since(inicio))
	}
	res.Body.Close()
	port := base[strings.LastIndex(base, ":")+1:]
	if salud(port) != 0 {
		t.Fatal("salud debió ser 0 con el servicio arriba")
	}
	cancel()
	<-fin
	if salud(port) != 1 {
		t.Fatal("salud debió ser 1 con el servicio abajo")
	}
	vars := map[string]string{"CATALOGO_LATENCIA_EXTRA": "nada"}
	if err := ejecutar(context.Background(), func(k string) string { return vars[k] }, slog.New(slog.NewTextHandler(io.Discard, nil))); err == nil {
		t.Fatal("latencia inválida debió fallar")
	}
}
