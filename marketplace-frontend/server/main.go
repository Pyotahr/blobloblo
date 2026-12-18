// Servidor estático del frontend (ADR 0001): sirve el build de React incrustado,
// responde index.html para las rutas del cliente y lee config.json desde disco.
package main

import (
	"bytes"
	"context"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"path"
	"sort"
	"strings"
	"syscall"
	"time"
)

//go:embed dist
var assets embed.FS

func main() {
	// "frontend salud" lo usa el healthcheck de Compose (la imagen scratch no tiene curl).
	if len(os.Args) > 1 && os.Args[1] == "salud" {
		os.Exit(salud(os.Getenv("PORT")))
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := ejecutar(ctx, os.Getenv, assets); err != nil {
		slog.Error("server", "error", err.Error())
		os.Exit(1)
	}
}

// ejecutar sirve el build según el entorno hasta que ctx se cancele (así se puede probar).
func ejecutar(ctx context.Context, env func(string) string, embebidos fs.FS) error {
	files, err := fs.Sub(embebidos, "dist")
	if err != nil {
		return fmt.Errorf("dist: %w", err)
	}
	port := env("PORT")
	if port == "" {
		port = "8080"
	}
	configPath := env("CONFIG_PATH")
	if configPath == "" {
		configPath = "/config/config.json"
	}
	server := &http.Server{Addr: ":" + port, Handler: nuevoHandler(files, configPath), ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout: 10 * time.Second, WriteTimeout: 10 * time.Second, IdleTimeout: 60 * time.Second}
	errs := make(chan error, 1)
	go func() { errs <- server.ListenAndServe() }()
	slog.Info("frontend iniciado", "port", port, "config", configPath)
	select {
	case err := <-errs:
		return err
	case <-ctx.Done():
	}
	apagar, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := server.Shutdown(apagar); err != nil && !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}

func salud(port string) int {
	if port == "" {
		port = "8080"
	}
	res, err := (&http.Client{Timeout: 3 * time.Second}).Get("http://127.0.0.1:" + port + "/config.json")
	if err != nil {
		return 1
	}
	res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return 1
	}
	return 0
}

// leerConfig prefiere el archivo montado; si no existe usa el config.json del build.
func leerConfig(files fs.FS, configPath string) ([]byte, error) {
	if b, err := os.ReadFile(configPath); err == nil {
		return b, nil
	}
	return fs.ReadFile(files, "config.json")
}

// origenes extrae los orígenes de config.json para permitirlos en connect-src.
func origenes(config []byte) string {
	var m map[string]string
	if json.Unmarshal(config, &m) != nil {
		return ""
	}
	set := map[string]bool{}
	for _, v := range m {
		if u, err := url.Parse(v); err == nil && (u.Scheme == "http" || u.Scheme == "https") && u.Host != "" {
			set[u.Scheme+"://"+u.Host] = true
		}
	}
	out := make([]string, 0, len(set))
	for o := range set {
		out = append(out, o)
	}
	sort.Strings(out)
	return strings.Join(out, " ")
}

func nuevoHandler(files fs.FS, configPath string) http.Handler {
	static := http.FileServer(http.FS(files))
	index, _ := fs.ReadFile(files, "index.html")
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := w.Header()
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("X-Frame-Options", "DENY")
		h.Set("Referrer-Policy", "no-referrer")
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			h.Set("Allow", "GET, HEAD")
			http.Error(w, "método no permitido", http.StatusMethodNotAllowed)
			return
		}
		config, cfgErr := leerConfig(files, configPath)
		h.Set("Content-Security-Policy", "default-src 'self'; connect-src 'self' "+origenes(config)+
			"; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
		limpia := path.Clean("/" + r.URL.Path)
		switch {
		case limpia == "/config.json":
			if cfgErr != nil {
				http.Error(w, "config.json no disponible", http.StatusServiceUnavailable)
				return
			}
			h.Set("Content-Type", "application/json")
			h.Set("Cache-Control", "no-store")
			http.ServeContent(w, r, "config.json", time.Time{}, bytes.NewReader(config))
		case limpia == "/" || limpia == "/index.html":
			servirIndex(w, r, index)
		case strings.HasPrefix(limpia, "/assets/"):
			if !esArchivo(files, limpia) {
				http.NotFound(w, r)
				return
			}
			h.Set("Cache-Control", "public, max-age=31536000, immutable")
			static.ServeHTTP(w, r)
		default:
			if esArchivo(files, limpia) {
				static.ServeHTTP(w, r)
				return
			}
			// Un archivo inexistente (con extensión) es 404; una ruta del cliente recibe index.html.
			if path.Ext(limpia) != "" {
				http.NotFound(w, r)
				return
			}
			servirIndex(w, r, index)
		}
	})
}

// esArchivo dice si la ruta es un archivo del build. Las carpetas quedan fuera a propósito:
// http.FileServer listaría su contenido (p. ej. /productos/ o /assets/).
func esArchivo(files fs.FS, limpia string) bool {
	st, err := fs.Stat(files, strings.TrimPrefix(limpia, "/"))
	return err == nil && !st.IsDir()
}

// servirIndex entrega el index.html incrustado en el build (contenido fijo, sin datos del cliente).
func servirIndex(w http.ResponseWriter, r *http.Request, index []byte) {
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	http.ServeContent(w, r, "index.html", time.Time{}, bytes.NewReader(index))
}
