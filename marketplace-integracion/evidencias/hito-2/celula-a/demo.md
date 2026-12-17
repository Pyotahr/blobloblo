# Célula A · registro de la demostración del Hito 2

Se completa el 15-dic-2026, durante o justo después de la demo (enunciado, ruta 1, paso 5).

| Campo | Valor |
|---|---|
| Fecha y hora de inicio | No ejecutado: la demo es el 15-dic-2026 |
| Equipo y sistema operativo | No ejecutado |
| Revisión de `servicio-catalogo` | No ejecutado (registrar el SHA de `git rev-parse HEAD`) |
| Revisión de `marketplace-frontend` | No ejecutado |
| Revisión de `marketplace-integracion` | No ejecutado |
| Base de datos usada | No ejecutado (PostgreSQL de Compose o Supabase) |

| Paso de la demo | Resultado esperado | Resultado obtenido | Hora |
|---|---|---|---|
| Catálogo con 120 productos | Listado completo y p-001 = 9990 | No ejecutado | — |
| Detalle y recarga de `/producto/p-001` | 200 y ranuras de B y C visibles | No ejecutado | — |
| Base lenta (`CATALOGO_LATENCIA_EXTRA=2500ms`) | «Servicio no disponible» y 503 en unos 2 s | No ejecutado | — |
| Catálogo detenido | «Servicio no disponible»; `/seguimiento/3f2b8c1e-5a4d-4c6b-9e7f-1a2b3c4d5e6f` conserva las ranuras | No ejecutado | — |
| Cambio de URL en `frontend/config.json` | Nueva URL sin reconstruir | No ejecutado | — |
| Precio copiado (`simular-pedido-b`) | El pedido conserva 9990 | No ejecutado | — |

Incidencias y plan B usado: No ejecutado.
