# Sección de la célula A · Catálogo y estructura común

**Esta carpeta la ingresa la célula A.** Las células B, C, D y E no la modifican.

Hito 1, §1.2: «Estructura, navegación, catálogo y config.json».

| Qué | Dónde | Hito 1 |
|---|---|---|
| Catálogo (`GET /api/v1/productos`) y ficha (`GET /api/v1/productos/{id}`) | `Catalogo.jsx`, `Producto.jsx` | §3.2.1 casos 1, 3 y 4 |
| Botón «Comprar» de la ficha y pantalla de compra `/compra/:id` (solo la estructura y el resumen del producto) | `Producto.jsx`, `PaginaCompra.jsx` | §1.2; ADR A-0004 |
| Menú «Catálogo · Seguimiento» («Consultar compra» en el Hito 1) y página `/seguimiento`, con o sin código (solo la estructura) | `Seguimiento.jsx`, `../../comun/` | figura 3; §6.1 |
| Cliente HTTP común (5 s, `X-Correlation-ID`, estados carga/éxito/vacío/error/no disponible) | `../../comun/http.js`, `../../comun/estado.jsx` | §6.1, §4.2 |
| `config.json` leído al iniciar | `../../comun/config.js` | §5.1 decisión 3 |
| Ranuras donde montan B, C, D y E | `../ranuras.js`, `../registro.jsx` | §1.2 |

A no escribe el contenido de las carpetas `b-pedidos`, `c-inventario`, `d-pagos` ni `e-despacho-notificaciones`.
