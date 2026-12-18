# Sección de la célula E · Despacho y Notificaciones

**Esta carpeta la ingresa la célula E.** La célula A no la modifica.

Hito 1, §1.2: «Seguimiento del despacho y avisos del pedido».

| Componente (`index.jsx`) | Ranura | Página | API | Hito 1 |
|---|---|---|---|---|
| `EstadoDespacho` | `seguimiento.despacho` | `/seguimiento/:pedidoId` | `config.despacho` (:8085) | §3.2.5; §6.5 |
| `Notificaciones` | `compra.avisos` y `seguimiento.notificaciones` | `/compra/:id` y `/seguimiento/:pedidoId` | `config.notificaciones` (:8086) | §1.4; §6.5 |
| `AvisoCampana` | `campana.avisos` | Campana de la cabecera | `config.notificaciones` (:8086) | §6.5; ADR A-0004 |

Las dos consultas son independientes: si una falla, la otra se sigue mostrando (§6.5).
Lo que cada componente debe hacer está en el comentario `TODO(célula E)` sobre él.
Guía: [docs/COMO-AGREGAR-TU-SECCION.md](../../../docs/COMO-AGREGAR-TU-SECCION.md).
