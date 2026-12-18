# Decisión A-0002 · Rutas del frontend sin librería (History API)

**Célula:** A · **Fecha:** 12-dic-2026 · **Estado:** aceptada en el borrador · **Ampliada por** [A-0004](A-0004-pantalla-de-compra.md) (ruta `/compra/:id`)

Contexto y problema:
El frontend común necesita cuatro rutas, acordadas en el C4 (Figura 4): `/`, `/producto/:id`, `/seguimiento/:pedidoId` y una página 404. Cada enlace debe poder abrirse en una pestaña nueva o recargarse. Las cinco células montan secciones sobre estas rutas, así que la elección afecta a todos.

Alternativas:
1. **react-router** (v7): estándar de facto, con rutas anidadas, loaders y lazy loading.
2. **Sin librería:** `history.pushState` + evento `popstate` + una función pura `resolver(ruta)` que compara patrones (`src/comun/rutas.js`, ~40 líneas).

Elección y fundamento:
Se elige la opción 2.
- Son 3 rutas con un parámetro cada una; no hay rutas anidadas ni carga de datos por ruta que justifique una dependencia.
- Una dependencia menos que mantener frente a `npm audit`, Dependabot y Grype, que en este curso bloquean el CI.
- `resolver` es una función pura y se prueba con `node --test` sin navegador (`tests/rutas.test.js`). Además valida los parámetros (`^[A-Za-z0-9._~-]{1,64}$`) antes de que una sección los use.
- `<Enlace>` genera un `<a href>` real: funciona con clic medio, Ctrl+clic y lectores de pantalla.

Consecuencias y células afectadas:
- **B–E:** para navegar usan `<Enlace a={construir('seguimiento', { pedidoId })}>` o `useRuta().navegar(...)`, y para leer parámetros, `useRuta().ruta.params`. Agregar una ruta es una línea en `rutas.js` más su prueba.
- Sin code-splitting por ruta: el bundle es uno solo (~70 kB gzip), lo que es aceptable para una demo.
- Si alguien necesita rutas anidadas o guardas de navegación, esta decisión se revisa.

Evidencia y condición para revisar la decisión:
- `tests/rutas.test.js` (3 casos, incluidos parámetros peligrosos y codificación).
- Se migra a react-router si el número de rutas pasa de ~8 o aparece anidamiento. `resolver` y `construir` concentran el cambio.
