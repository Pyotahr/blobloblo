package postgres

// Pruebas de integración: corren solo con CATALOGO_PG_PRUEBA=1 y variables PG* apuntando a
// una base de desarrollo. Usan un esquema temporal prueba_* y lo borran: nunca tocan "catalogo".

import (
	"context"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/memoria"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/application"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

func repoPrueba(t *testing.T) *Repositorio {
	t.Helper()
	if os.Getenv("CATALOGO_PG_PRUEBA") != "1" {
		t.Skip("sin CATALOGO_PG_PRUEBA=1: se omite la integración con PostgreSQL")
	}
	ctx := context.Background()
	r, err := Conectar(ctx, fmt.Sprintf("prueba_%d", time.Now().UnixNano()))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		if err := r.EliminarEsquema(context.Background()); err != nil {
			t.Error(err)
		}
		r.Cerrar()
	})
	// Se esperan todas las migraciones incrustadas: agregar una nueva no rompe la prueba.
	archivos, err := fs.Glob(migraciones, "migraciones/*.sql")
	if err != nil {
		t.Fatal(err)
	}
	aplicadas, err := r.Migrar(ctx)
	if err != nil || len(aplicadas) != len(archivos) {
		t.Fatalf("migrar: %v de %d, %v", aplicadas, len(archivos), err)
	}
	return r
}

func TestEsquemaInvalido(t *testing.T) {
	for _, e := range []string{"", "Catalogo", "a;drop", "x y", "catalogo\"--"} {
		if _, err := Conectar(context.Background(), e); err == nil {
			t.Errorf("esquema %q aceptado", e)
		}
	}
}

func TestMigracionIdempotenteYDatos(t *testing.T) {
	r := repoPrueba(t)
	ctx := context.Background()
	if again, err := r.Migrar(ctx); err != nil || len(again) != 0 {
		t.Fatalf("segunda migración debe ser vacía: %v %v", again, err)
	}
	if err := r.Listo(ctx); err != nil {
		t.Fatal(err)
	}
	l, err := r.Listar(ctx)
	if err != nil || len(l) != 120 || l[0].ID != "p-001" || l[0].Precio != 9990 || l[1].Precio != 14990 || l[2].Precio != 5990 || l[119].ID != "p-120" {
		t.Fatalf("%d productos: %v", len(l), err)
	}
	// Las migraciones y el repositorio en memoria tienen los mismos productos.
	for i, m := range append(memoria.DatosIniciales(), memoria.DatosAmpliados()...) {
		if g := l[i]; g.ID != m.ID || g.Nombre != m.Nombre || g.Descripcion != m.Descripcion || g.Precio != m.Precio || g.Categoria != m.Categoria || !g.ActualizadoEn.Equal(m.ActualizadoEn) {
			t.Fatalf("difiere %s: base %+v, memoria %+v", m.ID, g, m)
		}
	}
	p, err := r.Obtener(ctx, "p-001")
	if err != nil || p.Nombre != "Botella deportiva" || p.Moneda != "CLP" || !p.ActualizadoEn.Equal(time.Date(2026, 12, 5, 12, 0, 0, 0, time.UTC)) {
		t.Fatalf("%+v %v", p, err)
	}
	if _, err := r.Obtener(ctx, "p-999"); !errors.Is(err, domain.ErrNoEncontrado) {
		t.Fatalf("inexistente: %v", err)
	}
	// Inyección: el id viaja como parámetro, no como SQL.
	if _, err := r.Obtener(ctx, "p-001' OR '1'='1"); !errors.Is(err, domain.ErrNoEncontrado) {
		t.Fatalf("inyección: %v", err)
	}
}

func TestRestriccionesDeLaTabla(t *testing.T) {
	r := repoPrueba(t)
	ctx := context.Background()
	for _, sql := range []string{
		"INSERT INTO " + r.esquema + ".productos (id, nombre, precio) VALUES ('p-900', 'x', 0)",
		"INSERT INTO " + r.esquema + ".productos (id, nombre, precio, moneda) VALUES ('p-901', 'x', 10, 'USD')",
		"INSERT INTO " + r.esquema + ".productos (id, nombre, precio) VALUES ('p 902', 'x', 10)",
	} {
		if _, err := r.pool.Exec(ctx, sql); err == nil {
			t.Errorf("la base aceptó un dato inválido: %s", sql)
		}
	}
}

// Prueba de concurrencia: 200 lecturas mientras cambia el precio. Cada lectura ve un
// estado completo (precio y fecha coherentes), nunca uno mezclado; el pedido de B
// guardó 9990 y ese valor no depende de lecturas posteriores.
func TestCambioDePrecioConcurrente(t *testing.T) {
	r := repoPrueba(t)
	ctx := context.Background()
	guardadoPorB, _ := r.Obtener(ctx, "p-001")
	var wg sync.WaitGroup
	fallos := make(chan string, 300)
	for i := 0; i < 200; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			p, err := r.Obtener(ctx, "p-001")
			switch {
			case err != nil:
				fallos <- err.Error()
			case p.Precio == 9990 && !p.ActualizadoEn.Equal(guardadoPorB.ActualizadoEn):
				fallos <- "precio viejo con fecha nueva"
			case p.Precio == 12990 && p.ActualizadoEn.Equal(guardadoPorB.ActualizadoEn):
				fallos <- "precio nuevo con fecha vieja"
			case p.Precio != 9990 && p.Precio != 12990:
				fallos <- fmt.Sprint("precio inesperado ", p.Precio)
			}
		}()
		if i == 100 {
			if err := r.CambiarPrecio(ctx, "p-001", 12990); err != nil {
				t.Fatal(err)
			}
		}
	}
	wg.Wait()
	close(fallos)
	for f := range fallos {
		t.Fatal(f)
	}
	ahora, _ := r.Obtener(ctx, "p-001")
	if guardadoPorB.Precio != 9990 || ahora.Precio != 12990 {
		t.Fatalf("B=%d ahora=%d", guardadoPorB.Precio, ahora.Precio)
	}
}

// Base lenta: otra transacción bloquea la tabla; el núcleo corta en su plazo y responde ErrNoDisponible.
func TestBaseLentaCortaEnPlazo(t *testing.T) {
	r := repoPrueba(t)
	ctx := context.Background()
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { _ = tx.Rollback(ctx) }()
	if _, err := tx.Exec(ctx, "LOCK TABLE "+r.esquema+".productos IN ACCESS EXCLUSIVE MODE"); err != nil {
		t.Fatal(err)
	}
	c := application.NuevoCatalogo(r, 300*time.Millisecond)
	inicio := time.Now()
	_, err = c.Obtener(ctx, "p-001")
	if !errors.Is(err, domain.ErrNoDisponible) || time.Since(inicio) > 2*time.Second {
		t.Fatalf("%v en %v", err, time.Since(inicio))
	}
	if _, err := c.Listar(ctx); !errors.Is(err, domain.ErrNoDisponible) {
		t.Fatalf("listar: %v", err)
	}
}

// Base caída: puerto sin servidor -> Listo y Obtener fallan rápido (ConnectTimeout 2 s).
func TestBaseCaida(t *testing.T) {
	if os.Getenv("CATALOGO_PG_PRUEBA") != "1" {
		t.Skip("sin CATALOGO_PG_PRUEBA=1")
	}
	t.Setenv("PGPORT", "1")
	r, err := Conectar(context.Background(), "catalogo")
	if err != nil {
		t.Fatal(err)
	}
	defer r.Cerrar()
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	if err := r.Listo(ctx); err == nil {
		t.Fatal("Listo debió fallar")
	}
	if _, err := r.Obtener(ctx, "p-001"); err == nil || errors.Is(err, domain.ErrNoEncontrado) {
		t.Fatalf("Obtener: %v", err)
	}
	if _, err := r.Listar(ctx); err == nil {
		t.Fatal("Listar debió fallar")
	}
	if _, err := r.Migrar(ctx); err == nil {
		t.Fatal("Migrar debió fallar")
	}
	if err := r.EliminarEsquema(ctx); err == nil {
		t.Fatal("no debe borrar catalogo")
	}
}
