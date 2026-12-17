import React from 'react'
import { Enlace } from './navegacion.jsx'
import { construir } from './rutas.js'

// El anuncio y «Consultar compra» (Hito 1, figura 3) llevan a la ruta interna /seguimiento (célula A),
// que pide el código y abre /seguimiento/:pedidoId. Allí B, D y E muestran sus secciones en
// sus ranuras; el frontend nunca envía al cliente a la API de otra célula.
export function EnlacePedidos({ children, ...resto }) {
  return <Enlace a={construir('buscar-pedido')} {...resto}>{children}</Enlace>
}
