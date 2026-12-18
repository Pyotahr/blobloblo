// ════════════════════════════════════════════════════════════════════════════
//  SECCIÓN DE LA CÉLULA E · DESPACHO Y NOTIFICACIONES
//  ESTE ARCHIVO LO INGRESA LA CÉLULA E. La célula A no escribe aquí.
//  Hito 1, §1.2: «Seguimiento del despacho y avisos del pedido».
//  Reemplazar el cuerpo de cada componente; mantener los nombres exportados.
//  Propiedades y cliente HTTP: docs/COMO-AGREGAR-TU-SECCION.md.
// ════════════════════════════════════════════════════════════════════════════
//  Hito 1, §6.5: despacho y avisos son dos consultas independientes (:8085 y :8086);
//  si una falla, la otra se sigue mostrando. Cada 3 s, timeout 5 s, con botón «Actualizar».
import React from 'react'
import { Pendiente } from '../Pendiente.jsx'

// TODO(célula E) · ranura seguimiento.despacho · página /seguimiento/:pedidoId
// Recibe: pedidoId, config, navegar. Lo que pide el Hito 1:
//  - GET {config.despacho}/api/v1/despachos?pedidoId={pedidoId} (§3.2.5 caso 1).
//  - CREADO → «despacho creado»; PENDIENTE → «despacho en espera»; 404 → «aún sin despacho».
//    Ninguno es un error (§6.5, §3.2.5 casos 2 y 4).
//  - Se consulta hasta CREADO o hasta que el pedido esté CANCELADO en B: un pedido cancelado
//    nunca tiene despacho, así que su 404 es definitivo (§6.5).
export function EstadoDespacho(props) {
  return <Pendiente celula="E" que="Estado del despacho" {...props} />
}

// TODO(célula E) · ranuras seguimiento.notificaciones (/seguimiento/:pedidoId) y compra.avisos (/compra/:id)
// Recibe: pedidoId, config, navegar. Lo que pide el Hito 1:
//  - GET {config.notificaciones}/api/v1/notificaciones?pedidoId={pedidoId} (§1.4, figura 9).
//  - Avisos del pedido, p. ej. COMPRA_CONFIRMADA, COMPRA_CANCELADA, DESPACHO_CREADO (§3.2.5).
export function Notificaciones(props) {
  return <Pendiente celula="E" que="Notificaciones" {...props} />
}

// TODO(célula E) · ranura campana.avisos · campana de la cabecera, bajo cada compra de la sesión (ADR A-0004)
// Recibe: pedidoId, config y compacto (true). Lo que se espera:
//  - El último aviso del pedido (p. ej. «Compra confirmada»), con la misma consulta de Notificaciones.
//  - Una o dos líneas: el panel de la campana es angosto.
//  - Sin aviso todavía o con E caído: no inventar un estado; mostrar «sin avisos» o «avisos no disponibles».
export function AvisoCampana(props) {
  return <Pendiente celula="E" que="Último aviso" {...props} />
}
