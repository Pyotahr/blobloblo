# Frontend React · Mercado Común

Frontend único del marketplace. La célula A mantiene la estructura común y la pantalla de catálogo; las células B–E montan su sección en ranuras propias ([guía](docs/COMO-AGREGAR-TU-SECCION.md)).

## Ejecutar

| Paso | Comando |
|---|---|
| Instalar | `npm ci` |
| Desarrollo (Vite) | `npm run dev` → http://localhost:5173 (lee `public/config.json`) |
| Verificar | `npm run lint` · `npm test` · `npm run build` |
| Formatos móviles | `npm run test:moviles` con el sitio en :8080 y el catálogo en marcha (requiere Chrome): 7 tamaños, 10 rutas y 9 acciones táctiles. No reemplaza probar en un teléfono real |
| Servidor de producción | `npm run build && cp -R dist/. server/dist/ && go run ./server` |
| Pruebas del servidor | `go test ./server` (después de copiar `dist`) |

## Configuración

| Variable | Defecto | Uso |
|---|---|---|
| `PORT` | `8080` | Puerto del servidor Go |
| `CONFIG_PATH` | `/config/config.json` | `config.json` montado con las URL de las seis API. Se lee en cada solicitud: cambiar una URL **no** exige reconstruir la imagen ([ADR A-0001](../marketplace-integracion/decisiones/A-0001-servidor-del-frontend.md)) |

No hay variables `VITE_*`: las URL son públicas y viven en `config.json`, que nunca lleva secretos.

## Estructura

| Ruta | Contenido |
|---|---|
| `src/comun/` | Estructura común (A): rutas, `config.json`, cliente HTTP de 5 s, estados de pantalla, ranuras |
| `src/secciones/a-catalogo/` | Catálogo, detalle de producto y estructura de las pantallas de compra y seguimiento (A) |
| `src/secciones/{b,c,d,e}-*/` | Espacios de cada célula |
| `server/main.go` | Servidor estático: respaldo de rutas a `index.html`, `config.json` desde disco y CSP |

Rutas: `/`, `/producto/:id`, `/compra/:id`, `/seguimiento/:pedidoId` y 404 ([ADR A-0002](../marketplace-integracion/decisiones/A-0002-estrategia-de-rutas.md) y [A-0004](../marketplace-integracion/decisiones/A-0004-pantalla-de-compra.md)).

## Pipeline

Seguridad de secretos y dependencias, lint y pruebas, SAST con Semgrep, build Docker, escaneo de la imagen con Grype y DAST con ZAP. Ver [docs/SEGURIDAD.md](docs/SEGURIDAD.md).
