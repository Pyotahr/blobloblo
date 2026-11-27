# Catálogo y precios · Célula A

Base docente Go. Implementa únicamente `GET /healthz`; no implementa las reglas del marketplace ni demuestra todavía arquitectura hexagonal completa.

## Uso

Go 1.27.4: `go run ./cmd/server`. Pruebas: `go test -race ./...`; lint: `go vet ./...` y `gofmt -l .`.
Docker: `docker build -t servicio-catalogo:local .` y `docker run --rm -p 8081:8080 servicio-catalogo:local`.

## Trabajo del equipo

Implementar contratos y criterios del [enunciado](https://github.com/utem-arquitectura-software-2026/marketplace-integracion/blob/main/ENUNCIADO.md). Aportar la sección correspondiente al frontend React y conectar su servicio al Compose común. El endpoint de salud no comprueba persistencia ni mensajería.

## Pipeline

Seguridad de secretos y dependencias, lint/pruebas, SAST con Semgrep Community Edition, build Docker, scan de la misma imagen con Grype y DAST con OWASP ZAP Baseline en contenedor temporal. Requiere aprobar seguridad, lint y SAST antes de construir. No requiere cuenta ni token para análisis. No publica imágenes ni realiza un despliegue permanente.

[Política, alcance y reportes de seguridad](docs/SEGURIDAD.md). Las capacidades de negocio y su cobertura de pruebas siguen a cargo de las células.
