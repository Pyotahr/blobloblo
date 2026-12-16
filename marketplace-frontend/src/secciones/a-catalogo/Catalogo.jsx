import React, { useMemo, useState } from 'react'
import { Estado } from '../../comun/estado.jsx'
import { formatearPrecio } from '../../comun/formato.js'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { construir } from '../../comun/rutas.js'
import { useCatalogo } from './datos.jsx'
import { TarjetasFantasma } from './Fantasmas.jsx'
import { categoriaDe, filtrar, limitesValidos, listarCategorias, ORDENES, parsePrecio, precioExtremos, SIN_CATEGORIA } from './filtros.js'
import { Imagen } from './Imagen.jsx'

// Pantalla de catálogo (célula A): GET /api/v1/productos del contrato v4.
// La búsqueda y el orden se hacen en el navegador; la categoría viene en la URL (?categoria=...).
export function Catalogo() {
  const [resultado, reintentar] = useCatalogo()
  const { ruta } = useRuta()
  const categoria = ruta.query?.categoria ?? ''
  const [texto, setTexto] = useState('')
  const [orden, setOrden] = useState('destacados')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')

  return <section aria-labelledby="titulo-catalogo" className="catalogo">
    <header className="portada">
      <p className="portada-antetitulo">Mercado Común</p>
      <h1 id="titulo-catalogo">{categoria || 'Todo el catálogo'}</h1>
      <p className="portada-texto">Elige un producto, revisa su disponibilidad y compra con seguimiento de tu pedido de principio a fin.</p>
      <ul className="confianza" aria-label="Lo que ofrece la tienda">
        <li>Precios en pesos chilenos</li>
        <li>Stock consultado al momento</li>
        <li>Seguimiento de cada pedido</li>
      </ul>
    </header>

    <div className="herramientas" role="search">
      <label className="buscador">
        <span className="oculto">Buscar productos</span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <input type="search" placeholder="Buscar por nombre o descripción" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <label className="orden">
        <span>Ordenar</span>
        <select value={orden} onChange={(e) => setOrden(e.target.value)}>
          {Object.entries(ORDENES).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
        </select>
      </label>
    </div>

    <Estado resultado={resultado} vacio="Todavía no hay productos publicados." reintentar={reintentar} cargando={<TarjetasFantasma />}>
      {(productos) => <Listado productos={productos} categoria={categoria} texto={texto} orden={orden}
        desde={desde} hasta={hasta} setDesde={setDesde} setHasta={setHasta}
        limpiar={() => { setTexto(''); setDesde(''); setHasta('') }} />}
    </Estado>
  </section>
}

// miles muestra 10000 como «10.000» en las casillas de precio.
const miles = (n) => (n === null ? '' : n.toLocaleString('es-CL'))

function Listado({ productos, categoria, texto, orden, desde, hasta, setDesde, setHasta, limpiar }) {
  const min = parsePrecio(desde)
  const max = parsePrecio(hasta)
  const validos = limitesValidos({ min, max })
  const visibles = useMemo(() => filtrar(productos, { texto, categoria, min, max, orden }), [productos, texto, categoria, min, max, orden])
  const categorias = listarCategorias(productos)
  const extremos = precioExtremos(productos)
  const sinPrecio = min === null && max === null
  return <>
    <div className="filtros">
      {categorias.length > 1 && <nav className="filtro-grupo" aria-label="Categorías">
        <span className="filtro-titulo">Categoría</span>
        <div className="chips">
          <Enlace a="/" className="chip" aria-current={!categoria ? 'page' : undefined}>Todas</Enlace>
          {categorias.map((c) => <Enlace key={c.nombre} a={`/?categoria=${encodeURIComponent(c.nombre)}`} className="chip" aria-current={categoria === c.nombre ? 'page' : undefined}>{c.nombre}</Enlace>)}
        </div>
      </nav>}
      <div className="filtro-grupo filtro-precio" role="group" aria-label="Rango de precio">
        <span className="filtro-titulo">Precio</span>
        <div className="precio-manual">
          <label className="precio-campo">
            <span>Desde</span>
            <span className="precio-caja"><span aria-hidden="true">$</span>
              <input inputMode="numeric" autoComplete="off" value={desde} placeholder={extremos.min !== null ? miles(extremos.min) : 'mínimo'}
                aria-invalid={!validos} aria-describedby={validos ? undefined : 'precio-error'}
                onChange={(e) => setDesde(e.target.value)} onBlur={() => setDesde(miles(parsePrecio(desde)))} />
            </span>
          </label>
          <span className="precio-guion" aria-hidden="true">–</span>
          <label className="precio-campo">
            <span>Hasta</span>
            <span className="precio-caja"><span aria-hidden="true">$</span>
              <input inputMode="numeric" autoComplete="off" value={hasta} placeholder={extremos.max !== null ? miles(extremos.max) : 'máximo'}
                aria-invalid={!validos} aria-describedby={validos ? undefined : 'precio-error'}
                onChange={(e) => setHasta(e.target.value)} onBlur={() => setHasta(miles(parsePrecio(hasta)))} />
            </span>
          </label>
          {!sinPrecio && <button type="button" className="boton-suave precio-limpiar" onClick={() => { setDesde(''); setHasta('') }}>Limpiar</button>}
        </div>
        {!validos && <p id="precio-error" className="precio-error" role="alert">«Desde» es mayor que «Hasta»: revisa los valores. Mientras tanto no se filtra por precio.</p>}
      </div>
    </div>
    <p className="conteo" aria-live="polite">{visibles.length} {visibles.length === 1 ? 'producto' : 'productos'}</p>
    {visibles.length === 0
      ? <div className="aviso sin-resultados"><p>No encontramos productos con esos filtros.</p>
          <p>{(texto || !sinPrecio) && <button type="button" onClick={limpiar}>Quitar búsqueda y precio</button>} {categoria && <Enlace a="/">Ver todas las categorías</Enlace>}</p></div>
      : <ul className="grilla">
          {visibles.map((p) => {
            const precio = formatearPrecio(p.precio, p.moneda)
            const cat = categoriaDe(p)
            return <li key={p.id} className="tarjeta">
              <Enlace a={construir('producto', { id: p.id })} className="tarjeta-enlace">
                <Imagen producto={p} />
                <div className="tarjeta-cuerpo">
                  {cat !== SIN_CATEGORIA && <p className="tarjeta-categoria">{cat}</p>}
                  <h2>{p.nombre}</h2>
                  <p className="descripcion">{p.descripcion}</p>
                  <div className="tarjeta-pie">
                    <p className="precio">{precio ?? 'Precio no disponible'}</p>
                    <span className="tarjeta-accion" aria-hidden="true">Ver producto →</span>
                  </div>
                </div>
              </Enlace>
            </li>
          })}
        </ul>}
  </>
}
