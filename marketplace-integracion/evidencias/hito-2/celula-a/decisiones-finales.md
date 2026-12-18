# Célula A · decisiones finales, limitaciones y uso de IA · Hito 2

## Decisiones finales

| Decisión | Cambio respecto del Hito 1 | Fundamento | Registro |
|---|---|---|---|
| Servidor del frontend en Go mínimo, no nginx | Sí: el Hito 1 proponía nginx | Imagen `scratch` sin paquetes del sistema, respaldo de rutas y `config.json` leído en cada solicitud, todo con pruebas en Go | [A-0001](../../../decisiones/A-0001-servidor-del-frontend.md) |
| Rutas con History API, sin biblioteca | No | Tres rutas y un 404; una biblioteca no aporta lo suficiente para justificar otra dependencia | [A-0002](../../../decisiones/A-0002-estrategia-de-rutas.md) |
| Catálogo en SQL, escalamiento horizontal sin estado, pool de 4 conexiones | Se precisa: métrica de escalamiento y consumo de conexiones de Supabase | Estructura fija con reglas en `CHECK`; NoSQL lo cubre E; Supabase comparte su límite de conexiones | [A-0003](../../../decisiones/A-0003-sql-escalamiento-y-disponibilidad-del-catalogo.md) |
| Salud en `GET /health` y preparación en `GET /ready` | Sí: la base docente usa `/healthz` | Acuerdos v4. `/ready` comprueba la base y lo usa el healthcheck de Compose | `contratos/A-catalogo/contrato.md` §3 |
| Catálogo de 120 productos (p-001 a p-120) | Sí: el Hito 1 tenía 3. La ejecución de la [matriz](matriz.md) del 13-dic usó 100 | El profesor pidió más de 100 productos el 13-dic. Con 120 hay al menos 10 por categoría. p-001 a p-003 conservan id y precio (datos compartidos con C) | Migración `003_categorias_y_catalogo_ampliado.sql` |
| Campo opcional `categoria` en `Producto` | Sí: no estaba en el Hito 1 ni en el contrato v4 | Mejora que el Hito 1 no previó: con 120 productos, el frontend necesita agrupar y filtrar por categoría, y sin este campo tendría que deducirla del nombre. Es un cambio compatible (contrato, §4.6 del Hito 1): B y el frontend ignoran los campos que no conocen (§4.2), así que no rompe a ningún consumidor | Pendiente: agregarlo a `contratos/A-catalogo/openapi.yaml` como campo opcional mediante un PR revisado por B y el frontend (regla de cambios del Hito 1, §1.3) |
| Pantalla de compra propia `/compra/:id`, con el botón «Comprar» de A | Sí: en el Hito 1 la compra era una ranura de B dentro de la ficha y el 202 llevaba al seguimiento | El enunciado pide tres pantallas (catálogo, compra y seguimiento) y la compra no tenía la suya. El botón es navegación (A); B llena el pedido, C la disponibilidad, D el resultado del pago (solo consulta: el cobro lo pide B) y E los avisos, también en la campana | [A-0004](../../../decisiones/A-0004-pantalla-de-compra.md) |
| Sin caché (`Cache-Control: no-store`) | Sí: el Hito 1 proponía una caché corta para el frontend | B nunca debe recibir un precio viejo, y la latencia medida no lo justifica | A-0001 y A-0003 |

## Limitaciones

| Limitación | Efecto | Qué haría A en cuanto se habilite |
|---|---|---|
| B y C no tienen código en la organización | El intercambio real con B y C no se ejecutó. La fila «Pruebas comunes» de la [matriz](matriz.md) queda sin ejecutar | Repetir `escenarios.sh` con `servicio-pedidos` y `servicio-inventario` en Compose y reemplazar `simular-pedido-b` por B real |
| Sin credencial de Supabase | Ni la conexión con `verify-full` ni el p95 contra Supabase se ejecutaron | Configurar `CATALOGO_PG*` en `.env`, comprobar `/ready` = 200 y 120 productos, y medir el p95 con `herramientas/medir-latencia` |
| Indicación de no coordinar con otras células | Los PRs en la organización no están abiertos | Abrirlos con las ramas ya preparadas en cuanto el profesor lo autorice |
| p-004 a p-120 sin stock en C | En la demo integrada aparecen como «no disponible» | Ninguna en A: C es dueño del stock |
| Grype falla en las imágenes de infraestructura de la base docente | El job de integración queda en rojo | Fijar el digest corregido de `postgres:17-alpine` cuando exista ([seguridad.md](seguridad.md)) |
| Una instancia de catálogo y una de frontend | Punto único de fallo; `restart: unless-stopped` no es alta disponibilidad | Dos réplicas detrás de un balanceador (propuesta en A-0003) |
| Reversión a una etiqueta anterior | No ejecutado: todavía no existe la etiqueta `celula-a-hito2` en la organización | Crear la etiqueta al fusionar y probar la vuelta a la base docente con `docker compose up --build` |

## Caso de hipótesis, verificación y adaptación

| Paso | Caso 1 · pruebas de integración | Caso 2 · evidencias y SAST |
|---|---|---|
| Hipótesis | «Las pruebas de integración con PostgreSQL pasan», porque pasaban en local con la base en memoria | «Guardar los reportes de ZAP en el repositorio no afecta al CI», porque son archivos de datos |
| Verificación | Al ejecutarlas contra PostgreSQL real, 4 pruebas fallaban y 1 se quedaba colgada | El run [49098381186](https://github.com/Pyotahr/blobloblo/actions/runs/49098381186) falló en Semgrep con 144 hallazgos bloqueantes, todos en los HTML de ZAP (enlaces `http://` a las rutas probadas) |
| Causa | Las migraciones estaban fijadas en la versión 2 y las variables `PG*` del entorno se filtraban a las pruebas | Semgrep analiza todo archivo versionado, no solo el código |
| Adaptación | Se quitó la versión fija de las migraciones, se aislaron las variables `PG*` y el CI agregó un PostgreSQL 17 con `go test -race -p 1`. Resultado: 92,1 % de cobertura, runs [49092243061](https://github.com/Pyotahr/blobloblo/actions/runs/49092243061) y [49095230557](https://github.com/Pyotahr/blobloblo/actions/runs/49095230557) | Se guarda solo el JSON de ZAP, que contiene los mismos datos. El run siguiente pasa Semgrep |

## Uso de IA

| Qué | Herramienta | Comprobación propia |
|---|---|---|
| Código del servicio, del servidor del frontend y de las pruebas | Claude Code (Opus) | CI con `-race`, PostgreSQL 17 y cobertura mínima de 85 %; la prueba de contrato detectó dos mutaciones introducidas a mano |
| Script de escenarios, matriz y reporte de seguridad | Claude Code (Opus) | Cada resultado de la matriz sale de la salida guardada del run 49097996040, no de una estimación |
| Decisiones A-0001 a A-0003 y README | Claude Code (Opus) | Revisión del equipo contra el contrato v4 y el enunciado |
| Búsquedas y resúmenes de documentación | Subagentes Claude (Sonnet) | Las cifras citadas se tomaron de salidas medidas o del contrato |
