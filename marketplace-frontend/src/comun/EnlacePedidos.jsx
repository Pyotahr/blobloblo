import React from 'react'
import { Enlace } from './navegacion.jsx'
import { construir } from './rutas.js'

// El anuncio y «Seguimiento» («Consultar compra» en el Hito 1, figura 3) llevan a la ruta interna /seguimiento (célula A),
// la página de seguimiento todavía sin código; al ingresarlo abre /seguimiento/:pedidoId. Allí B, D y E muestran sus secciones en
// sus ranuras; el frontend nunca envía al cliente a la API de otra célula.
export function EnlacePedidos({ children, ...resto }) {
  return <Enlace a={construir('buscar-pedido')} {...resto}>{children}</Enlace>
}
