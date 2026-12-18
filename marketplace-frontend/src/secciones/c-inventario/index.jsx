// ════════════════════════════════════════════════════════════════════════════
//  SECCIÓN DE LA CÉLULA C · INVENTARIO
//  ESTE ARCHIVO LO INGRESA LA CÉLULA C. La célula A no escribe aquí.
//  Hito 1, §1.2: «Disponibilidad en catálogo y compra».
//  Reemplazar el cuerpo de cada componente; mantener los nombres exportados.
//  Propiedades y cliente HTTP: docs/COMO-AGREGAR-TU-SECCION.md.
// ════════════════════════════════════════════════════════════════════════════
//  Lo que pide el Hito 1 a los dos componentes (§6.3, §3.2.1 casos 1 y 5):
//  - GET {config.inventario}/api/v1/disponibilidad/{producto.id} con el cliente HTTP común de A.
//  - Mostrar «Quedan N», «Agotado», «sin información de stock» (404) o
//    «disponibilidad no disponible» (error o timeout).
//  - No bloquear «Comprar»: la reserva real la decide B con C.
//  - Cada producto se consulta por separado; si C cae, el resto de la página sigue funcionando.
import React from 'react'
import { Pendiente } from '../Pendiente.jsx'

// TODO(célula C) · ranura catalogo.disponibilidad · cada tarjeta de / (catálogo)
// Recibe: producto, config, navegar.
export function DisponibilidadTarjeta(props) {
  return <Pendiente celula="C" que="Disponibilidad" {...props} />
}

// TODO(célula C) · ranuras producto.disponibilidad (/producto/:id) y compra.disponibilidad (/compra/:id)
// Recibe: producto, config, navegar.
export function Disponibilidad(props) {
  return <Pendiente celula="C" que="Disponibilidad" {...props} />
}
