package memoria

import (
	"fmt"
	"os"
	"strings"
	"testing"
)

// Los 100 productos son válidos, sin ids repetidos, y la migración 003 trae exactamente
// los mismos datos que DatosAmpliados (no se necesita PostgreSQL para comprobarlo).
func TestAmpliadoCoincideConMigracion(t *testing.T) {
	todos := append(DatosIniciales(), DatosAmpliados()...)
	if len(todos) != 100 {
		t.Fatalf("se esperaban 100 productos, hay %d", len(todos))
	}
	vistos := map[string]bool{}
	for i, p := range todos {
		if err := p.Validar(); err != nil {
			t.Errorf("%s inválido: %v", p.ID, err)
		}
		if vistos[p.ID] {
			t.Errorf("id repetido %s", p.ID)
		}
		vistos[p.ID] = true
		if want := fmt.Sprintf("p-%03d", i+1); p.ID != want {
			t.Errorf("posición %d: id %s, se esperaba %s", i, p.ID, want)
		}
	}
	sql, err := os.ReadFile("../postgres/migraciones/003_catalogo_ampliado.sql")
	if err != nil {
		t.Fatal(err)
	}
	texto := string(sql)
	esc := func(s string) string { return strings.ReplaceAll(s, "'", "''") }
	for _, p := range DatosAmpliados() {
		fila := fmt.Sprintf("('%s', '%s', '%s', %d, 'CLP', '%s')", p.ID, esc(p.Nombre), esc(p.Descripcion), p.Precio, p.ActualizadoEn.Format("2006-01-02T15:04:05Z"))
		if !strings.Contains(texto, fila) {
			t.Errorf("la migración 003 no tiene %s", fila)
		}
	}
	if n := strings.Count(texto, ", 'CLP', '"); n != len(DatosAmpliados()) {
		t.Errorf("la migración 003 tiene %d filas, memoria %d", n, len(DatosAmpliados()))
	}
}
