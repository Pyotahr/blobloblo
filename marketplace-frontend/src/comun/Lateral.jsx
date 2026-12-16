import React, { useState } from 'react'
import { useCatalogo } from '../secciones/a-catalogo/datos.jsx'
import { listarCategorias } from '../secciones/a-catalogo/filtros.js'
import { Enlace, useRuta } from './navegacion.jsx'
import { esPedidoId } from './misPedidos.js'
import { construir } from './rutas.js'

// Barra lateral común (célula A): marca, secciones de la tienda, categorías y entrada al seguimiento.
// En pantallas angostas se pliega detrás del botón «Menú».
export function Lateral() {
  const { ruta, navegar } = useRuta()
  const [abierto, setAbierto] = useState(false)
  const cerrar = () => setAbierto(false)
  const categoriaActual = ruta.id === 'catalogo' ? ruta.query?.categoria ?? '' : null
  // En la ficha de un producto seguimos «dentro» del catálogo: se marca la sección, no la página exacta.
  const enCatalogo = ruta.id === 'catalogo' || ruta.id === 'producto'

  return <aside className={`lateral${abierto ? ' lateral-abierto' : ''}`}>
    <div className="lateral-cabeza">
      <Enlace a="/" className="marca" onClick={cerrar}>
        <svg viewBox="0 0 32 32" aria-hidden="true" className="marca-icono"><path d="M7 12h18l-2 14H9z" fill="currentColor" opacity=".25" /><path d="M7 12h18l-2 14H9zM12 12V9a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
        <span>Mercado <strong>Común</strong></span>
      </Enlace>
      <button type="button" className="lateral-menu" aria-expanded={abierto} aria-controls="lateral-contenido" onClick={() => setAbierto((v) => !v)}>
        {abierto ? 'Cerrar' : 'Menú'}
      </button>
    </div>

    <div id="lateral-contenido" className="lateral-contenido">
      <nav aria-label="Navegación principal">
        <p className="lateral-grupo">Tienda</p>
        <Enlace a="/" className={`lateral-enlace${enCatalogo && !categoriaActual ? ' lateral-activo' : ''}`} onClick={cerrar} aria-current={categoriaActual === '' ? 'page' : undefined}>
          <span className="lateral-etiqueta">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="lateral-icono"><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>
            Todo el catálogo
          </span>
        </Enlace>
        {ruta.id === 'producto' && <p className="lateral-donde">↳ Estás viendo un producto</p>}
        <Categorias actual={categoriaActual} alElegir={cerrar} />
      </nav>

      <nav className="lateral-compras" aria-label="Mis compras">
        <p className="lateral-grupo">Mis compras</p>
        <Enlace a="/mis-pedidos" className={`lateral-enlace${ruta.id === 'mis-pedidos' ? ' lateral-activo' : ''}`} onClick={cerrar} aria-current={ruta.id === 'mis-pedidos' ? 'page' : undefined}>
          <span className="lateral-etiqueta">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="lateral-icono"><path d="M6 4h12v16l-3-2-3 2-3-2-3 2z" /><path d="M9 9h6M9 13h4" /></svg>
            Mis pedidos
          </span>
        </Enlace>
        <BuscarPedido navegar={(destino) => { cerrar(); navegar(destino) }} actual={ruta.id === 'seguimiento' && esPedidoId(ruta.params.pedidoId) ? ruta.params.pedidoId : ''} />
      </nav>

      <nav className="lateral-info" aria-label="Información">
        <p className="lateral-grupo">Información</p>
        <Enlace a="/como-comprar" className={`lateral-enlace lateral-sub-info${ruta.id === 'como-comprar' ? ' lateral-activo' : ''}`} onClick={cerrar} aria-current={ruta.id === 'como-comprar' ? 'page' : undefined}>Cómo comprar</Enlace>
        <Enlace a="/acerca" className={`lateral-enlace lateral-sub-info${ruta.id === 'acerca' ? ' lateral-activo' : ''}`} onClick={cerrar} aria-current={ruta.id === 'acerca' ? 'page' : undefined}>Sobre este sitio</Enlace>
        <p className="lateral-nota">Prototipo universitario · sin pagos reales</p>
      </nav>
    </div>
  </aside>
}

function Categorias({ actual, alElegir }) {
  const [resultado] = useCatalogo()
  if (resultado?.estado !== 'exito') return null
  const categorias = listarCategorias(resultado.datos)
  if (categorias.length < 2) return null
  return <ul className="lateral-categorias">
    {categorias.map((c) => <li key={c.nombre}>
      <Enlace a={`/?categoria=${encodeURIComponent(c.nombre)}`} className={`lateral-enlace lateral-sub${actual === c.nombre ? ' lateral-activo' : ''}`} onClick={alElegir} aria-current={actual === c.nombre ? 'page' : undefined}>
        <span>{c.nombre}</span><span className="lateral-cuenta">{c.cantidad}</span>
      </Enlace>
    </li>)}
  </ul>
}

// BuscarPedido lleva a /seguimiento/:pedidoId. Solo acepta un UUID, el formato de pedidoId en el contrato de B.
function BuscarPedido({ navegar, actual }) {
  const [codigo, setCodigo] = useState(actual)
  const [error, setError] = useState('')
  const enviar = (e) => {
    e.preventDefault()
    const limpio = codigo.trim()
    if (!esPedidoId(limpio)) { setError('Revisa el código. Tiene la forma xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx y lo recibiste al comprar.'); return }
    setError('')
    navegar(construir('seguimiento', { pedidoId: limpio.toLowerCase() }))
  }
  return <form className={`lateral-pedido${actual ? ' lateral-pedido-activo' : ''}`} onSubmit={enviar} noValidate aria-current={actual ? 'page' : undefined}>
    <label htmlFor="codigo-pedido" className="lateral-grupo">Seguir mi pedido</label>
    {actual && <p className="lateral-donde-pedido">Estás viendo el pedido <strong>{actual}</strong></p>}
    <div className="lateral-pedido-fila">
      <input id="codigo-pedido" value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Código del pedido" autoComplete="off" aria-describedby={error ? 'codigo-error' : undefined} />
      <button type="submit">Ver</button>
    </div>
    {error && <p id="codigo-error" className="lateral-error" role="alert">{error}</p>}
  </form>
}
