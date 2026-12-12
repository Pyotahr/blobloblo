import React from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { useRuta } from '../../comun/navegacion.jsx'
import { Ranura } from '../../comun/Ranura.jsx'

// Página de seguimiento: A solo la estructura; el contenido es de B, D y E.
export function Seguimiento({ pedidoId }) {
  const config = useConfig()
  const { navegar } = useRuta()
  const comunes = { pedidoId, config, navegar }
  return <section aria-labelledby="titulo-seguimiento">
    <h1 id="titulo-seguimiento">Seguimiento del pedido</h1>
    <p className="detalle">Pedido {pedidoId}</p>
    <div className="columnas">
      <Ranura nombre="seguimiento.pedido" {...comunes} />
      <Ranura nombre="seguimiento.pago" {...comunes} />
      <Ranura nombre="seguimiento.despacho" {...comunes} />
      <Ranura nombre="seguimiento.notificaciones" {...comunes} />
    </div>
  </section>
}
