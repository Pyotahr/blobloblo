package application

import (
	"context"
	"errors"
	"sync"
	"testing"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/memoria"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

func nuevo(plazo time.Duration) (*Catalogo, *memoria.Repositorio) {
	repo := memoria.Nuevo(memoria.DatosIniciales())
	return NuevoCatalogo(repo, plazo), repo
}

func TestObtenerExistente(t *testing.T) {
	c, _ := nuevo(0)
	p, err := c.Obtener(context.Background(), "p-001")
	if err != nil || p.Precio != 9990 || p.Moneda != "CLP" {
		t.Fatalf("p-001: %+v, %v", p, err)
	}
}

func TestObtenerInexistente(t *testing.T) {
	c, _ := nuevo(0)
	if _, err := c.Obtener(context.Background(), "p-999"); !errors.Is(err, domain.ErrNoEncontrado) {
		t.Fatalf("se esperaba ErrNoEncontrado: %v", err)
	}
}

func TestObtenerIDMalFormadoNoConsultaRepositorio(t *testing.T) {
	c, repo := nuevo(0)
	repo.Falla = errors.New("no debió llamarse")
	if _, err := c.Obtener(context.Background(), "p 001"); !errors.Is(err, domain.ErrIDInvalido) {
		t.Fatalf("se esperaba ErrIDInvalido: %v", err)
	}
}

func TestPrecioInvalidoNoSePublica(t *testing.T) {
	repo := memoria.Nuevo([]domain.Producto{{ID: "p-009", Nombre: "Roto", Precio: 0, Moneda: "CLP", ActualizadoEn: time.Now()}})
	c := NuevoCatalogo(repo, 0)
	if _, err := c.Obtener(context.Background(), "p-009"); !errors.Is(err, domain.ErrNoDisponible) {
		t.Fatalf("precio 0 debe dar ErrNoDisponible, no un precio: %v", err)
	}
	lista, err := c.Listar(context.Background())
	if err != nil || len(lista) != 0 {
		t.Fatalf("el listado no debe incluir productos inválidos: %v %v", lista, err)
	}
}

func TestRepositorioLentoCortaEnPlazo(t *testing.T) {
	c, repo := nuevo(50 * time.Millisecond)
	repo.Demora = 5 * time.Second
	inicio := time.Now()
	_, err := c.Obtener(context.Background(), "p-001")
	if !errors.Is(err, domain.ErrNoDisponible) || !errors.Is(err, context.DeadlineExceeded) {
		t.Fatalf("se esperaba ErrNoDisponible por plazo: %v", err)
	}
	if d := time.Since(inicio); d > time.Second {
		t.Fatalf("no respetó el plazo: %v", d)
	}
	if _, err := c.Listar(context.Background()); !errors.Is(err, domain.ErrNoDisponible) {
		t.Fatalf("listar lento: %v", err)
	}
}

func TestPlazoPorDefectoEsDosSegundos(t *testing.T) {
	if c := NuevoCatalogo(nil, 0); c.plazo != 2*time.Second {
		t.Fatalf("plazo = %v", c.plazo)
	}
}

func TestRepositorioCaido(t *testing.T) {
	c, repo := nuevo(0)
	repo.Falla = errors.New("conexión rechazada")
	if _, err := c.Obtener(context.Background(), "p-001"); !errors.Is(err, domain.ErrNoDisponible) {
		t.Fatalf("Obtener: %v", err)
	}
	if _, err := c.Listar(context.Background()); !errors.Is(err, domain.ErrNoDisponible) {
		t.Fatalf("Listar: %v", err)
	}
}

func TestListarOrdenado(t *testing.T) {
	c, _ := nuevo(0)
	l, err := c.Listar(context.Background())
	if err != nil || len(l) != 3 || l[0].ID != "p-001" || l[2].ID != "p-003" {
		t.Fatalf("listado: %+v %v", l, err)
	}
}

// Un cambio de precio durante lecturas concurrentes nunca entrega un valor mezclado:
// cada lectura ve 9990 o 12990, con su fecha correspondiente.
func TestCambioDePrecioDuranteLecturas(t *testing.T) {
	c, repo := nuevo(0)
	nueva := time.Date(2026, 12, 13, 0, 0, 0, 0, time.UTC)
	var wg sync.WaitGroup
	errs := make(chan string, 400)
	for i := 0; i < 200; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			p, err := c.Obtener(context.Background(), "p-001")
			if err != nil {
				errs <- err.Error()
				return
			}
			viejo := p.Precio == 9990 && !p.ActualizadoEn.Equal(nueva)
			nuevo := p.Precio == 12990 && p.ActualizadoEn.Equal(nueva)
			if !viejo && !nuevo {
				errs <- "lectura mezclada"
			}
		}()
		if i == 100 {
			repo.CambiarPrecio("p-001", 12990, nueva)
		}
	}
	wg.Wait()
	close(errs)
	for e := range errs {
		t.Fatal(e)
	}
}

// Lo que B guardó antes del cambio no se altera: el núcleo entrega copias.
func TestCopiaGuardadaNoCambia(t *testing.T) {
	c, repo := nuevo(0)
	guardado, _ := c.Obtener(context.Background(), "p-001")
	repo.CambiarPrecio("p-001", 12990, time.Now())
	ahora, _ := c.Obtener(context.Background(), "p-001")
	if guardado.Precio != 9990 || ahora.Precio != 12990 {
		t.Fatalf("guardado=%d ahora=%d", guardado.Precio, ahora.Precio)
	}
	if repo.CambiarPrecio("p-999", 1, time.Now()) {
		t.Fatal("no debe cambiar un id inexistente")
	}
}
