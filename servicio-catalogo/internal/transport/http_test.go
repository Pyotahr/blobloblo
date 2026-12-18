package transport

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/memoria"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/application"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
)

const origen = "http://localhost:8080"

var silencio = slog.New(slog.NewTextHandler(io.Discard, nil))

func servidor(repo *memoria.Repositorio, listo func(context.Context) error) http.Handler {
	return NewHandler(Config{Catalogo: application.NuevoCatalogo(repo, 0), Listo: listo, CORSOrigen: origen, Log: silencio})
}

func pedir(h http.Handler, metodo, ruta string, cab map[string]string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(metodo, ruta, nil)
	for k, v := range cab {
		req.Header.Set(k, v)
	}
	res := httptest.NewRecorder()
	h.ServeHTTP(res, req)
	return res
}

func decodificar[T any](t *testing.T, res *httptest.ResponseRecorder) T {
	t.Helper()
	var v T
	if err := json.Unmarshal(res.Body.Bytes(), &v); err != nil {
		t.Fatalf("JSON inválido %q: %v", res.Body.String(), err)
	}
	return v
}

func TestObtenerContrato(t *testing.T) {
	h := servidor(memoria.Nuevo(memoria.DatosIniciales()), nil)
	res := pedir(h, "GET", "/api/v1/productos/p-001", map[string]string{"X-Correlation-ID": "7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b"})
	if res.Code != 200 || res.Header().Get("Content-Type") != "application/json" {
		t.Fatalf("%d %s", res.Code, res.Header().Get("Content-Type"))
	}
	if got := res.Header().Get("X-Correlation-ID"); got != "7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b" {
		t.Fatalf("correlación no propagada: %q", got)
	}
	p := decodificar[map[string]any](t, res)
	esperado := map[string]any{"id": "p-001", "nombre": "Botella deportiva", "descripcion": "Botella 750 ml",
		"precio": float64(9990), "moneda": "CLP", "actualizadoEn": "2026-12-05T12:00:00Z", "categoria": "Deportes y outdoor"}
	if len(p) != len(esperado) {
		t.Fatalf("campos: %v", p)
	}
	for k, v := range esperado {
		if p[k] != v {
			t.Errorf("%s = %v, se esperaba %v", k, p[k], v)
		}
	}
}

func TestErroresContrato(t *testing.T) {
	repoCaido := memoria.Nuevo(memoria.DatosIniciales())
	repoCaido.Falla = errors.New("conexión rechazada a 10.0.0.1")
	casos := []struct {
		nombre, ruta string
		repo         *memoria.Repositorio
		codigo       int
		error        string
	}{
		{"id mal formado", "/api/v1/productos/p_001", memoria.Nuevo(memoria.DatosIniciales()), 400, "ID_INVALIDO"},
		{"id largo", "/api/v1/productos/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", memoria.Nuevo(nil), 400, "ID_INVALIDO"},
		{"inexistente", "/api/v1/productos/p-999", memoria.Nuevo(memoria.DatosIniciales()), 404, "NO_ENCONTRADO"},
		{"base caída detalle", "/api/v1/productos/p-001", repoCaido, 503, "CATALOGO_NO_DISPONIBLE"},
		{"base caída lista", "/api/v1/productos", repoCaido, 503, "CATALOGO_NO_DISPONIBLE"},
	}
	for _, c := range casos {
		res := pedir(servidor(c.repo, nil), "GET", c.ruta, nil)
		e := decodificar[errorJSON](t, res)
		cid := res.Header().Get("X-Correlation-ID")
		if res.Code != c.codigo || e.Codigo != c.error || e.CorrelationID == "" || e.CorrelationID != cid {
			t.Errorf("%s: %d %+v (cid %s)", c.nombre, res.Code, e, cid)
		}
		if c.codigo == 503 && (e.Mensaje != msgNoDisponible) {
			t.Errorf("%s: el mensaje filtra detalles: %q", c.nombre, e.Mensaje)
		}
	}
}

func TestListar(t *testing.T) {
	res := pedir(servidor(memoria.Nuevo(memoria.DatosIniciales()), nil), "GET", "/api/v1/productos", nil)
	l := decodificar[[]productoJSON](t, res)
	if res.Code != 200 || len(l) != 3 || l[1].Precio != 14990 || l[2].Precio != 5990 {
		t.Fatalf("%d %+v", res.Code, l)
	}
	vacia := pedir(servidor(memoria.Nuevo(nil), nil), "GET", "/api/v1/productos", nil)
	if vacia.Code != 200 || vacia.Body.String() != "[]\n" {
		t.Fatalf("lista vacía debe ser []: %q", vacia.Body.String())
	}
}

func TestCorrelacionGeneradaOSaneada(t *testing.T) {
	h := servidor(memoria.Nuevo(memoria.DatosIniciales()), nil)
	for _, entrada := range []string{"", "con espacios y\nsalto"} {
		res := pedir(h, "GET", "/health", map[string]string{"X-Correlation-ID": entrada})
		cid := res.Header().Get("X-Correlation-ID")
		if len(cid) != 36 || cid == entrada {
			t.Errorf("entrada %q -> %q", entrada, cid)
		}
	}
}

func TestSalud(t *testing.T) {
	h := servidor(memoria.Nuevo(nil), nil)
	if res := pedir(h, "GET", "/health", nil); res.Code != 200 || decodificar[map[string]string](t, res)["estado"] != "ok" {
		t.Fatalf("health: %d %s", res.Code, res.Body)
	}
	if res := pedir(h, "GET", "/ready", nil); res.Code != 200 || decodificar[map[string]string](t, res)["estado"] != "listo" {
		t.Fatalf("ready: %d %s", res.Code, res.Body)
	}
	caido := servidor(memoria.Nuevo(nil), func(context.Context) error { return errors.New("sin base") })
	if res := pedir(caido, "GET", "/ready", nil); res.Code != 503 || decodificar[map[string]string](t, res)["estado"] != "no_listo" {
		t.Fatalf("ready caído: %d %s", res.Code, res.Body)
	}
	if res := pedir(caido, "GET", "/health", nil); res.Code != 200 {
		t.Fatalf("health no revisa la base: %d", res.Code)
	}
}

func TestCORS(t *testing.T) {
	h := servidor(memoria.Nuevo(memoria.DatosIniciales()), nil)
	pre := pedir(h, "OPTIONS", "/api/v1/productos", map[string]string{"Origin": origen, "Access-Control-Request-Method": "GET"})
	if pre.Code != 204 || pre.Header().Get("Access-Control-Allow-Origin") != origen ||
		pre.Header().Get("Access-Control-Max-Age") != "600" || pre.Header().Get("Access-Control-Allow-Headers") == "" {
		t.Fatalf("preflight: %d %v", pre.Code, pre.Header())
	}
	ajeno := pedir(h, "OPTIONS", "/api/v1/productos", map[string]string{"Origin": "http://malo.example"})
	if ajeno.Code != 403 || ajeno.Header().Get("Access-Control-Allow-Origin") != "" {
		t.Fatalf("origen ajeno: %d", ajeno.Code)
	}
	get := pedir(h, "GET", "/api/v1/productos", map[string]string{"Origin": origen})
	if get.Header().Get("Access-Control-Allow-Origin") != origen || get.Header().Get("Access-Control-Expose-Headers") == "" {
		t.Fatalf("GET sin CORS: %v", get.Header())
	}
	sinCors := NewHandler(Config{Catalogo: application.NuevoCatalogo(memoria.Nuevo(nil), 0), Log: silencio})
	if res := pedir(sinCors, "OPTIONS", "/health", map[string]string{"Origin": origen}); res.Code != 403 {
		t.Fatalf("sin origen configurado: %d", res.Code)
	}
}

func TestRutasDesconocidas(t *testing.T) {
	h := servidor(memoria.Nuevo(nil), nil)
	casos := []struct {
		metodo, ruta string
		estado       int
		codigo       string
	}{
		{"GET", "/pedidos", 404, "NO_ENCONTRADO"},
		{"GET", "/api/v1/otra", 404, "NO_ENCONTRADO"},
		{"GET", "/api/v1/productos/p-001/extra", 404, "NO_ENCONTRADO"},
		{"POST", "/api/v1/productos", 405, "METODO_NO_PERMITIDO"},
		{"DELETE", "/api/v1/productos/p-001", 405, "METODO_NO_PERMITIDO"},
		{"PUT", "/ready", 405, "METODO_NO_PERMITIDO"},
	}
	for _, c := range casos {
		res := pedir(h, c.metodo, c.ruta, map[string]string{"X-Correlation-ID": "cid-1"})
		if res.Code != c.estado {
			t.Errorf("%s %s: %d, se esperaba %d", c.metodo, c.ruta, res.Code, c.estado)
			continue
		}
		if ct := res.Header().Get("Content-Type"); ct != "application/json" {
			t.Errorf("%s %s: Content-Type %q", c.metodo, c.ruta, ct)
		}
		e := decodificar[errorJSON](t, res)
		if e.Codigo != c.codigo || e.Mensaje == "" || e.CorrelationID != "cid-1" {
			t.Errorf("%s %s: cuerpo %+v", c.metodo, c.ruta, e)
		}
		if c.estado == 405 && res.Header().Get("Allow") != "GET, HEAD, OPTIONS" {
			t.Errorf("%s %s: Allow %q", c.metodo, c.ruta, res.Header().Get("Allow"))
		}
	}
	// Las rutas válidas siguen respondiendo con su handler (GET y HEAD).
	if res := pedir(h, "HEAD", "/health", nil); res.Code != 200 {
		t.Fatalf("HEAD /health: %d", res.Code)
	}
}

type lento struct{}

func (lento) Listar(context.Context) ([]domain.Producto, error) {
	time.Sleep(300 * time.Millisecond)
	return nil, nil
}
func (lento) Obtener(context.Context, string) (domain.Producto, error) {
	time.Sleep(300 * time.Millisecond)
	return domain.Producto{}, nil
}

// Si el núcleo no corta (error de programación), el servidor igual responde 503 a tiempo.
func TestRedDeSeguridadDelServidor(t *testing.T) {
	h := NewHandler(Config{Catalogo: lento{}, Plazo: 50 * time.Millisecond, Log: silencio})
	inicio := time.Now()
	res := pedir(h, "GET", "/api/v1/productos/p-001", map[string]string{"X-Correlation-ID": "abc-1"})
	if time.Since(inicio) > 250*time.Millisecond {
		t.Fatalf("no cortó a tiempo")
	}
	e := decodificar[errorJSON](t, res)
	if res.Code != 503 || e.Codigo != "CATALOGO_NO_DISPONIBLE" || e.CorrelationID != "abc-1" {
		t.Fatalf("%d %+v", res.Code, e)
	}
}

// El núcleo corta a 2 s y el servidor a 3 s: con una base lenta llega un 503 del núcleo.
func TestBaseLentaDa503(t *testing.T) {
	repo := memoria.Nuevo(memoria.DatosIniciales())
	repo.Demora = 10 * time.Second
	h := NewHandler(Config{Catalogo: application.NuevoCatalogo(repo, 50*time.Millisecond), Log: silencio})
	res := pedir(h, "GET", "/api/v1/productos/p-001", nil)
	if res.Code != 503 {
		t.Fatalf("%d", res.Code)
	}
}

func TestValoresPorDefecto(t *testing.T) {
	h := NewHandler(Config{Catalogo: application.NuevoCatalogo(memoria.Nuevo(nil), 0)})
	if res := pedir(h, "GET", "/health", nil); res.Code != 200 {
		t.Fatal(res.Code)
	}
}
