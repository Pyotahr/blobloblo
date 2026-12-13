# servicio-catalogo · Célula A

API de productos y precio vigente del marketplace Mercado Común. Implementa el contrato **v4 `1.0.0-rc.2`** (`marketplace-integracion/contratos/A-catalogo/openapi.yaml`). La consumen el frontend (listado y detalle) y la célula B (precio al crear un pedido).

## Endpoints

| Ruta | Respuestas | Notas |
|---|---|---|
| `GET /api/v1/productos` | 200, 503 | Lista completa, sin paginación |
| `GET /api/v1/productos/{id}` | 200, 400 `ID_INVALIDO`, 404 `NO_ENCONTRADO`, 503 `CATALOGO_NO_DISPONIBLE` | `id`: `^[A-Za-z0-9-]{1,40}$` |
| `GET /health` | 200 `{"estado":"ok"}` | No revisa la base |
| `GET /ready` | 200 `listo` / 503 `no_listo` | Hace ping a la base; lo usa el healthcheck de Compose |

`contrato/openapi.yaml` es una copia sin cambios de `A-catalogo/openapi.yaml` de los contratos v4 (sha256 `5a1fb689…d41666`). `TestContratoOpenAPI` valida cada respuesta real del servidor contra ese archivo con [kin-openapi](https://github.com/getkin/kin-openapi) (solo en pruebas; no entra al binario). Si el contrato cambia, se reemplaza la copia y se actualiza `versionContrato` en la prueba.

Todas las respuestas llevan `X-Correlation-ID` (el recibido, o un UUID nuevo). Los errores siguen el formato común `{codigo, mensaje, correlationId}`, con mensajes fijos que no filtran detalles internos.

## Arquitectura hexagonal

```
transport (HTTP) ──► application (casos de uso, plazo 2 s) ──► ports.RepositorioProductos
                                 │                                   ▲         ▲          ▲
                                 ▼                              postgres   memoria   latencia (decorador)
                              domain (Producto, reglas, errores)
```

- Puertos: entrada `ports.ConsultaCatalogo` (lo implementa `application.Catalogo`, lo usa `transport`) y salida `ports.RepositorioProductos`.
- `internal/domain`, `internal/application` e `internal/ports` no importan `net/http` ni `pgx`; se comprueba con `grep -rn 'net/http\|pgx' internal/domain internal/application internal/ports`.
- Cadena de plazos: núcleo **2 s** → servidor **3 s** (`TimeoutHandler`, con 503 en formato común) → B espera 3,5 s y el frontend 5 s.
- Un producto con precio < 1 o moneda ≠ CLP nunca se publica: el servicio responde 503 antes que un precio dudoso.

## Ejecutar

| Modo | Comando |
|---|---|
| Sin base (memoria) | `go run ./cmd/server` |
| Con PostgreSQL | `cp .env.example .env`, completar los valores y luego `set -a; . ./.env; set +a; go run ./cmd/server` |
| Compose (todo el sistema) | En `marketplace-integracion`: `docker compose up --build -d servicio-catalogo frontend` |
| Healthcheck | `/server salud` (la imagen es `scratch` y no tiene curl) |

## Variables

| Variable | Defecto | Uso |
|---|---|---|
| `PORT` | `8080` | Puerto HTTP |
| `CORS_ORIGEN` | vacío (sin CORS) | Origen del frontend: `http://localhost:8080` |
| `PGHOST` | vacío → repositorio en memoria | Host PostgreSQL. En PROD: Supabase |
| `PGPORT`, `PGDATABASE`, `PGUSER` | libpq | Conexión estándar |
| `PGPASSWORD` | — | **Solo en `.env` local**, nunca en Git ni en `VITE_*` |
| `PGSSLMODE`, `PGSSLROOTCERT` | — | Supabase: `verify-full` y `/certs/supabase-ca.crt` |
| `CATALOGO_ESQUEMA` | `catalogo` | Esquema propio de A |
| `MIGRAR_AL_INICIAR` | `false` | `true` aplica las migraciones pendientes (idempotentes, con advisory lock) |
| `CATALOGO_LATENCIA_EXTRA` | vacío | Falla simulada: `2500ms` provoca 503 por plazo en ~2 s |

## Datos

Las migraciones están incrustadas en el binario (`internal/adapters/postgres/migraciones/`):

| Versión | Contenido |
|---|---|
| `001_esquema` | `catalogo.productos` con `CHECK` de id, `precio >= 1` y `moneda = 'CLP'` |
| `002_datos_iniciales` | p-001 Botella deportiva 9990 · p-002 Polera técnica 14990 · p-003 Gorro de lana 5990 (idénticos a C), con `ON CONFLICT DO NOTHING` |
| `003_catalogo_ampliado` | p-004 a p-100: 97 productos para el campus (útiles, tecnología, ropa, deporte, accesorios, hogar, comida, libros). Son los mismos que `memoria.DatosAmpliados()`, y `TestAmpliadoCoincideConMigracion` lo comprueba. **C todavía no tiene stock para estos ids:** hasta que lo registre, B cancelaría su compra con `STOCK_INSUFICIENTE` |

La tabla `catalogo.migraciones` registra qué versiones ya se aplicaron. El pool usa `MaxConns = 4`, porque Supabase comparte su límite de conexiones entre las cinco células.

## Pruebas y mediciones

| Qué | Comando | Resultado (12-dic-2026, local) |
|---|---|---|
| Unitarias | `go test ./...` | Todas pasan |
| Contrato OpenAPI | `go test ./internal/transport -run Contrato -v` | 16 casos validados contra `contrato/openapi.yaml` (las 9 respuestas declaradas, cada una producida al menos una vez) y 11 respuestas que rompen el contrato, todas rechazadas |
| Integración PostgreSQL | `CATALOGO_PG_PRUEBA=1 go test ./...` (con `PG*`; usa esquemas `prueba_*` temporales) | Todas pasan |
| Cobertura | `CATALOGO_PG_PRUEBA=1 go test -coverpkg=./cmd/...,./internal/... -coverprofile=cobertura.out ./cmd/... ./internal/... && go tool cover -func=cobertura.out` | **91,0 %** (cmd + internal) |
| Latencia | `go run ./herramientas/medir-latencia -n 2000 -c 10` | **p95 = 2 ms** (p99 3 ms) |
| Consumidor B (simulado) | `go run ./herramientas/simular-pedido-b` | 8/8 OK: el pedido conserva 9990 |

Las evidencias están en `marketplace-integracion/evidencias/celula-a/`.

## Decisiones

En `marketplace-integracion/decisiones/`: [A-0001 servidor del frontend](../marketplace-integracion/decisiones/A-0001-servidor-del-frontend.md) y [A-0002 rutas](../marketplace-integracion/decisiones/A-0002-estrategia-de-rutas.md). Las decisiones del catálogo (SQL en vez de NoSQL, plazo de 2 s, lecturas sin caché) vienen del informe del Hito 1.
