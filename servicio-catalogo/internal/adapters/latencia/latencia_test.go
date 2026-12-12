package latencia

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/memoria"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/application"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

func TestLatenciaMenorQueElPlazoResponde(t *testing.T) {
	r := Repositorio{Base: memoria.Nuevo(memoria.DatosIniciales()), Demora: 10 * time.Millisecond}
	if p, err := r.Obtener(context.Background(), "p-001"); err != nil || p.Precio != 9990 {
		t.Fatal(p, err)
	}
	if l, err := r.Listar(context.Background()); err != nil || len(l) != 3 {
		t.Fatal(l, err)
	}
}

func TestLatenciaMayorQueElPlazoDa503(t *testing.T) {
	r := Repositorio{Base: memoria.Nuevo(memoria.DatosIniciales()), Demora: time.Second}
	c := application.NuevoCatalogo(r, 30*time.Millisecond)
	if _, err := c.Obtener(context.Background(), "p-001"); !errors.Is(err, domain.ErrNoDisponible) {
		t.Fatal(err)
	}
	if _, err := c.Listar(context.Background()); !errors.Is(err, domain.ErrNoDisponible) {
		t.Fatal(err)
	}
}
