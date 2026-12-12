package ports

import (
	"context"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

// ConsultaCatalogo es el puerto de entrada (Hito 1, §6.1): lo que el núcleo ofrece a los
// adaptadores de entrada. application.Catalogo lo implementa; transport solo depende de él.
type ConsultaCatalogo interface {
	Listar(ctx context.Context) ([]domain.Producto, error)
	Obtener(ctx context.Context, id string) (domain.Producto, error)
}
