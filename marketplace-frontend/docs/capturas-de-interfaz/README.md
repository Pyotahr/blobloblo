# Capturas de interfaz: dónde va el código de cada célula

Capturas del frontend del 16-dic-2026 (localhost:8080). Cada recuadro de color marca una sección; la leyenda abajo a la derecha dice qué célula la ingresa y en qué archivo.
Los recuadros y leyendas se dibujaron solo para la captura: no son parte del sitio.

| Color | Célula | Carpeta |
|---|---|---|
| Azul oscuro | A · Catálogo y estructura | `src/secciones/a-catalogo/`, `src/comun/` |
| Rosado | B · Pedidos | `src/secciones/b-pedidos/` |
| Verde | C · Inventario | `src/secciones/c-inventario/` |
| Naranjo | D · Pagos | `src/secciones/d-pagos/` |
| Morado | E · Despacho y Notificaciones | `src/secciones/e-despacho-notificaciones/` |

| Captura | Página | Células con espacio | Ranura → componente |
|---|---|---|---|
| [01](01-catalogo-estructura-A.jpg) | `/` portada | A | — |
| [02](02-catalogo-tarjetas-C.jpg) | `/` tarjetas | A, **C** | `catalogo.disponibilidad` → `DisponibilidadTarjeta` |
| [03](03-producto-B-C.jpg) | `/producto/:id` | A, **C**, **B** | `producto.disponibilidad` → `Disponibilidad`; `producto.compra` → `Compra` |
| [04](04-consultar-compra-A.jpg) | `/seguimiento` | A | — |
| [05](05-seguimiento-B-D-E.jpg) | `/seguimiento/:pedidoId` | A (marco), **B**, **D**, **E** | `seguimiento.pedido` → `EstadoPedido`; `seguimiento.pago` → `ResultadoPago`; `seguimiento.despacho` → `EstadoDespacho`; `seguimiento.notificaciones` → `Notificaciones` |
| [06](06-preguntas-frecuentes-A.jpg) | `/ayuda` | A | — |
| [07](07-pie-A.jpg) | pie (todas) | A | — |
| [08](08-campana-compra-A-B.png) | campana de la cabecera (todas) | A (campana), **B** (dispara el aviso) | B llama a `avisarCompra({ pedidoId, nombre: producto.nombre })` de `src/comun/avisosCompra.js` después del `202` |

Qué debe hacer cada componente: comentario `TODO(célula X)` en el `index.jsx` de su carpeta. Guía: [../COMO-AGREGAR-TU-SECCION.md](../COMO-AGREGAR-TU-SECCION.md).
