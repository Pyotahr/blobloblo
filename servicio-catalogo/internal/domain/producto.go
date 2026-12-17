// Package domain contiene las reglas del catálogo. No conoce HTTP ni la base de datos.
package domain

import (
	"errors"
	"regexp"
	"time"
)

// MonedaCLP es la única moneda del prototipo (contrato v4, campo moneda).
const MonedaCLP = "CLP"

// Errores del dominio. El adaptador HTTP los traduce a 400, 404 y 503.
var (
	ErrIDInvalido     = errors.New("id con formato inválido")
	ErrNoEncontrado   = errors.New("no existe el producto indicado")
	ErrNoDisponible   = errors.New("catálogo no disponible")
	ErrProductoMalo   = errors.New("producto inválido")
	formatoIDProducto = regexp.MustCompile(`^[A-Za-z0-9-]{1,40}$`)
)

// Producto es un artículo con su precio vigente en pesos chilenos, sin decimales.
type Producto struct {
	ID            string
	Nombre        string
	Descripcion   string
	Precio        int64
	Moneda        string
	ActualizadoEn time.Time
	// Categoria es opcional (campo aditivo): agrupa el catálogo en la vitrina. Vacío = sin categoría.
	Categoria string
}

// ValidarID aplica el patrón del contrato: solo letras, números y guiones, de 1 a 40.
func ValidarID(id string) error {
	if !formatoIDProducto.MatchString(id) {
		return ErrIDInvalido
	}
	return nil
}

// Validar comprueba las invariantes antes de exponer un producto: un precio
// menor que 1 o una moneda distinta de CLP nunca deben llegar a B.
func (p Producto) Validar() error {
	if ValidarID(p.ID) != nil || p.Nombre == "" || p.Precio < 1 || p.Moneda != MonedaCLP || p.ActualizadoEn.IsZero() {
		return ErrProductoMalo
	}
	return nil
}
