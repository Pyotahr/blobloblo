package main

import (
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"testing/fstest"
)

var dist = fstest.MapFS{
	"index.html":      {Data: []byte("<!doctype html><div id=root></div>")},
	"config.json":     {Data: []byte(`{"catalogo":"http://localhost:8081","pedidos":"http://localhost:8082"}`)},
	"assets/app-1.js": {Data: []byte("console.log(1)")},
	"favicon.svg":     {Data: []byte("<svg/>")},
}

func get(h http.Handler, ruta string) *httptest.ResponseRecorder {
	res := httptest.NewRecorder()
	h.ServeHTTP(res, httptest.NewRequest(http.MethodGet, ruta, nil))
	return res
}

func TestRutasDelClienteDevuelvenIndex(t *testing.T) {
	h := nuevoHandler(dist, filepath.Join(t.TempDir(), "no-existe.json"))
	for _, ruta := range []string{"/", "/seguimiento/7f3c9a10", "/producto/p-001", "/ruta/inexistente"} {
		res := get(h, ruta)
		if res.Code != 200 || !strings.Contains(res.Body.String(), "id=root") {
			t.Errorf("%s: %d", ruta, res.Code)
		}
	}
}

func TestArchivosEstaticos(t *testing.T) {
	h := nuevoHandler(dist, "")
	if res := get(h, "/assets/app-1.js"); res.Code != 200 || !strings.Contains(res.Header().Get("Cache-Control"), "immutable") {
		t.Fatalf("asset: %d %s", res.Code, res.Header().Get("Cache-Control"))
	}
	if res := get(h, "/favicon.svg"); res.Code != 200 {
		t.Fatalf("favicon: %d", res.Code)
	}
	if res := get(h, "/assets/no-existe.js"); res.Code != 404 {
		t.Fatalf("asset inexistente: %d", res.Code)
	}
	if res := get(h, "/logo.png"); res.Code != 404 {
		t.Fatalf("archivo inexistente: %d", res.Code)
	}
}

func TestConfigDesdeDiscoSinReconstruir(t *testing.T) {
	archivo := filepath.Join(t.TempDir(), "config.json")
	h := nuevoHandler(dist, archivo)
	if res := get(h, "/config.json"); !strings.Contains(res.Body.String(), "8081") {
		t.Fatalf("sin archivo debe usar el del build: %s", res.Body)
	}
	if err := os.WriteFile(archivo, []byte(`{"catalogo":"http://192.168.1.50:9081"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	res := get(h, "/config.json")
	if !strings.Contains(res.Body.String(), "9081") || res.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("no leyó el archivo montado: %s", res.Body)
	}
	if csp := get(h, "/").Header().Get("Content-Security-Policy"); !strings.Contains(csp, "http://192.168.1.50:9081") {
		t.Fatalf("CSP no sigue a config.json: %s", csp)
	}
}

func TestConfigAusente(t *testing.T) {
	sin := fstest.MapFS{"index.html": dist["index.html"]}
	if res := get(nuevoHandler(sin, ""), "/config.json"); res.Code != 503 {
		t.Fatalf("%d", res.Code)
	}
}

func TestCabecerasYMetodos(t *testing.T) {
	h := nuevoHandler(dist, "")
	res := get(h, "/")
	for _, k := range []string{"X-Content-Type-Options", "X-Frame-Options", "Content-Security-Policy"} {
		if res.Header().Get(k) == "" {
			t.Errorf("falta %s", k)
		}
	}
	post := httptest.NewRecorder()
	h.ServeHTTP(post, httptest.NewRequest(http.MethodPost, "/", nil))
	if post.Code != 405 {
		t.Fatalf("POST: %d", post.Code)
	}
	if origenes([]byte("no json")) != "" || origenes([]byte(`{"x":"javascript:alert(1)"}`)) != "" {
		t.Fatal("origenes debe ignorar valores inválidos")
	}
}

func TestSalud(t *testing.T) {
	srv := httptest.NewServer(nuevoHandler(dist, ""))
	defer srv.Close()
	port := srv.URL[strings.LastIndex(srv.URL, ":")+1:]
	if salud(port) != 0 {
		t.Fatal("salud debió ser 0")
	}
	srv.Close()
	if salud(port) != 1 {
		t.Fatal("salud debió ser 1 con el servidor abajo")
	}
	sin := httptest.NewServer(nuevoHandler(fstest.MapFS{"index.html": dist["index.html"]}, ""))
	defer sin.Close()
	if salud(sin.URL[strings.LastIndex(sin.URL, ":")+1:]) != 1 {
		t.Fatal("sin config.json salud debió ser 1")
	}
}
