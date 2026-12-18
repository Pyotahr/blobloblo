// ════════════════════════════════════════════════════════════════════════════
//  SECCIÓN DE LA CÉLULA D · PAGOS
//  ESTE ARCHIVO LO INGRESA LA CÉLULA D. La célula A no escribe aquí.
//  Hito 1, §1.2: «Resultado del pago en el seguimiento».
//  Reemplazar el cuerpo del componente; mantener el nombre exportado.
//  Propiedades y cliente HTTP: docs/COMO-AGREGAR-TU-SECCION.md.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react'
import { Pendiente } from '../Pendiente.jsx'

// TODO(célula D) · ranuras seguimiento.pago (/seguimiento/:pedidoId) y compra.pago (/compra/:id)
// En la pantalla de compra se muestra justo después de crear el pedido: el mismo componente, solo consulta.
// Recibe: pedidoId, config, navegar. Lo que pide el Hito 1:
//  - Solo consulta: el frontend nunca cobra ni revierte (§1.4 «B; Frontend (solo consulta)»).
//  - GET {config.pagos}/api/v1/pagos?pedidoId={pedidoId} (§3.2.4).
//  - Estados del pago: PROCESANDO, APROBADO, RECHAZADO, FALLIDO, REVERSA_PENDIENTE, REVERTIDO
//    (§3.1.1, figura 10). PROCESANDO es resultado incierto, no un rechazo (§3.2.4 caso 3).
//  - Seguimiento: consulta cada 3 s hasta un estado final, timeout 5 s; un resultado incierto
//    se consulta, nunca se reintenta con otra clave (§4.4).
//  - Los controles de fallos de D no van en el navegador (§6.1, FALLOS_HABILITADOS).
export function ResultadoPago(props) {
  return <Pendiente celula="D" que="Resultado del pago" {...props} />
}
