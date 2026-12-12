// medir-latencia mide p50/p95/p99 de una URL con N solicitudes y C clientes concurrentes.
// Uso: go run ./herramientas/medir-latencia -url http://localhost:8081/api/v1/productos/p-001 -n 1000 -c 10
package main

import (
	"flag"
	"fmt"
	"io"
	"net/http"
	"os"
	"sort"
	"sync"
	"time"
)

func main() {
	url := flag.String("url", "http://localhost:8081/api/v1/productos/p-001", "URL a medir")
	n := flag.Int("n", 1000, "solicitudes totales")
	c := flag.Int("c", 10, "clientes concurrentes")
	calentar := flag.Int("calentar", 50, "solicitudes previas no medidas")
	flag.Parse()
	cliente := &http.Client{Timeout: 5 * time.Second}
	pedir := func() (time.Duration, int) {
		inicio := time.Now()
		res, err := cliente.Get(*url)
		if err != nil {
			return time.Since(inicio), 0
		}
		_, _ = io.Copy(io.Discard, res.Body)
		res.Body.Close()
		return time.Since(inicio), res.StatusCode
	}
	for i := 0; i < *calentar; i++ {
		pedir()
	}
	durs := make([]time.Duration, *n)
	codigos := map[int]int{}
	var mu sync.Mutex
	var wg sync.WaitGroup
	trabajo := make(chan int)
	inicio := time.Now()
	for w := 0; w < *c; w++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := range trabajo {
				d, cod := pedir()
				durs[i] = d
				mu.Lock()
				codigos[cod]++
				mu.Unlock()
			}
		}()
	}
	for i := 0; i < *n; i++ {
		trabajo <- i
	}
	close(trabajo)
	wg.Wait()
	total := time.Since(inicio)
	sort.Slice(durs, func(i, j int) bool { return durs[i] < durs[j] })
	pct := func(p float64) float64 { return float64(durs[int(p*float64(len(durs)-1))].Microseconds()) / 1000 }
	fmt.Printf("url=%s n=%d c=%d códigos=%v\n", *url, *n, *c, codigos)
	fmt.Printf("p50=%.2fms p95=%.2fms p99=%.2fms max=%.2fms rps=%.0f\n", pct(0.50), pct(0.95), pct(0.99), pct(1), float64(*n)/total.Seconds())
	if codigos[200] != *n {
		os.Exit(1)
	}
}
