import React, { useCallback, useEffect, useRef, useState } from 'react'
import { comprasGuardadas, agregar, escucharCompras } from './avisosCompra.js'
import { useCerrarFuera } from './desplegable.js'
import { useConfig } from './configuracion.jsx'
import { Enlace } from './navegacion.jsx'
import { Ranura } from './Ranura.jsx'
import { construir } from './rutas.js'

// Campana de compras (célula A, cabecera). Muestra los pedidos creados en esta sesión: la pantalla de compra
// avisa con avisarCompra() cuando B informa el 202 (ver avisosCompra.js). Al llegar un aviso la campana suena
// (animación) y se abre con el nombre del artículo y el código del pedido, copiable, para el seguimiento.
// Bajo cada compra va la ranura campana.avisos: ahí E muestra su último aviso (p. ej. «Compra confirmada»),
// porque quien notifica la confirmación es E (ADR A-0004). A no infiere el resultado del pedido.
export function Campana() {
  const [lista, setLista] = useState(() => comprasGuardadas())
  const [abierta, setAbierta] = useState(false)
  const [sonando, setSonando] = useState(false)
  const [nuevos, setNuevos] = useState(0)
  const [anuncio, setAnuncio] = useState('')
  const caja = useRef(null)
  const boton = useRef(null)
  // Al cerrar el panel, los avisos ya se vieron: el contador vuelve a 0.
  const cerrar = useCallback(() => { setAbierta(false); setNuevos(0) }, [])
  useCerrarFuera(abierta, cerrar, caja, boton)

  useEffect(() => escucharCompras((aviso) => {
    setLista((l) => agregar(l, aviso))
    setNuevos((n) => n + 1)
    setSonando(true)
    setAbierta(true)
    setAnuncio(`Pedido creado: ${aviso.nombre}. Código ${aviso.pedidoId}.`)
  }), [])

  return <div className="campana" ref={caja}>
    <button type="button" ref={boton} className={`campana-boton${sonando ? ' campana-sonando' : ''}`} aria-expanded={abierta} aria-controls="panel-compras"
      aria-label={nuevos ? `Compras, ${nuevos} nueva${nuevos > 1 ? 's' : ''}` : 'Compras'}
      onClick={() => (abierta ? cerrar() : setAbierta(true))} onAnimationEnd={() => setSonando(false)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
      {nuevos > 0 && <span className="campana-cuenta" aria-hidden="true">{nuevos > 9 ? '9+' : nuevos}</span>}
    </button>
    <p className="oculto" aria-live="polite">{anuncio}</p>
    {abierta && <div id="panel-compras" className="campana-panel" role="dialog" aria-label="Compras de esta sesión">
      <div className="campana-cabeza"><p className="campana-titulo">Compras de esta sesión</p></div>
      {lista.length === 0
        ? <p className="campana-vacia">Aún no hay compras. Cuando compres un producto, aquí verás su código de seguimiento.</p>
        : <ul className="campana-lista">
            {lista.map((c, i) => <AvisoCompra key={c.pedidoId} compra={c} reciente={i === 0 && sonando} alSeguir={cerrar} />)}
          </ul>}
    </div>}
  </div>
}

function AvisoCompra({ compra, reciente, alSeguir }) {
  const config = useConfig()
  const [copiado, setCopiado] = useState(false)
  const codigo = useRef(null)
  useEffect(() => {
    if (!copiado) return undefined
    const t = setTimeout(() => setCopiado(false), 2000)
    return () => clearTimeout(t)
  }, [copiado])

  const copiar = async () => {
    try { await navigator.clipboard.writeText(compra.pedidoId); setCopiado(true) } catch {
      // Sin permiso de portapapeles: deja el código seleccionado para copiarlo con Ctrl+C.
      const r = document.createRange(); r.selectNodeContents(codigo.current)
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r)
    }
  }

  return <li className={`campana-compra${reciente ? ' campana-compra-nueva' : ''}`}>
    <p className="campana-compra-estado">Pedido creado</p>
    <p className="campana-compra-nombre">{compra.nombre}</p>
    <p className="campana-compra-etiqueta">Código de seguimiento</p>
    <div className="campana-codigo">
      <code ref={codigo}>{compra.pedidoId}</code>
      <button type="button" className="boton-suave campana-copiar" onClick={copiar} aria-label={`Copiar código ${compra.pedidoId}`}>{copiado ? 'Copiado ✓' : 'Copiar'}</button>
    </div>
    <span className="oculto" aria-live="polite">{copiado ? 'Código copiado' : ''}</span>
    <Ranura nombre="campana.avisos" pedidoId={compra.pedidoId} config={config} compacto />
    <Enlace a={construir('seguimiento', { pedidoId: compra.pedidoId })} className="campana-seguir" onClick={alSeguir}>Ver seguimiento →</Enlace>
  </li>
}
