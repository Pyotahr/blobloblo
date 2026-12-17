# Sección de la célula E · Despacho y Notificaciones

**Esta carpeta la ingresa la célula E.** La célula A no la modifica.

Hito 1, §1.2: «Seguimiento del despacho y avisos del pedido».

| Componente (`index.jsx`) | Ranura | Página | API | Hito 1 |
|---|---|---|---|---|
| `EstadoDespacho` | `seguimiento.despacho` | `/seguimiento/:pedidoId` | `config.despacho` (:8085) | §3.2.5; §6.5 |
| `Notificaciones` | `seguimiento.notificaciones` | `/seguimiento/:pedidoId` | `config.notificaciones` (:8086) | §1.4; §6.5 |

Las dos consultas son independientes: si una falla, la otra se sigue mostrando (§6.5).
Lo que cada componente debe hacer está en el comentario `TODO(célula E)` sobre él.
Guía: [docs/COMO-AGREGAR-TU-SECCION.md](../../../docs/COMO-AGREGAR-TU-SECCION.md).
