import React, { useState } from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { esPedidoId } from '../../comun/pedidoId.js'
import { Ranura } from '../../comun/Ranura.jsx'
import { construir } from '../../comun/rutas.js'
import { ranuras } from '../ranuras.js'

// Página de seguimiento: A solo la estructura; el contenido es de B, D y E.
// Hito 1: la vista /seguimiento/:pedidoId la ofrece la sección de Pedidos (B, §6.2; estado del pedido §3.2.1 caso 7);
// D aporta el resultado del pago y E el despacho y los avisos (§1.2, §6.5). A pone la ruta, el respaldo de nginx
// para recargarla (§6.1) y el acceso «Seguimiento» del menú («Consultar compra» en la figura 3).
// Sin código (/seguimiento) se ve la misma página, pero las ranuras no se montan: B, D y E nunca reciben un pedidoId vacío.
// El código del pedido se puede editar aquí mismo: al ingresar otro código válido, las cuatro ranuras
// reciben el nuevo pedidoId y se vuelven a montar (así B, D y E prueban su sección con cualquier pedido).
const pasos = [
  { ranura: 'seguimiento.pedido', titulo: 'Estado del pedido', que: 'Estado del pedido' },
  { ranura: 'seguimiento.pago', titulo: 'Pago', que: 'Resultado del pago' },
  { ranura: 'seguimiento.despacho', titulo: 'Despacho', que: 'Estado del despacho' },
  { ranura: 'seguimiento.notificaciones', titulo: 'Avisos', que: 'Notificaciones' },
]

export function Seguimiento({ pedidoId = '' }) {
  const config = useConfig()
  const { navegar } = useRuta()
  const valido = esPedidoId(pedidoId)
  const comunes = { pedidoId, config, navegar }
  return <section aria-labelledby="titulo-seguimiento" className="seguimiento">
    <nav className="migas" aria-label="Ruta de navegación"><Enlace a="/">Catálogo</Enlace><span aria-hidden="true">/</span><span>Seguimiento</span></nav>
    <header className="seguimiento-cabecera">
      <h1 id="titulo-seguimiento">Seguimiento del pedido</h1>
      <CodigoPedido pedidoId={pedidoId} navegar={navegar} />
    </header>
    {valido || !pedidoId
      ? <ol className="pasos">
          {pasos.map((paso, i) => <li key={`${pedidoId}|${paso.ranura}`} className="paso">
            <h2 className="paso-titulo"><span className="paso-numero" aria-hidden="true">{i + 1}</span>{paso.titulo}</h2>
            {valido ? <Ranura nombre={paso.ranura} {...comunes} /> : <SinCodigo {...paso} />}
          </li>)}
        </ol>
      // No se llama a B, D ni E con un código que no puede existir: se avisa aquí mismo.
      : <div role="alert" className="aviso aviso-error">
          <p><strong>Ese código no corresponde a un pedido.</strong> Los códigos tienen la forma <span className="codigo-forma">xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</span> y aparecen al terminar una compra. Corrígelo en el campo «Código del pedido».</p>
        </div>}
  </section>
}

// Espacio de una sección mientras no hay código: no monta la ranura ni llama a ninguna API.
function SinCodigo({ ranura, que }) {
  return <div className="pendiente">
    <p className="pendiente-celula">Espacio de la célula {ranuras[ranura].celula}</p>
    <p>{que}: <em>ingresa el código del pedido para verlo</em>.</p>
  </div>
}

// Campo editable con el código del pedido. Un código válido (pegado o escrito completo) actualiza la página
// al instante sin sumar historial (salvo el primero, para que «atrás» vuelva a /seguimiento); «Actualizar» o Enter también lo aplican y avisan si el formato no sirve.
function CodigoPedido({ pedidoId, navegar }) {
  const [texto, setTexto] = useState(pedidoId)
  const [previo, setPrevio] = useState(pedidoId)
  const [error, setError] = useState(false)
  // Si el pedido cambia por fuera (atrás/adelante del navegador), el campo muestra el nuevo código.
  if (previo !== pedidoId) { setPrevio(pedidoId); setTexto(pedidoId); setError(false) }

  const ir = (valor, reemplazar) => navegar(construir('seguimiento', { pedidoId: valor }), { reemplazar })
  const cambiar = (e) => {
    const v = e.target.value
    setTexto(v); setError(false)
    const id = v.trim().toLowerCase()
    if (esPedidoId(id) && id !== pedidoId) ir(id, Boolean(pedidoId))
  }
  const enviar = (e) => {
    e.preventDefault()
    const id = texto.trim().toLowerCase()
    if (!esPedidoId(id)) { setError(true); return }
    if (id !== pedidoId) ir(id, false)
  }

  return <form className="codigo-pedido" onSubmit={enviar} noValidate>
    <label htmlFor="codigo-seguimiento">Código del pedido</label>
    <div className="codigo-pedido-fila">
      <input id="codigo-seguimiento" name="pedidoId" autoComplete="off" spellCheck="false" value={texto}
        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" onChange={cambiar} onFocus={(e) => e.target.select()}
        aria-invalid={error} aria-describedby={error ? 'codigo-seguimiento-error' : 'codigo-seguimiento-ayuda'} />
      <button type="submit" className="boton-suave">Actualizar</button>
    </div>
    {error
      ? <p id="codigo-seguimiento-error" role="alert" className="codigo-pedido-error">Ese código no tiene el formato de un pedido. Revisa que esté completo, con sus guiones.</p>
      : <p id="codigo-seguimiento-ayuda" className="codigo-pedido-ayuda">Pega otro código y las secciones se actualizan solas.</p>}
  </form>
}
