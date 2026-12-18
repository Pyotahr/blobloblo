import React, { useCallback, useRef, useState } from 'react'
import { useCatalogo } from '../secciones/a-catalogo/datos.jsx'
import { Campana } from './Campana.jsx'
import { listarCategorias } from '../secciones/a-catalogo/filtros.js'
import { conFiltros } from './consulta.js'
import { useCerrarFuera } from './desplegable.js'
import { Enlace, useRuta } from './navegacion.jsx'

// Cabecera fija (célula A): marca, categorías en un menú desplegable, buscador y accesos rápidos.
// Queda visible al hacer scroll (position: sticky). Los filtros viven en la URL (ver consulta.js).
export function Cabecera() {
  const { ruta, navegar } = useRuta()
  const enCatalogo = ruta.id === 'catalogo'
  const query = enCatalogo ? ruta.query ?? {} : {}

  // En el catálogo se reemplaza la URL mientras se escribe; desde otra página se abre el catálogo con la búsqueda.
  const buscar = (texto) => navegar(conFiltros(query, { q: texto }), { reemplazar: enCatalogo })

  return <header className="cabecera">
    <div className="cabecera-fila">
      <Enlace a="/" className="marca">
        <svg viewBox="0 0 32 32" aria-hidden="true" className="marca-icono"><path d="M7 12h18l-2 14H9z" fill="currentColor" opacity=".25" /><path d="M7 12h18l-2 14H9zM12 12V9a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
        <span>Mercado <strong>Común</strong></span>
      </Enlace>
      <div className="buscador-grupo" role="search">
        <Categorias query={query} actual={enCatalogo ? query.categoria ?? '' : null} />
        <label className="buscador buscador-cabecera">
          <span className="oculto">Buscar productos</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          <input type="search" placeholder="Buscar productos, marcas y más…" value={query.q ?? ''} onChange={(e) => buscar(e.target.value)} />
        </label>
      </div>
      <nav className="barra-accesos" aria-label="Accesos rápidos">
        <Enlace a="/ayuda" aria-current={ruta.id === 'ayuda' ? 'page' : undefined}>Ayuda</Enlace>
        <Campana />
      </nav>
    </div>
  </header>
}

// Menú desplegable de categorías (reemplaza el menú del borde izquierdo).
function Categorias({ query, actual }) {
  const [resultado] = useCatalogo()
  const [abierto, setAbierto] = useState(false)
  const caja = useRef(null)
  const boton = useRef(null)
  const cerrar = useCallback(() => setAbierto(false), [])
  useCerrarFuera(abierto, cerrar, caja, boton)
  const productos = resultado?.estado === 'exito' ? resultado.datos : []
  const categorias = listarCategorias(productos)

  return <div className="categorias" ref={caja}>
    <button type="button" ref={boton} className="categorias-boton" aria-expanded={abierto} aria-controls="menu-categorias" onClick={() => setAbierto((v) => !v)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      <span className="categorias-actual">{actual || 'Categorías'}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="categorias-flecha"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    {abierto && <div id="menu-categorias" className="categorias-panel">
      <p className="categorias-titulo">Categorías</p>
      <ul>
        <li><Enlace a={conFiltros(query, { categoria: '' })} className="categorias-opcion" aria-current={actual === '' ? 'page' : undefined} onClick={cerrar}>
          <span>Todo el catálogo</span><span className="lateral-cuenta">{productos.length || ''}</span>
        </Enlace></li>
        {categorias.map((c) => <li key={c.nombre}>
          <Enlace a={conFiltros(query, { categoria: c.nombre })} className="categorias-opcion" aria-current={actual === c.nombre ? 'page' : undefined} onClick={cerrar}>
            <span>{c.nombre}</span><span className="lateral-cuenta">{c.cantidad}</span>
          </Enlace>
        </li>)}
      </ul>
    </div>}
  </div>
}
