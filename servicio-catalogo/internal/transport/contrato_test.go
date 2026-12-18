package transport

// Prueba de contrato: cada respuesta real del adaptador HTTP se valida contra
// contrato/openapi.yaml (copia de A-catalogo/openapi.yaml 1.0.0-rc.2, contratos v4).
// Si el código o el contrato cambian sin acuerdo, esta prueba falla.

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"sort"
	"strings"
	"testing"
	"time"

	"github.com/getkin/kin-openapi/openapi3"
	"github.com/getkin/kin-openapi/openapi3filter"
	"github.com/getkin/kin-openapi/routers"
	"github.com/getkin/kin-openapi/routers/gorillamux"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/memoria"
	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/application"
)

const (
	rutaContrato    = "../../contrato/openapi.yaml"
	versionContrato = "1.0.0-rc.2"
	// Servidor declarado en el contrato; el enrutador de kin-openapi exige que coincida.
	baseContrato = "http://localhost:8081"
)

type contrato struct {
	doc    *openapi3.T
	router routers.Router
}

func cargarContrato(t *testing.T) contrato {
	t.Helper()
	ctx := context.Background()
	doc, err := openapi3.NewLoader().LoadFromFile(rutaContrato)
	if err != nil {
		t.Fatalf("no se pudo leer el contrato: %v", err)
	}
	if err := doc.Validate(ctx, openapi3.EnableSchemaFormatValidation()); err != nil {
		t.Fatalf("el contrato no es un OpenAPI válido: %v", err)
	}
	if doc.Info.Version != versionContrato {
		t.Fatalf("versión del contrato %q, se esperaba %q", doc.Info.Version, versionContrato)
	}
	router, err := gorillamux.NewRouter(doc)
	if err != nil {
		t.Fatalf("enrutador: %v", err)
	}
	return contrato{doc, router}
}

// revisar hace la solicitud y compara la respuesta con el contrato. Devuelve la clave
// "MÉTODO ruta-del-contrato estado", para medir qué parte del contrato se cubrió, y las violaciones.
func (c contrato) revisar(h http.Handler, ruta string, cab map[string]string) (string, *httptest.ResponseRecorder, []error) {
	req := httptest.NewRequest(http.MethodGet, baseContrato+ruta, nil)
	for k, v := range cab {
		req.Header.Set(k, v)
	}
	res := httptest.NewRecorder()
	h.ServeHTTP(res, req)

	ruteo, params, err := c.router.FindRoute(req)
	if err != nil {
		return "", res, []error{fmt.Errorf("%s no está en el contrato: %w", ruta, err)}
	}
	var violaciones []error
	opciones := &openapi3filter.Options{
		IncludeResponseStatus:   true, // un código no declarado es una violación
		MultiError:              true,
		SchemaValidationOptions: []openapi3.SchemaValidationOption{openapi3.EnableFormatValidation()},
	}
	entrada := &openapi3filter.RequestValidationInput{Request: req, PathParams: params, Route: ruteo, Options: opciones}
	salida := &openapi3filter.ResponseValidationInput{
		RequestValidationInput: entrada,
		Status:                 res.Code,
		Header:                 res.Header(),
		Body:                   io.NopCloser(bytes.NewReader(res.Body.Bytes())),
		Options:                opciones,
	}
	if err := openapi3filter.ValidateResponse(context.Background(), salida); err != nil {
		violaciones = append(violaciones, err)
	}

	// El contrato declara X-Correlation-ID en estas respuestas, pero OpenAPI 3.0 no permite
	// exigirla en el esquema; aquí se exige y se compara con correlationId del cuerpo.
	if declarada := ruteo.Operation.Responses.Status(res.Code); declarada != nil && declarada.Value.Headers["X-Correlation-ID"] != nil {
		cid := res.Header().Get("X-Correlation-ID")
		if cid == "" {
			violaciones = append(violaciones, errors.New("falta la cabecera X-Correlation-ID"))
		}
		if res.Code >= 400 {
			var e struct {
				CorrelationID string `json:"correlationId"`
			}
			_ = json.Unmarshal(res.Body.Bytes(), &e)
			if e.CorrelationID != cid {
				violaciones = append(violaciones, fmt.Errorf("correlationId %q distinto de la cabecera %q", e.CorrelationID, cid))
			}
		}
	}
	return fmt.Sprintf("GET %s %d", ruteo.Path, res.Code), res, violaciones
}

// respuestasDeclaradas lista todas las combinaciones "MÉTODO ruta estado" del contrato.
func (c contrato) respuestasDeclaradas() []string {
	var out []string
	for ruta, item := range c.doc.Paths.Map() {
		for metodo, op := range item.Operations() {
			for estado := range op.Responses.Map() {
				out = append(out, fmt.Sprintf("%s %s %s", metodo, ruta, estado))
			}
		}
	}
	sort.Strings(out)
	return out
}

func TestContratoOpenAPI(t *testing.T) {
	c := cargarContrato(t)
	catalogo := append(memoria.DatosIniciales(), memoria.DatosAmpliados()...)
	sano := servidor(memoria.Nuevo(catalogo), nil)

	repoCaido := memoria.Nuevo(catalogo)
	repoCaido.Falla = errors.New("conexión rechazada a 10.0.0.1")
	baseCaida := servidor(repoCaido, func(context.Context) error { return errors.New("sin base") })

	repoLento := memoria.Nuevo(catalogo)
	repoLento.Demora = 10 * time.Second
	// Núcleo y servidor con plazos cortos para no esperar 2 y 3 s reales.
	nucleoCorta := NewHandler(Config{Catalogo: application.NuevoCatalogo(repoLento, 30*time.Millisecond), Log: silencio})
	servidorCorta := NewHandler(Config{Catalogo: lento{}, Plazo: 30 * time.Millisecond, Log: silencio})

	cid := map[string]string{"X-Correlation-ID": "7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b"}
	casos := []struct {
		nombre string
		h      http.Handler
		ruta   string
		cab    map[string]string
		estado int
	}{
		{"catálogo de 120 productos", sano, "/api/v1/productos", cid, 200},
		{"catálogo vacío", servidor(memoria.Nuevo(nil), nil), "/api/v1/productos", nil, 200},
		{"producto del acuerdo con C", sano, "/api/v1/productos/p-001", cid, 200},
		{"producto ampliado", sano, "/api/v1/productos/p-120", nil, 200},
		{"id mal formado", sano, "/api/v1/productos/p_001", nil, 400},
		{"id de 41 caracteres", sano, "/api/v1/productos/" + strings.Repeat("a", 41), nil, 400},
		{"id inexistente", sano, "/api/v1/productos/p-999", cid, 404},
		{"lista con base caída", baseCaida, "/api/v1/productos", nil, 503},
		{"detalle con base caída", baseCaida, "/api/v1/productos/p-001", nil, 503},
		{"base lenta: corta el núcleo", nucleoCorta, "/api/v1/productos/p-001", nil, 503},
		{"red de seguridad del servidor", servidorCorta, "/api/v1/productos", nil, 503},
		{"correlación maliciosa se reemplaza", sano, "/api/v1/productos/p-999", map[string]string{"X-Correlation-ID": "x;Set-Cookie=a"}, 404},
		{"salud", sano, "/health", nil, 200},
		{"salud no revisa la base", baseCaida, "/health", nil, 200},
		{"preparado", sano, "/ready", nil, 200},
		{"no preparado", baseCaida, "/ready", nil, 503},
	}

	cubiertas := map[string]bool{}
	for _, caso := range casos {
		t.Run(caso.nombre, func(t *testing.T) {
			clave, res, violaciones := c.revisar(caso.h, caso.ruta, caso.cab)
			for _, v := range violaciones {
				t.Errorf("GET %s -> %d no cumple el contrato: %v\ncuerpo: %s", caso.ruta, res.Code, v, res.Body.String())
			}
			if res.Code != caso.estado {
				t.Fatalf("estado %d, se esperaba %d: %s", res.Code, caso.estado, res.Body.String())
			}
			cubiertas[clave] = true
		})
	}

	// Cada respuesta que el contrato declara debe haberse producido y validado al menos una vez.
	declaradas := c.respuestasDeclaradas()
	for _, d := range declaradas {
		if !cubiertas[d] {
			t.Errorf("el contrato declara %q y ninguna prueba la produjo", d)
		}
	}
	if len(cubiertas) != len(declaradas) {
		t.Errorf("se produjeron respuestas fuera del contrato: %v", cubiertas)
	}
}

// El validador debe rechazar respuestas que rompen el contrato; si no, la prueba anterior no demuestra nada.
func TestContratoDetectaViolaciones(t *testing.T) {
	c := cargarContrato(t)
	const fecha = `"actualizadoEn":"2026-12-05T12:00:00Z"`
	malos := []struct {
		nombre string
		ruta   string
		estado int
		cuerpo string
	}{
		{"precio como texto", "/api/v1/productos/p-001", 200, `{"id":"p-001","nombre":"x","descripcion":"x","precio":"9990","moneda":"CLP",` + fecha + `}`},
		{"falta moneda", "/api/v1/productos/p-001", 200, `{"id":"p-001","nombre":"x","descripcion":"x","precio":9990,` + fecha + `}`},
		{"moneda distinta de CLP", "/api/v1/productos/p-001", 200, `{"id":"p-001","nombre":"x","descripcion":"x","precio":9990,"moneda":"USD",` + fecha + `}`},
		{"precio cero", "/api/v1/productos/p-001", 200, `{"id":"p-001","nombre":"x","descripcion":"x","precio":0,"moneda":"CLP",` + fecha + `}`},
		{"fecha sin formato", "/api/v1/productos/p-001", 200, `{"id":"p-001","nombre":"x","descripcion":"x","precio":9990,"moneda":"CLP","actualizadoEn":"5 de diciembre"}`},
		{"código de error inventado", "/api/v1/productos/p-999", 404, `{"codigo":"NOT_FOUND","mensaje":"x","correlationId":"a"}`},
		{"error sin correlationId", "/api/v1/productos/p-999", 404, `{"codigo":"NO_ENCONTRADO","mensaje":"x"}`},
		{"correlationId distinto de la cabecera", "/api/v1/productos/p-999", 404, `{"codigo":"NO_ENCONTRADO","mensaje":"x","correlationId":"b"}`},
		{"estado no declarado", "/api/v1/productos/p-001", 500, `{"codigo":"CATALOGO_NO_DISPONIBLE","mensaje":"x","correlationId":"a"}`},
		{"lista que no es arreglo", "/api/v1/productos", 200, `{"productos":[]}`},
		{"estado de salud inventado", "/ready", 200, `{"estado":"verde"}`},
	}
	for _, m := range malos {
		t.Run(m.nombre, func(t *testing.T) {
			falso := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				w.Header().Set("Content-Type", "application/json")
				w.Header().Set("X-Correlation-ID", "a")
				w.WriteHeader(m.estado)
				_, _ = io.WriteString(w, m.cuerpo)
			})
			if _, _, violaciones := c.revisar(falso, m.ruta, nil); len(violaciones) == 0 {
				t.Errorf("el validador aceptó una respuesta que rompe el contrato: %s", m.cuerpo)
			}
		})
	}
}
