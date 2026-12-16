import React, { useState } from 'react'
import { leer, olvidar, olvidarTodos } from '../../comun/misPedidos.js'
import { Enlace } from '../../comun/navegacion.jsx'
import { construir } from '../../comun/rutas.js'

// Página «Mis pedidos» (célula A): lista los códigos guardados en este navegador.
// No consulta ninguna API: el estado de cada pedido se ve en su seguimiento (secciones de B, D y E).
export function MisPedidos() {
  const [lista, setLista] = useState(() => leer())
  return <section className="pagina-info" aria-labelledby="titulo-mis-pedidos">
    <nav className="migas" aria-label="Ruta de navegación"><span>Mis compras</span><span aria-hidden="true">/</span><span>Mis pedidos</span></nav>
    <h1 id="titulo-mis-pedidos">Mis pedidos</h1>
    <p className="pagina-info-intro">Los pedidos que creaste o consultaste en este navegador. Se guardan solo aquí: no aparecen en otros equipos y nadie más puede verlos desde esta lista.</p>

    {lista.length === 0
      ? <div className="tarjeta-info">
          <p>Todavía no hay pedidos guardados en este navegador.</p>
          <p className="detalle">Cuando compres o consultes un pedido con su código, aparecerá aquí.</p>
          <p><Enlace a="/" className="boton-enlace">Ir al catálogo</Enlace></p>
        </div>
      : <>
          <ul className="lista-pedidos">
            {lista.map((p) => <li key={p.pedidoId} className="pedido-fila">
              <div>
                <p className="pedido-codigo">{p.pedidoId}</p>
                <p className="detalle">Guardado el {new Date(p.guardadoEn).toLocaleString('es-CL')}</p>
              </div>
              <div className="pedido-acciones">
                <Enlace a={construir('seguimiento', { pedidoId: p.pedidoId })} className="boton-enlace">Ver seguimiento</Enlace>
                <button type="button" className="boton-suave" onClick={() => setLista(olvidar(p.pedidoId))} aria-label={`Quitar el pedido ${p.pedidoId} de esta lista`}>Quitar</button>
              </div>
            </li>)}
          </ul>
          <p className="detalle">¿Usas un computador compartido? <button type="button" className="boton-texto" onClick={() => setLista(olvidarTodos())}>Borrar toda la lista de este navegador</button></p>
        </>}
  </section>
}
