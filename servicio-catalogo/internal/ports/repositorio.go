// Package ports define lo que el núcleo necesita del exterior.
package ports

import (
	"context"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

// RepositorioProductos es el puerto de salida hacia la persistencia.
// Obtener devuelve domain.ErrNoEncontrado si el id no existe. Cualquier otro
// error significa que la fuente no está disponible. Ambos métodos deben
// respetar la cancelación de ctx.
type RepositorioProductos interface {
	Listar(ctx context.Context) ([]domain.Producto, error)
	Obtener(ctx context.Context, id string) (domain.Producto, error)
}
