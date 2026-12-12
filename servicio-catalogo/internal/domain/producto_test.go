package domain

import (
	"errors"
	"strings"
	"testing"
	"time"
)

func TestValidarID(t *testing.T) {
	casos := map[string]bool{
		"p-001": true, "ABC-9": true, strings.Repeat("a", 40): true,
		"": false, strings.Repeat("a", 41): false, "p_001": false, "p 001": false,
		"../etc": false, "p-001;drop": false, "ñ": false,
	}
	for id, valido := range casos {
		err := ValidarID(id)
		if valido && err != nil || !valido && !errors.Is(err, ErrIDInvalido) {
			t.Errorf("ValidarID(%q) = %v, se esperaba válido=%v", id, err, valido)
		}
	}
}

func TestValidarProducto(t *testing.T) {
	base := Producto{ID: "p-001", Nombre: "Botella", Precio: 9990, Moneda: MonedaCLP, ActualizadoEn: time.Now()}
	if err := base.Validar(); err != nil {
		t.Fatalf("producto válido rechazado: %v", err)
	}
	malos := map[string]func(*Producto){
		"precio cero":     func(p *Producto) { p.Precio = 0 },
		"precio negativo": func(p *Producto) { p.Precio = -1 },
		"moneda USD":      func(p *Producto) { p.Moneda = "USD" },
		"sin nombre":      func(p *Producto) { p.Nombre = "" },
		"id inválido":     func(p *Producto) { p.ID = "p 1" },
		"sin fecha":       func(p *Producto) { p.ActualizadoEn = time.Time{} },
	}
	for nombre, romper := range malos {
		p := base
		romper(&p)
		if !errors.Is(p.Validar(), ErrProductoMalo) {
			t.Errorf("%s: se esperaba ErrProductoMalo", nombre)
		}
	}
}
