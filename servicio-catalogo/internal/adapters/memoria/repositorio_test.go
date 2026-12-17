package memoria

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

func TestMemoriaListarOrdenado(t *testing.T) {
	ini := DatosIniciales()
	r := Nuevo([]domain.Producto{ini[2], ini[0], ini[1]})
	l, err := r.Listar(context.Background())
	if err != nil || len(l) != 3 || l[0].ID != "p-001" || l[1].ID != "p-002" || l[2].ID != "p-003" {
		t.Fatalf("%v %v", l, err)
	}
	// Devuelve copias: modificar el resultado no cambia el repositorio.
	l[0].Precio = 1
	if p, _ := r.Obtener(context.Background(), "p-001"); p.Precio != 9990 {
		t.Fatalf("el repositorio cambió: %d", p.Precio)
	}
}

func TestMemoriaObtener(t *testing.T) {
	r := Nuevo(DatosIniciales())
	if p, err := r.Obtener(context.Background(), "p-002"); err != nil || p.Precio != 14990 {
		t.Fatalf("%+v %v", p, err)
	}
	if _, err := r.Obtener(context.Background(), "p-999"); !errors.Is(err, domain.ErrNoEncontrado) {
		t.Fatalf("inexistente: %v", err)
	}
}

func TestMemoriaFallaSimulada(t *testing.T) {
	caida := errors.New("base caída")
	r := Nuevo(DatosIniciales())
	r.Falla = caida
	if _, err := r.Listar(context.Background()); !errors.Is(err, caida) {
		t.Fatalf("listar: %v", err)
	}
	if _, err := r.Obtener(context.Background(), "p-001"); !errors.Is(err, caida) {
		t.Fatalf("obtener: %v", err)
	}
}

func TestMemoriaDemoraRespetaCancelacion(t *testing.T) {
	r := Nuevo(DatosIniciales())
	r.Demora = time.Hour
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()
	inicio := time.Now()
	if _, err := r.Obtener(ctx, "p-001"); !errors.Is(err, context.DeadlineExceeded) || time.Since(inicio) > time.Second {
		t.Fatalf("%v en %v", err, time.Since(inicio))
	}
	// Con una demora corta la lectura termina bien.
	r.Demora = time.Millisecond
	if _, err := r.Listar(context.Background()); err != nil {
		t.Fatal(err)
	}
	// Sin demora, un contexto ya cancelado también corta.
	r.Demora = 0
	cancelado, cancelar := context.WithCancel(context.Background())
	cancelar()
	if _, err := r.Listar(cancelado); !errors.Is(err, context.Canceled) {
		t.Fatalf("cancelado: %v", err)
	}
}

func TestMemoriaCambiarPrecio(t *testing.T) {
	r := Nuevo(DatosIniciales())
	en := time.Date(2026, 12, 15, 14, 0, 0, 0, time.UTC)
	if !r.CambiarPrecio("p-001", 12990, en) {
		t.Fatal("debió cambiar p-001")
	}
	if p, _ := r.Obtener(context.Background(), "p-001"); p.Precio != 12990 || !p.ActualizadoEn.Equal(en) {
		t.Fatalf("%+v", p)
	}
	if r.CambiarPrecio("p-999", 1, en) {
		t.Fatal("no debe crear productos")
	}
}

// Lecturas y cambios concurrentes: ninguna lectura ve un precio fuera de los dos valores.
func TestMemoriaConcurrencia(t *testing.T) {
	r := Nuevo(DatosIniciales())
	var wg sync.WaitGroup
	for i := 0; i < 50; i++ {
		wg.Add(2)
		go func() {
			defer wg.Done()
			if p, err := r.Obtener(context.Background(), "p-001"); err != nil || (p.Precio != 9990 && p.Precio != 12990) {
				t.Errorf("%+v %v", p, err)
			}
		}()
		go func() { defer wg.Done(); r.CambiarPrecio("p-001", 12990, time.Now()) }()
	}
	wg.Wait()
}
