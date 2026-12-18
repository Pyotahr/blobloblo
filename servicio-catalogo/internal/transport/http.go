// Package transport es el adaptador de entrada HTTP. Traduce el contrato v4
// (A-catalogo/openapi.yaml 1.0.0-rc.2) a llamadas al núcleo.
package transport

import (
	"context"
	"crypto/rand"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"regexp"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/domain"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/ports"
)

// PlazoServidor: el catálogo responde, aunque sea con 503, antes de 3 s (B espera 3,5 s).
const PlazoServidor = 3 * time.Second

// Config agrupa las dependencias del handler.
type Config struct {
	Catalogo   ports.ConsultaCatalogo
	Listo      func(ctx context.Context) error // nil: /ready responde siempre listo
	CORSOrigen string                          // vacío: sin CORS
	Plazo      time.Duration                   // <= 0: PlazoServidor
	Log        *slog.Logger
}

type productoJSON struct {
	ID            string `json:"id"`
	Nombre        string `json:"nombre"`
	Descripcion   string `json:"descripcion"`
	Precio        int64  `json:"precio"`
	Moneda        string `json:"moneda"`
	ActualizadoEn string `json:"actualizadoEn"`
	// Categoria es opcional y aditiva: los consumidores que no la conocen la ignoran.
	Categoria string `json:"categoria,omitempty"`
}

type errorJSON struct {
	Codigo        string `json:"codigo"`
	Mensaje       string `json:"mensaje"`
	CorrelationID string `json:"correlationId"`
}

// Mensajes fijos: no repiten datos del cliente ni detalles internos (acuerdos §3).
const (
	msgIDInvalido   = "id con formato inválido"
	msgNoEncontrado = "no existe el producto indicado"
	msgNoDisponible = "catálogo no disponible, intente más tarde"
	msgSinRuta      = "no existe la ruta indicada"
	msgMetodo       = "método no permitido, la API del catálogo es de solo lectura"
)

type claveCorrelacion struct{}

// correlacionValida acepta UUID y otros identificadores razonables, nunca texto arbitrario en logs.
var correlacionValida = regexp.MustCompile(`^[A-Za-z0-9._:-]{1,128}$`)

func nuevoUUID() string {
	var b [16]byte
	_, _ = rand.Read(b[:])
	b[6] = b[6]&0x0f | 0x40
	b[8] = b[8]&0x3f | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}

func correlacion(r *http.Request) string {
	id, _ := r.Context().Value(claveCorrelacion{}).(string)
	return id
}

// NewHandler arma rutas y middleware: cabeceras de seguridad, correlación, CORS, plazo y log.
func NewHandler(cfg Config) http.Handler {
	if cfg.Plazo <= 0 {
		cfg.Plazo = PlazoServidor
	}
	if cfg.Log == nil {
		cfg.Log = slog.Default()
	}
	h := &handler{cfg: cfg}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", h.health)
	mux.HandleFunc("GET /ready", h.ready)
	mux.HandleFunc("GET /api/v1/productos", h.listar)
	mux.HandleFunc("GET /api/v1/productos/{id}", h.obtener)
	// Sin estos patrones, ServeMux respondería 404/405 en texto plano, sin el formato común de error.
	// Las rutas conocidas con otro método dan 405; GET tiene precedencia por ser más específico.
	for _, ruta := range []string{"/health", "/ready", "/api/v1/productos", "/api/v1/productos/{id}"} {
		mux.HandleFunc(ruta, h.metodoNoPermitido)
	}
	mux.HandleFunc("/", h.rutaDesconocida)
	return h.middleware(mux)
}

type handler struct{ cfg Config }

type registro struct {
	http.ResponseWriter
	codigo int
}

func (r *registro) WriteHeader(c int) { r.codigo = c; r.ResponseWriter.WriteHeader(c) }

func (h *handler) middleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		inicio := time.Now()
		cid := r.Header.Get("X-Correlation-ID")
		if !correlacionValida.MatchString(cid) {
			cid = nuevoUUID()
		}
		hd := w.Header()
		hd.Set("X-Correlation-ID", cid)
		hd.Set("X-Content-Type-Options", "nosniff")
		hd.Set("X-Frame-Options", "DENY")
		hd.Set("Referrer-Policy", "no-referrer")
		hd.Set("Cache-Control", "no-store")
		hd.Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'")
		if h.cfg.CORSOrigen != "" {
			hd.Add("Vary", "Origin")
			if r.Header.Get("Origin") == h.cfg.CORSOrigen {
				hd.Set("Access-Control-Allow-Origin", h.cfg.CORSOrigen)
				hd.Set("Access-Control-Expose-Headers", "X-Correlation-ID, Retry-After, Idempotent-Replayed, Location")
			}
		}
		rec := &registro{ResponseWriter: w, codigo: http.StatusOK}
		if r.Method == http.MethodOptions {
			h.preflight(rec, r)
		} else {
			ctx := context.WithValue(r.Context(), claveCorrelacion{}, cid)
			cuerpo503, _ := json.Marshal(errorJSON{"CATALOGO_NO_DISPONIBLE", msgNoDisponible, cid})
			hd.Set("Content-Type", "application/json")
			// Red de seguridad: si algo excede 3 s, el cliente recibe 503 con el formato común.
			http.TimeoutHandler(next, h.cfg.Plazo, string(cuerpo503)).ServeHTTP(rec, r.WithContext(ctx))
		}
		h.cfg.Log.Info("solicitud", "correlationId", cid, "metodo", r.Method, "ruta", r.URL.Path,
			"estado", rec.codigo, "duracionMs", time.Since(inicio).Milliseconds())
	})
}

func (h *handler) preflight(w http.ResponseWriter, r *http.Request) {
	if h.cfg.CORSOrigen == "" || r.Header.Get("Origin") != h.cfg.CORSOrigen {
		w.WriteHeader(http.StatusForbidden)
		return
	}
	hd := w.Header()
	hd.Set("Access-Control-Allow-Methods", "GET, OPTIONS")
	hd.Set("Access-Control-Allow-Headers", "Content-Type, Idempotency-Key, X-Correlation-ID")
	hd.Set("Access-Control-Max-Age", "600")
	w.WriteHeader(http.StatusNoContent)
}

func escribir(w http.ResponseWriter, codigo int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(codigo)
	_ = json.NewEncoder(w).Encode(v)
}

func (h *handler) error(w http.ResponseWriter, r *http.Request, err error) {
	cid := correlacion(r)
	switch {
	case errors.Is(err, domain.ErrIDInvalido):
		escribir(w, http.StatusBadRequest, errorJSON{"ID_INVALIDO", msgIDInvalido, cid})
	case errors.Is(err, domain.ErrNoEncontrado):
		escribir(w, http.StatusNotFound, errorJSON{"NO_ENCONTRADO", msgNoEncontrado, cid})
	default:
		h.cfg.Log.Warn("catálogo no disponible", "correlationId", cid, "causa", err.Error())
		escribir(w, http.StatusServiceUnavailable, errorJSON{"CATALOGO_NO_DISPONIBLE", msgNoDisponible, cid})
	}
}

func aJSON(p domain.Producto) productoJSON {
	return productoJSON{p.ID, p.Nombre, p.Descripcion, p.Precio, p.Moneda, p.ActualizadoEn.UTC().Format(time.RFC3339), p.Categoria}
}

func (h *handler) listar(w http.ResponseWriter, r *http.Request) {
	ps, err := h.cfg.Catalogo.Listar(r.Context())
	if err != nil {
		h.error(w, r, err)
		return
	}
	out := make([]productoJSON, 0, len(ps))
	for _, p := range ps {
		out = append(out, aJSON(p))
	}
	escribir(w, http.StatusOK, out)
}

func (h *handler) obtener(w http.ResponseWriter, r *http.Request) {
	p, err := h.cfg.Catalogo.Obtener(r.Context(), r.PathValue("id"))
	if err != nil {
		h.error(w, r, err)
		return
	}
	escribir(w, http.StatusOK, aJSON(p))
}

func (h *handler) rutaDesconocida(w http.ResponseWriter, r *http.Request) {
	escribir(w, http.StatusNotFound, errorJSON{"NO_ENCONTRADO", msgSinRuta, correlacion(r)})
}

func (h *handler) metodoNoPermitido(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Allow", "GET, HEAD, OPTIONS")
	escribir(w, http.StatusMethodNotAllowed, errorJSON{"METODO_NO_PERMITIDO", msgMetodo, correlacion(r)})
}

func (h *handler) health(w http.ResponseWriter, _ *http.Request) {
	escribir(w, http.StatusOK, map[string]string{"estado": "ok"})
}

func (h *handler) ready(w http.ResponseWriter, r *http.Request) {
	if h.cfg.Listo != nil {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if err := h.cfg.Listo(ctx); err != nil {
			h.cfg.Log.Warn("no listo", "correlationId", correlacion(r), "causa", err.Error())
			escribir(w, http.StatusServiceUnavailable, map[string]string{"estado": "no_listo"})
			return
		}
	}
	escribir(w, http.StatusOK, map[string]string{"estado": "listo"})
}
