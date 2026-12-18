// ════════════════════════════════════════════════════════════════════════════
//  SECCIÓN DE LA CÉLULA B · PEDIDOS
//  ESTE ARCHIVO LO INGRESA LA CÉLULA B. La célula A no escribe aquí.
//  Hito 1, §1.2: «Formulario de compra y vista de estado del pedido».
//  Reemplazar el cuerpo de cada componente; mantener los nombres exportados.
//  Propiedades y cliente HTTP: docs/COMO-AGREGAR-TU-SECCION.md.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react'
import { Pendiente } from '../Pendiente.jsx'

// TODO(célula B) · ranura producto.compra · página /producto/:id
// Recibe: producto, config, navegar. Lo que pide el Hito 1:
//  - Botón «Comprar»; cantidad entera de 1 a 20, validada antes de llamar (§4.3).
//  - POST {config.pedidos}/api/v1/pedidos SIN precio (§3.2.1 caso 2).
//  - Idempotency-Key UUID v4 en sessionStorage por intento de compra; se descarta al llegar a un
//    estado final o al cambiar producto o cantidad. Un doble clic usa la misma clave (§6.2, §3.2.1 caso 6).
//  - 202 → navegar a /seguimiento/:pedidoId (§3.2.1 caso 6).
//  - 202 → además, avisar a la campana de la cabecera (célula A) con el artículo y el código:
//      import { avisarCompra } from '../../comun/avisosCompra.js'
//      avisarCompra({ pedidoId, nombre: producto.nombre })
//    La campana suena, se abre y muestra el código copiable. Si B no la llama, la campana queda vacía.
//  - Más de 5 s → «Resultado incierto, reintentando» con la misma clave, con máximo de reintentos
//    y luego reintento manual (§6.2, §4.4).
//  - 422 PRODUCTO_NO_ENCONTRADO → «Producto no existe» y Volver (§3.2.1 caso 3).
//  - 503 → «No disponible» y Reintentar (§3.2.1 caso 4).
export function Compra(props) {
  return <Pendiente celula="B" que="Crear pedido" {...props} />
}

// TODO(célula B) · ranura seguimiento.pedido · página /seguimiento/:pedidoId
// Recibe: pedidoId, config, navegar. Lo que pide el Hito 1:
//  - GET {config.pedidos}/api/v1/pedidos/{pedidoId} cada 3 s hasta un estado final:
//    CONFIRMADO, o CANCELADO con motivo (§3.2.1 caso 7).
//  - COMPENSACION_PENDIENTE se muestra como «cancelación en proceso» (§6.2).
//  - 404 → «Pedido no existe»; corte de red → «Estado no disponible». Nunca inferir el resultado (§6.2).
export function EstadoPedido(props) {
  return <Pendiente celula="B" que="Estado del pedido" {...props} />
}
