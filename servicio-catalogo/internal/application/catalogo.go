// Package application contiene los casos de uso del catálogo.
package application

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/ports"
)

// PlazoNucleo es el primer eslabón de la cadena de plazos: núcleo 2 s, servidor HTTP 3 s, cliente 3,5–5 s.
const PlazoNucleo = 2 * time.Second

// Catalogo implementa ports.ConsultaCatalogo.
var _ ports.ConsultaCatalogo = (*Catalogo)(nil)

// Catalogo implementa las consultas de productos.
type Catalogo struct {
	repo  ports.RepositorioProductos
	plazo time.Duration
}

// NuevoCatalogo crea el servicio. Un plazo <= 0 usa PlazoNucleo.
func NuevoCatalogo(repo ports.RepositorioProductos, plazo time.Duration) *Catalogo {
	if plazo <= 0 {
		plazo = PlazoNucleo
	}
	return &Catalogo{repo: repo, plazo: plazo}
}

// Listar devuelve todos los productos válidos. Si la fuente falla o se pasa del plazo, devuelve ErrNoDisponible.
func (c *Catalogo) Listar(ctx context.Context) ([]domain.Producto, error) {
	ctx, cancel := context.WithTimeout(ctx, c.plazo)
	defer cancel()
	productos, err := c.repo.Listar(ctx)
	if err != nil {
		return nil, noDisponible(err)
	}
	validos := make([]domain.Producto, 0, len(productos))
	for _, p := range productos {
		if p.Validar() == nil {
			validos = append(validos, p)
		}
	}
	return validos, nil
}

// Obtener devuelve un producto por id: ErrIDInvalido, ErrNoEncontrado o ErrNoDisponible si no puede.
func (c *Catalogo) Obtener(ctx context.Context, id string) (domain.Producto, error) {
	if err := domain.ValidarID(id); err != nil {
		return domain.Producto{}, err
	}
	ctx, cancel := context.WithTimeout(ctx, c.plazo)
	defer cancel()
	p, err := c.repo.Obtener(ctx, id)
	switch {
	case errors.Is(err, domain.ErrNoEncontrado):
		return domain.Producto{}, domain.ErrNoEncontrado
	case err != nil:
		return domain.Producto{}, noDisponible(err)
	}
	// Un registro corrupto (p. ej. precio 0) no se publica: mejor 503 que un precio inventado.
	if err := p.Validar(); err != nil {
		return domain.Producto{}, noDisponible(err)
	}
	return p, nil
}

// noDisponible conserva la causa para los logs y expone ErrNoDisponible al adaptador.
func noDisponible(causa error) error {
	return fmt.Errorf("%w: %w", domain.ErrNoDisponible, causa)
}
