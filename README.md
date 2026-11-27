# Catálogo y precios · Célula A

Base docente Go. Implementa únicamente `GET /healthz`; no implementa las reglas del marketplace ni demuestra todavía arquitectura hexagonal completa.

## Uso

Go 1.27.4: `go run ./cmd/server`. Pruebas: `go test -race ./...`; lint: `go vet ./...` y `gofmt -l .`.
Docker: `docker build -t servicio-catalogo:local .` y `docker run --rm -p 8081:8080 servicio-catalogo:local`.

## Trabajo del equipo

Implementar contratos y criterios del [enunciado](https://github.com/utem-arquitectura-software-2026/marketplace-integracion/blob/main/ENUNCIADO.md). Aportar la sección correspondiente al frontend React y conectar su servicio al Compose común. El endpoint de salud no comprueba persistencia ni mensajería.

## Pipeline

Seguridad (Gitleaks CLI y govulncheck), lint/pruebas, Sonar con Quality Gate, construcción Docker y análisis de esa misma imagen con Grype. Hallazgos altos/críticos bloquean el análisis de imagen. No se publican imágenes ni se despliega automáticamente. Revisar [configuración de Sonar](docs/SONAR.md): sin configurar, esa etapa falla explícitamente. El build/scan puede ejecutarse para diagnosticar aunque Sonar no esté listo; una entrega completa requiere todos los controles aplicables aprobados.
