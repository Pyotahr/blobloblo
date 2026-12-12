package transport

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestHealthContract(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/healthz", nil)
	res := httptest.NewRecorder()
	NewHandler().ServeHTTP(res, req)
	var body map[string]string
	if err := json.Unmarshal(res.Body.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if res.Code != http.StatusOK || body["status"] != "ok" || body["service"] == "" {
		t.Fatalf("respuesta inválida: %d %v", res.Code, body)
	}
}

func TestUnknownBusinessRoute(t *testing.T) {
	res := httptest.NewRecorder()
	NewHandler().ServeHTTP(res, httptest.NewRequest(http.MethodGet, "/pedidos", nil))
	if res.Code != http.StatusNotFound {
		t.Fatalf("la base no implementa negocio: %d", res.Code)
	}
}
