# Decisión A-0001 · Servidor del frontend: Go mínimo, no nginx

**Célula:** A · **Fecha:** 12-dic-2026 · **Estado:** aceptada en el borrador · **Cambia** lo dicho en el informe del Hito 1, §6.1 («nginx sirve la aplicación»)

Contexto y problema:
El frontend React se compila a archivos estáticos, pero necesita tres cosas que un servidor de archivos no da por defecto. (1) Al recargar `/seguimiento/:pedidoId` o `/producto/:id`, el servidor debe devolver `index.html` en vez de 404. (2) Las URL de las seis API deben poder cambiarse sin reconstruir la imagen; con `VITE_*` quedan fijas al compilar. (3) Una política CSP que permita llamar solo a esas URL.

Alternativas:
1. **nginx** con `try_files $uri /index.html` y `config.json` montado como volumen.
2. **Servidor Go mínimo** (el que trae la base docente), extendido con el respaldo de rutas y la lectura de `config.json` desde disco.
3. Seguir con `VITE_*` en el build. Se descarta porque no cumple (2): cambiar una URL obliga a reconstruir.

Elección y fundamento:
Se elige la opción 2.
- La imagen final es `scratch` con un binario. nginx agrega paquetes del sistema operativo que Grype escanea, y que en este curso ya fallan por CVE de busybox en imágenes alpine.
- El equipo ya escribe Go. La lógica de respaldo y de configuración cabe en ~100 líneas probadas con `go test`; en nginx sería configuración sin pruebas.
- La CSP `connect-src` se arma en cada solicitud a partir de `config.json`. Si cambia una URL, la CSP la sigue sin tocar nada más.
- `config.json` se sirve con `Cache-Control: no-store` y se lee en cada solicitud. Si no hay archivo montado (`CONFIG_PATH`), se usa el del build, con valores `localhost`.

Consecuencias y células afectadas:
- **Todas las células (B–E):** sus secciones leen la URL de su API con `useConfig().<servicio>` (`pedidos`, `inventario`, `pagos`, `despacho`, `notificaciones`). Las variables `VITE_*` desaparecen.
- **Compose:** el contenedor `frontend` monta `./frontend/config.json:/config/config.json:ro`.
- **Punto único de fallo** (Hito 1 §6.1): pasa a ser el contenedor `frontend` (Go) en vez de nginx; el análisis no cambia.
- Caché: el Hito 1 proponía caché corta para lecturas del frontend; por ahora el catálogo responde `Cache-Control: no-store` para todos, porque es más simple y no arriesga que B reciba un precio viejo. Se puede afinar después.
- Lo que se pierde frente a nginx: compresión gzip y HTTP/2 sin esfuerzo. No hacen falta para una demo local.

Evidencia y condición para revisar la decisión:
- `marketplace-frontend/server/main_test.go`: recarga de rutas, 404 de archivos inexistentes, cambio de `config.json` sin reconstruir y CSP.
- `evidencias/celula-a/fase4-frontend-rutas-config.txt`: las mismas pruebas con `curl` contra el binario.
- Se revisa si el frontend pasa a un hosting estático (Render): ahí no hay servidor propio, y `config.json` tendría que generarse al desplegar.
