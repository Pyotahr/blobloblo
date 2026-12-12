// simular-pedido-b reproduce, como consumidor, lo que la célula B hace con el catálogo
// (contrato A §10): crear un pedido de p-001 × 2 copiando el precio, cambiar el precio en
// el catálogo y comprobar que el pedido conserva el precio copiado. NO reemplaza la prueba
// con el servicio-pedidos real; sirve para que A demuestre su lado del acuerdo.
//
// Uso (con PG* apuntando a la base del catálogo para cambiar el precio):
//
//	go run ./herramientas/simular-pedido-b -catalogo http://localhost:8081
package main

import (
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/utem-arquitectura-software-2026/servicio-catalogo/internal/adapters/postgres"
)

type producto struct {
	ID     string `json:"id"`
	Precio int64  `json:"precio"`
	Moneda string `json:"moneda"`
}

type pedido struct {
	ProductoID     string
	Cantidad       int64
	PrecioUnitario int64
	Total          int64
}

// consultar hace lo que B: GET con X-Correlation-ID y espera máxima de 3,5 s (acuerdos §5).
func consultar(base, id string) (producto, int, error) {
	req, _ := http.NewRequest(http.MethodGet, base+"/api/v1/productos/"+id, nil)
	req.Header.Set("X-Correlation-ID", fmt.Sprintf("sim-b-%d", time.Now().UnixNano()))
	res, err := (&http.Client{Timeout: 3500 * time.Millisecond}).Do(req)
	if err != nil {
		return producto{}, 0, err
	}
	defer res.Body.Close()
	var p producto
	if res.StatusCode == http.StatusOK {
		if err := json.NewDecoder(res.Body).Decode(&p); err != nil {
			return producto{}, res.StatusCode, err
		}
	}
	return p, res.StatusCode, nil
}

// crearPedido aplica la regla de B: sin 200 y precio >= 1, no hay pedido.
func crearPedido(base, id string, cantidad int64) (pedido, string) {
	p, status, err := consultar(base, id)
	switch {
	case err != nil:
		return pedido{}, "sin respuesta del catálogo: B responde 503 y NO crea el pedido (" + err.Error() + ")"
	case status == http.StatusNotFound:
		return pedido{}, "404: B responde 422 PRODUCTO_NO_ENCONTRADO y NO crea el pedido"
	case status != http.StatusOK || p.Precio < 1:
		return pedido{}, fmt.Sprintf("%d: B responde 503 y NO crea el pedido (nunca usa un precio por defecto)", status)
	}
	return pedido{ProductoID: id, Cantidad: cantidad, PrecioUnitario: p.Precio, Total: p.Precio * cantidad}, "creado"
}

func main() {
	base := flag.String("catalogo", "http://localhost:8081", "URL del catálogo")
	nuevoPrecio := flag.Int64("nuevo-precio", 12990, "precio al que se cambia p-001 durante la prueba")
	soloFalla := flag.Bool("solo-falla", false, "solo intentar crear un pedido (para catálogo detenido o lento)")
	flag.Parse()
	ok := true
	check := func(cond bool, msg string) {
		marca := "OK "
		if !cond {
			marca, ok = "ERR", false
		}
		fmt.Printf("[%s] %s\n", marca, msg)
	}
	if *soloFalla {
		inicio := time.Now()
		_, r := crearPedido(*base, "p-001", 2)
		check(r != "creado", fmt.Sprintf("catálogo no disponible -> %s (%.2f s)", r, time.Since(inicio).Seconds()))
		salir(ok)
	}
	ctx := context.Background()
	repo, err := postgres.Conectar(ctx, "catalogo")
	if err != nil {
		fmt.Println("PG*:", err)
		os.Exit(2)
	}
	defer repo.Cerrar()

	ped, r := crearPedido(*base, "p-001", 2)
	check(r == "creado" && ped.PrecioUnitario == 9990 && ped.Total == 19980,
		fmt.Sprintf("1. B crea pedido p-001 × 2 -> %s, precio copiado %d, total %d", r, ped.PrecioUnitario, ped.Total))

	check(repo.CambiarPrecio(ctx, "p-001", *nuevoPrecio) == nil, fmt.Sprintf("2. A cambia el precio de p-001 a %d en la base", *nuevoPrecio))
	p, status, _ := consultar(*base, "p-001")
	check(status == 200 && p.Precio == *nuevoPrecio, fmt.Sprintf("3. El catálogo ya publica %d (status %d)", p.Precio, status))
	check(ped.PrecioUnitario == 9990, fmt.Sprintf("4. El pedido ya creado conserva %d (no consulta de nuevo a A)", ped.PrecioUnitario))
	nuevo, _ := crearPedido(*base, "p-001", 2)
	check(nuevo.PrecioUnitario == *nuevoPrecio, fmt.Sprintf("5. Un pedido nuevo copia el precio vigente %d", nuevo.PrecioUnitario))

	_, r404 := crearPedido(*base, "p-999", 1)
	check(r404 != "creado", "6. p-999 -> "+r404)
	_, r400, _ := consultar(*base, "p_001")
	check(r400 == 400, fmt.Sprintf("7. id mal formado -> %d ID_INVALIDO (B no reintenta)", r400))

	check(repo.CambiarPrecio(ctx, "p-001", 9990) == nil, "8. Se restaura p-001 a 9990")
	salir(ok)
}

func salir(ok bool) {
	if !ok {
		os.Exit(1)
	}
	os.Exit(0)
}
