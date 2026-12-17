import React, { useState } from 'react'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { esPedidoId } from '../../comun/pedidoId.js'
import { construir } from '../../comun/rutas.js'

// «Consultar compra» del menú (célula A; Hito 1, figura 3): solo pide el código y lleva a /seguimiento/:pedidoId.
// No consulta ninguna API. El estado, el pago, el despacho y los avisos los muestran
// las ranuras de B, D y E dentro de esa página (ver docs/COMO-AGREGAR-TU-SECCION.md).
export function BuscarPedido() {
  const { navegar } = useRuta()
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState(false)

  const enviar = (e) => {
    e.preventDefault()
    const id = codigo.trim().toLowerCase()
    if (!esPedidoId(id)) { setError(true); return }
    navegar(construir('seguimiento', { pedidoId: id }))
  }

  return <section className="pagina-info" aria-labelledby="titulo-buscar-pedido">
    <nav className="migas" aria-label="Ruta de navegación"><Enlace a="/">Catálogo</Enlace><span aria-hidden="true">/</span><span>Consultar compra</span></nav>
    <h1 id="titulo-buscar-pedido">Consultar compra</h1>
    <p className="pagina-info-intro">Ingresa el código que aparece al terminar la compra para ver el estado del pedido, el pago, el despacho y los avisos.</p>

    <form className="tarjeta-info buscar-pedido" onSubmit={enviar} noValidate>
      <label htmlFor="codigo-pedido">Código del pedido</label>
      <div className="buscar-pedido-fila">
        <input id="codigo-pedido" name="pedidoId" autoComplete="off" spellCheck="false"
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" value={codigo}
          aria-invalid={error} aria-describedby={error ? 'codigo-pedido-error' : undefined}
          onChange={(e) => { setCodigo(e.target.value); setError(false) }} />
        <button type="submit" className="boton-enlace">Ver seguimiento</button>
      </div>
      {error && <p id="codigo-pedido-error" role="alert" className="aviso aviso-error">Ese código no tiene el formato de un pedido. Revisa que esté completo, con sus guiones.</p>}
    </form>

  </section>
}
