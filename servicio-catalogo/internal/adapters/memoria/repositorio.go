// Package memoria es un adaptador de RepositorioProductos para desarrollo y pruebas.
package memoria

import (
	"context"
	"sort"
	"sync"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

// Repositorio guarda productos en memoria, protegido para lecturas concurrentes.
type Repositorio struct {
	mu        sync.RWMutex
	productos map[string]domain.Producto
	// Demora simula una base lenta; respeta la cancelación del contexto.
	Demora time.Duration
	// Falla simula una base caída.
	Falla error
}

// DatosIniciales son los productos acordados con C (mismos id y precios).
func DatosIniciales() []domain.Producto {
	t := time.Date(2026, 12, 5, 12, 0, 0, 0, time.UTC)
	return []domain.Producto{
		{ID: "p-001", Nombre: "Botella deportiva", Descripcion: "Botella 750 ml", Precio: 9990, Moneda: domain.MonedaCLP, ActualizadoEn: t, Categoria: "Deportes y outdoor"},
		{ID: "p-002", Nombre: "Polera técnica", Descripcion: "Polera de secado rápido", Precio: 14990, Moneda: domain.MonedaCLP, ActualizadoEn: t, Categoria: "Vestuario"},
		{ID: "p-003", Nombre: "Gorro de lana", Descripcion: "Gorro térmico", Precio: 5990, Moneda: domain.MonedaCLP, ActualizadoEn: t, Categoria: "Accesorios"},
	}
}

// Nuevo crea un repositorio con los productos dados.
func Nuevo(productos []domain.Producto) *Repositorio {
	r := &Repositorio{productos: make(map[string]domain.Producto, len(productos))}
	for _, p := range productos {
		r.productos[p.ID] = p
	}
	return r
}

func (r *Repositorio) esperar(ctx context.Context) error {
	if r.Falla != nil {
		return r.Falla
	}
	if r.Demora <= 0 {
		return ctx.Err()
	}
	t := time.NewTimer(r.Demora)
	defer t.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-t.C:
		return nil
	}
}

// Listar devuelve copias ordenadas por id.
func (r *Repositorio) Listar(ctx context.Context) ([]domain.Producto, error) {
	if err := r.esperar(ctx); err != nil {
		return nil, err
	}
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]domain.Producto, 0, len(r.productos))
	for _, p := range r.productos {
		out = append(out, p)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out, nil
}

// Obtener devuelve una copia del producto o domain.ErrNoEncontrado.
func (r *Repositorio) Obtener(ctx context.Context, id string) (domain.Producto, error) {
	if err := r.esperar(ctx); err != nil {
		return domain.Producto{}, err
	}
	r.mu.RLock()
	defer r.mu.RUnlock()
	p, ok := r.productos[id]
	if !ok {
		return domain.Producto{}, domain.ErrNoEncontrado
	}
	return p, nil
}

// CambiarPrecio es solo para desarrollo y pruebas: la API del catálogo no escribe.
func (r *Repositorio) CambiarPrecio(id string, precio int64, en time.Time) bool {
	r.mu.Lock()
	defer r.mu.Unlock()
	p, ok := r.productos[id]
	if !ok {
		return false
	}
	p.Precio, p.ActualizadoEn = precio, en
	r.productos[id] = p
	return true
}
