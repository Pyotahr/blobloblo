import React, { useEffect } from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { esPedidoId, recordar } from '../../comun/misPedidos.js'
import { Ranura } from '../../comun/Ranura.jsx'

// Página de seguimiento: A solo la estructura; el contenido es de B, D y E.
const pasos = [
  { ranura: 'seguimiento.pedido', titulo: 'Estado del pedido' },
  { ranura: 'seguimiento.pago', titulo: 'Pago' },
  { ranura: 'seguimiento.despacho', titulo: 'Despacho' },
  { ranura: 'seguimiento.notificaciones', titulo: 'Avisos' },
]

export function Seguimiento({ pedidoId }) {
  const config = useConfig()
  const { navegar } = useRuta()
  const valido = esPedidoId(pedidoId)
  // Un código con formato válido se recuerda en «Mis pedidos» (solo en este navegador).
  useEffect(() => { if (valido) recordar(pedidoId) }, [valido, pedidoId])
  const comunes = { pedidoId, config, navegar }
  if (!valido) {
    // No se llama a B, D ni E con un código que no puede existir: se avisa aquí mismo.
    return <section aria-labelledby="titulo-seguimiento" className="seguimiento">
      <nav className="migas" aria-label="Ruta de navegación"><Enlace a="/">Catálogo</Enlace><span aria-hidden="true">/</span><span>Seguimiento</span></nav>
      <h1 id="titulo-seguimiento">Seguimiento del pedido</h1>
      <div role="alert" className="aviso aviso-error">
        <p><strong>Ese código no corresponde a un pedido.</strong> Los códigos tienen la forma <span className="codigo-forma">xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</span> y aparecen al terminar una compra.</p>
        <p><Enlace a="/mis-pedidos">Ver mis pedidos guardados</Enlace></p>
      </div>
    </section>
  }
  return <section aria-labelledby="titulo-seguimiento" className="seguimiento">
    <nav className="migas" aria-label="Ruta de navegación"><Enlace a="/">Catálogo</Enlace><span aria-hidden="true">/</span><span>Seguimiento</span></nav>
    <header className="seguimiento-cabecera">
      <h1 id="titulo-seguimiento">Seguimiento del pedido</h1>
      <p className="codigo-pedido">Código <strong>{pedidoId}</strong></p>
    </header>
    <ol className="pasos">
      {pasos.map((paso, i) => <li key={paso.ranura} className="paso">
        <h2 className="paso-titulo"><span className="paso-numero" aria-hidden="true">{i + 1}</span>{paso.titulo}</h2>
        <Ranura nombre={paso.ranura} {...comunes} />
      </li>)}
    </ol>
  </section>
}
