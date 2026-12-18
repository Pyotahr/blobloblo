// ════════════════════════════════════════════════════════════════════════════
//  SECCIÓN DE LA CÉLULA B · PEDIDOS
//  ESTE ARCHIVO LO INGRESA LA CÉLULA B. La célula A no escribe aquí.
//  Hito 1, §1.2: «Formulario de compra y vista de estado del pedido».
//  Reemplazar el cuerpo de cada componente; mantener los nombres exportados.
//  Propiedades y cliente HTTP: docs/COMO-AGREGAR-TU-SECCION.md.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react'
import { Pendiente } from '../Pendiente.jsx'

// TODO(célula B) · ranura compra.pedido · página /compra/:id (ADR A-0004)
// El botón «Comprar» de la ficha es de A y abre esta pantalla. Aquí va el formulario del pedido.
// Recibe: producto, config, navegar, alCrearPedido y, si el pedido ya existe (recarga), pedidoId.
// Lo que pide el Hito 1:
//  - Cantidad entera de 1 a 20, validada antes de llamar (§4.3), y botón «Confirmar compra».
//  - POST {config.pedidos}/api/v1/pedidos SIN precio (§3.2.1 caso 2).
//  - Idempotency-Key UUID v4 en sessionStorage por intento de compra; se descarta al llegar a un
//    estado final o al cambiar producto o cantidad. Un doble clic usa la misma clave (§6.2, §3.2.1 caso 6).
//  - 202 → llamar a alCrearPedido(pedidoId). Cambia por A-0004: ya no se navega al seguimiento.
//    A deja el código en la URL, hace sonar la campana y monta en esta misma pantalla el estado
//    del pedido (B), el resultado del pago (D) y los avisos (E). No hace falta llamar a avisarCompra.
//  - El frontend nunca cobra: el cobro lo pide B a D dentro de la saga.
//  - Más de 5 s → «Resultado incierto, reintentando» con la misma clave, con máximo de reintentos
//    y luego reintento manual (§6.2, §4.4).
//  - 422 PRODUCTO_NO_ENCONTRADO → «Producto no existe» y Volver (§3.2.1 caso 3).
//  - 503 → «No disponible» y Reintentar (§3.2.1 caso 4).
export function Compra(props) {
  return <Pendiente celula="B" que="Crear pedido" {...props} />
}

// TODO(célula B) · ranuras seguimiento.pedido (/seguimiento/:pedidoId) y compra.estado (/compra/:id)
// Recibe: pedidoId, config, navegar. Lo que pide el Hito 1:
//  - GET {config.pedidos}/api/v1/pedidos/{pedidoId} cada 3 s hasta un estado final:
//    CONFIRMADO, o CANCELADO con motivo (§3.2.1 caso 7).
//  - COMPENSACION_PENDIENTE se muestra como «cancelación en proceso» (§6.2).
//  - 404 → «Pedido no existe»; corte de red → «Estado no disponible». Nunca inferir el resultado (§6.2).
export function EstadoPedido(props) {
  return <Pendiente celula="B" que="Estado del pedido" {...props} />
}
