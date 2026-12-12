// Package latencia envuelve un repositorio y agrega una espera fija: sirve para
// demostrar en vivo el 503 por plazo sin detener la base (idea tomada de EXTRA_LATENCY
// de Online Boutique). Se activa con CATALOGO_LATENCIA_EXTRA (p. ej. "2500ms").
package latencia

import (
	"context"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/ports"
)

// Repositorio decora otro repositorio con una demora que respeta la cancelación.
type Repositorio struct {
	Base   ports.RepositorioProductos
	Demora time.Duration
}

func (r Repositorio) esperar(ctx context.Context) error {
	t := time.NewTimer(r.Demora)
	defer t.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-t.C:
		return nil
	}
}

// Listar espera y delega.
func (r Repositorio) Listar(ctx context.Context) ([]domain.Producto, error) {
	if err := r.esperar(ctx); err != nil {
		return nil, err
	}
	return r.Base.Listar(ctx)
}

// Obtener espera y delega.
func (r Repositorio) Obtener(ctx context.Context, id string) (domain.Producto, error) {
	if err := r.esperar(ctx); err != nil {
		return domain.Producto{}, err
	}
	return r.Base.Obtener(ctx, id)
}
